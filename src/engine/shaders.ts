import * as THREE from 'three';
import { ThemeConfig } from './themes';

/**
 * Outer atmospheric Fresnel halo rendered on BackSide of a slightly larger sphere.
 */
export function createOuterAtmosphereMaterial(theme: ThemeConfig): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(theme.atmosphereOuter) },
      uIntensity: { value: theme.atmosphereIntensity },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        // BackSide sphere: d = 0.0 at outer silhouette edge, increasing inward toward Earth's limb.
        // Smooth bell falloff peaks right outside Earth's horizon and fades to exact 0.0 at the outer boundary.
        float d = clamp(dot(-vNormal, vViewDir), 0.0, 1.0);
        float outerFade = smoothstep(0.0, 0.48, d);
        float innerFalloff = pow(1.0 - d, 2.0);
        float glow = outerFade * innerFalloff * uIntensity * 2.1;
        gl_FragColor = vec4(uColor, clamp(glow, 0.0, 0.85));
      }
    `,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
}

/**
 * Subtle inner limb Fresnel rim glow rendered on FrontSide just above the globe surface.
 */
export function createInnerAtmosphereMaterial(theme: ThemeConfig): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(theme.atmosphereInner) },
      uIntensity: { value: theme.atmosphereIntensity * 0.62 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float rim = 1.0 - max(dot(vNormal, vViewDir), 0.0);
        float glow = pow(rim, 3.6) * uIntensity;
        gl_FragColor = vec4(uColor, glow * 0.65);
      }
    `,
    side: THREE.FrontSide,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
}

/**
 * Custom animated geodesic route arc shader with smooth uProgress reveal,
 * subtle flowing energy shimmer, and luminous traveling head flare.
 */
export function createRouteArcMaterial(
  theme: ThemeConfig,
  isPassportDim = false,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uProgress: { value: 1.0 },
      uTime: { value: 0.0 },
      uColorStart: { value: new THREE.Color(theme.arcStart) },
      uColorEnd: { value: new THREE.Color(theme.arcEnd) },
      uPulseColor: { value: new THREE.Color(theme.arcPulse) },
      uOpacity: { value: isPassportDim ? 0.62 : 0.95 },
      uActive: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uProgress;
      uniform float uTime;
      uniform vec3 uColorStart;
      uniform vec3 uColorEnd;
      uniform vec3 uPulseColor;
      uniform float uOpacity;
      uniform float uActive;
      varying vec2 vUv;

      void main() {
        float t = vUv.x;
        if (t > uProgress) discard;

        // Smooth color gradient from origin to destination
        vec3 baseColor = mix(uColorStart, uColorEnd, t);

        // Soft flowing energy shimmer along the arc
        float flow = 0.5 + 0.5 * sin(t * 22.0 - uTime * 3.8);
        baseColor = mix(baseColor, uPulseColor, flow * (0.16 + 0.16 * uActive));

        // Luminous traveling pulse head right behind uProgress when actively drawing
        float headDist = max(0.0, uProgress - t);
        float headFlare = exp(-headDist * 18.0) * step(0.002, uProgress) * step(uProgress, 0.998);
        baseColor = mix(baseColor, uPulseColor, clamp(headFlare * 1.15, 0.0, 1.0));

        // Taper alpha gently at very ends
        float edgeFade = smoothstep(0.0, 0.03, t) * smoothstep(uProgress, max(0.0, uProgress - 0.02), t);
        float alpha = (0.72 + 0.28 * edgeFade) * uOpacity;
        alpha = clamp(alpha + headFlare * 0.45, 0.0, 1.0);

        gl_FragColor = vec4(baseColor * (1.05 + headFlare * 0.65), alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });
}
