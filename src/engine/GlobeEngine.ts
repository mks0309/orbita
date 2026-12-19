import * as THREE from 'three';
import {
  PlaybackPhase,
  PlaybackSnapshot,
  ProjectedLabel,
  ThemeId,
  TransportMode,
  Trip,
  TripStop,
  ViewMode,
} from '../types';
import { THEMES, ThemeConfig } from './themes';
import {
  computeGeodesicArcPoints,
  haversineDistanceKm,
  latLngToVector3,
} from './geodesic';
import { build3DBorderGeometry, buildCloudTexture, buildGlobeTexture } from './globeTexture';
import {
  createInnerAtmosphereMaterial,
  createOuterAtmosphereMaterial,
  createRouteArcMaterial,
} from './shaders';
import { iso2ToNumericSet } from '../data/isoNumeric';

interface ArcRecord {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  curve: THREE.CatmullRomCurve3;
  distanceKm: number;
  angularDistance: number;
  mode: TransportMode;
  fromStop: TripStop;
  toStop: TripStop;
}

interface BeaconRecord {
  stop: TripStop;
  index: number;
  group: THREE.Group;
  core: THREE.Mesh;
  ring: THREE.Mesh;
  outerRing: THREE.Mesh;
  position: THREE.Vector3;
  normal: THREE.Vector3;
}

export interface GlobeEngineCallbacks {
  onPlaybackChange?: (snapshot: PlaybackSnapshot) => void;
  onLabelsUpdate?: (labels: ProjectedLabel[]) => void;
  onArrival?: (stopIndex: number) => void;
  onFinaleComplete?: () => void;
}

const GLOBE_RADIUS = 1.0;
const MIN_CAM_DIST = 1.24;
const MAX_CAM_DIST = 4.6;

let cachedGlowSpriteTex: THREE.CanvasTexture | null = null;
function getVehicleGlowTexture(): THREE.CanvasTexture {
  if (cachedGlowSpriteTex) return cachedGlowSpriteTex;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0.0, 'rgba(255, 255, 255, 0.85)');
    g.addColorStop(0.35, 'rgba(255, 255, 255, 0.32)');
    g.addColorStop(0.7, 'rgba(255, 255, 255, 0.08)');
    g.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  }
  cachedGlowSpriteTex = new THREE.CanvasTexture(c);
  return cachedGlowSpriteTex;
}

/**
 * Builds a sleek minimalist 3D transport marker (plane, train, car, or ship)
 * with a soft radial volumetric glow sprite so it shines cleanly over any terrain.
 * Oriented with forward along +Z and up along +Y.
 */
function createVehicleMesh(mode: TransportMode, colorHex: string, glowHex: string): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(colorHex) });

  if (mode === 'flight') {
    // Sleek swept-wing jet silhouette
    const fuselage = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.056, 8), mat);
    fuselage.rotation.x = Math.PI / 2;
    group.add(fuselage);

    const wings = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.003, 0.014), mat);
    wings.position.set(0, 0, -0.002);
    group.add(wings);

    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.003, 0.009), mat);
    tail.position.set(0, 0, -0.022);
    group.add(tail);
  } else if (mode === 'train') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.012, 0.052), mat);
    group.add(body);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.01, 0.016, 4), mat);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 0, 0.032);
    group.add(nose);
  } else if (mode === 'road') {
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.01, 0.038), mat);
    group.add(chassis);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.01, 0.02), mat);
    cabin.position.set(0, 0.008, -0.002);
    group.add(cabin);
  } else {
    // Sea vessel hull + bridge
    const hull = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.048, 4), mat);
    hull.rotation.x = Math.PI / 2;
    hull.scale.set(1.1, 0.6, 1);
    group.add(hull);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.014, 0.014), mat);
    bridge.position.set(0, 0.008, -0.006);
    group.add(bridge);
  }

  // Soft feathered radial glow sprite (no hard sphere edge)
  const haloMat = new THREE.SpriteMaterial({
    map: getVehicleGlowTexture(),
    color: new THREE.Color(glowHex),
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(0.095, 0.095, 1);
  halo.name = 'vehicleHalo';
  group.add(halo);

  return group;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export class GlobeEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private callbacks: GlobeEngineCallbacks;

  private theme: ThemeConfig = THEMES.obsidian;
  private viewMode: ViewMode = 'trip';
  private activeStops: TripStop[] = [];
  private allTrips: Trip[] = [];

  // Scene objects
  private globeMesh!: THREE.Mesh;
  private globeMaterial!: THREE.MeshPhongMaterial;
  private globeCanvas?: HTMLCanvasElement;
  private cloudMesh!: THREE.Mesh;
  private cloudMaterial!: THREE.MeshLambertMaterial;
  private borderLines!: THREE.LineSegments;
  private borderMaterial!: THREE.LineBasicMaterial;
  private outerAtmoMat!: THREE.ShaderMaterial;
  private innerAtmoMat!: THREE.ShaderMaterial;
  private starsPoints!: THREE.Points;
  private arcsGroup = new THREE.Group();
  private beaconsGroup = new THREE.Group();
  private vehicleGroup = new THREE.Group();
  private rippleMesh!: THREE.Mesh;
  private rippleMat!: THREE.MeshBasicMaterial;
  private rippleProgress = 1.0;
  private raycaster = new THREE.Raycaster();

  private arcs: ArcRecord[] = [];
  private beacons: BeaconRecord[] = [];
  private currentVehicleMode: TransportMode | null = null;
  private vehicleMesh: THREE.Group | null = null;

  // Spherical camera orbit state (lat in deg -85..85, lng in deg, distance 1.24..4.6)
  private camLat = 26;
  private camLng = 12;
  private camDist = 2.85;
  private targetLat = 26;
  private targetLng = 12;
  private targetDist = 2.85;
  private velLat = 0;
  private velLng = 0;

  // Immersive oblique horizon look-target & cinema FOV breathing state
  private currentLookTarget = new THREE.Vector3(0, 0, 0);
  private desiredLookTarget = new THREE.Vector3(0, 0, 0);
  private currentFov = 42;
  private targetFov = 42;

  // Pointer interaction state
  private isDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private lastInteractionTime = 0;
  private activePointers = new Map<number, { x: number; y: number }>();
  private lastPinchDist = 0;

  // Playback state
  private isPlaying = false;
  private phase: PlaybackPhase = 'idle';
  private currentLegIndex = 0;
  private legProgress = 0;
  private dwellTimer = 0;
  private finaleTimer = 0;
  private finaleFired = false;
  private speed = 1.0;

  // Loop management
  private rafId = 0;
  private lastFrameTime = performance.now();
  private elapsedTime = 0;
  private lastLabelEmit = 0;
  private lastPlaybackEmit = 0;
  private resizeObserver: ResizeObserver;
  private disposed = false;

  constructor(container: HTMLElement, callbacks: GlobeEngineCallbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.theme.spaceBg);

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.05, 100);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    container.appendChild(this.renderer.domElement);

    this.setupLighting();
    this.setupStarfield();
    this.setupGlobe();
    this.setupArrivalRipple();

    this.scene.add(this.arcsGroup);
    this.scene.add(this.beaconsGroup);
    this.scene.add(this.vehicleGroup);

    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.updateCameraPosition();
    this.animate();
  }

  public getCanvas(): HTMLCanvasElement {
    return this.renderer.domElement;
  }

  public getTheme(): ThemeConfig {
    return this.theme;
  }

  private setupLighting(): void {
    const ambient = new THREE.AmbientLight(0xffffff, 1.35);
    this.scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff8eb, 1.15);
    keyLight.position.set(5, 3.5, 4);
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x90c2ff, 0.55);
    rimLight.position.set(-4, -2, -5);
    this.scene.add(rimLight);
  }

  private setupStarfield(): void {
    const starCount = 2600;
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);

    const palette = this.theme.starColors.map((hex) => new THREE.Color(hex));

    for (let i = 0; i < starCount; i++) {
      const r = 18 + Math.random() * 34;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const c = palette[i % palette.length];
      const brightness = 0.45 + Math.random() * 0.55;
      colors[i * 3] = c.r * brightness;
      colors[i * 3 + 1] = c.g * brightness;
      colors[i * 3 + 2] = c.b * brightness;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.085,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      sizeAttenuation: true,
      depthWrite: false,
    });

    this.starsPoints = new THREE.Points(geom, mat);
    this.scene.add(this.starsPoints);
  }

  private setupGlobe(): void {
    const sphereGeom = new THREE.SphereGeometry(GLOBE_RADIUS, 96, 96);
    const { texture, canvas } = buildGlobeTexture(this.theme, new Set());
    this.globeCanvas = canvas;

    this.globeMaterial = new THREE.MeshPhongMaterial({
      map: texture,
      specular: new THREE.Color('#222836'),
      shininess: 14,
    });

    this.globeMesh = new THREE.Mesh(sphereGeom, this.globeMaterial);
    this.scene.add(this.globeMesh);

    // 3D animated wispy cloud sphere (visible in Natural Earth mode)
    this.cloudMaterial = new THREE.MeshLambertMaterial({
      map: buildCloudTexture(),
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    });
    this.cloudMesh = new THREE.Mesh(
      new THREE.SphereGeometry(GLOBE_RADIUS * 1.012, 64, 64),
      this.cloudMaterial,
    );
    this.cloudMesh.visible = this.theme.id === 'nature';
    this.scene.add(this.cloudMesh);

    // Raised 3D vector borders at radius 1.0018 (zero z-fighting)
    const borderGeom = build3DBorderGeometry(1.0018);
    this.borderMaterial = new THREE.LineBasicMaterial({
      color: new THREE.Color(this.theme.border3D),
      transparent: true,
      opacity: this.theme.border3DOpacity,
    });
    this.borderLines = new THREE.LineSegments(borderGeom, this.borderMaterial);
    this.scene.add(this.borderLines);

    // Inner Fresnel limb rim glow
    this.innerAtmoMat = createInnerAtmosphereMaterial(this.theme);
    const innerAtmo = new THREE.Mesh(
      new THREE.SphereGeometry(GLOBE_RADIUS * 1.007, 64, 64),
      this.innerAtmoMat,
    );
    this.scene.add(innerAtmo);

    // Outer Fresnel atmospheric halo
    this.outerAtmoMat = createOuterAtmosphereMaterial(this.theme);
    const outerAtmo = new THREE.Mesh(
      new THREE.SphereGeometry(GLOBE_RADIUS * 1.15, 64, 64),
      this.outerAtmoMat,
    );
    this.scene.add(outerAtmo);
  }

  private setupArrivalRipple(): void {
    const geom = new THREE.RingGeometry(0.015, 0.023, 40);
    this.rippleMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(this.theme.beaconRing),
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.rippleMesh = new THREE.Mesh(geom, this.rippleMat);
    this.rippleMesh.visible = false;
    this.scene.add(this.rippleMesh);
  }

  private triggerArrivalRipple(stop: TripStop): void {
    const pos = latLngToVector3(stop.lat, stop.lng, 1.006);
    const normal = pos.clone().normalize();
    this.rippleMesh.position.copy(pos);
    this.rippleMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
    this.rippleMesh.scale.setScalar(1);
    this.rippleMesh.visible = true;
    this.rippleProgress = 0;
  }

  public setTheme(themeId: ThemeId): void {
    this.theme = THEMES[themeId];
    this.scene.background = new THREE.Color(this.theme.spaceBg);
    this.cloudMesh.visible = themeId === 'nature';

    this.borderMaterial.color.set(this.theme.border3D);
    this.borderMaterial.opacity = this.theme.border3DOpacity;

    this.outerAtmoMat.uniforms.uColor.value.set(this.theme.atmosphereOuter);
    this.outerAtmoMat.uniforms.uIntensity.value = this.theme.atmosphereIntensity;
    this.innerAtmoMat.uniforms.uColor.value.set(this.theme.atmosphereInner);
    this.innerAtmoMat.uniforms.uIntensity.value = this.theme.atmosphereIntensity * 0.62;
    this.rippleMat.color.set(this.theme.beaconRing);

    // Update existing arcs & beacons
    for (const arc of this.arcs) {
      arc.material.uniforms.uColorStart.value.set(this.theme.arcStart);
      arc.material.uniforms.uColorEnd.value.set(this.theme.arcEnd);
      arc.material.uniforms.uPulseColor.value.set(this.theme.arcPulse);
    }
    for (const b of this.beacons) {
      (b.core.material as THREE.MeshBasicMaterial).color.set(this.theme.beaconCore);
      (b.ring.material as THREE.MeshBasicMaterial).color.set(this.theme.beaconRing);
      (b.outerRing.material as THREE.MeshBasicMaterial).color.set(this.theme.beaconRing);
    }
    if (this.vehicleMesh) {
      this.vehicleMesh.traverse((obj) => {
        if (obj instanceof THREE.Sprite) {
          (obj.material as THREE.SpriteMaterial).color.set(this.theme.arcStart);
        } else if (obj instanceof THREE.Mesh) {
          (obj.material as THREE.MeshBasicMaterial).color.set(this.theme.arcPulse);
        }
      });
    }

    this.rebuildGlobeTexture();
  }

  public setData(viewMode: ViewMode, activeTrip: Trip | null, allTrips: Trip[]): void {
    this.viewMode = viewMode;
    this.allTrips = allTrips;
    this.activeStops = activeTrip ? activeTrip.stops : [];

    // Stop playback cleanly if switching modes or trip becomes too short
    if (viewMode === 'passport' || this.activeStops.length < 2) {
      this.stopPlayback(false);
    }

    this.rebuildGlobeTexture();
    this.rebuildRoutesAndBeacons();

    // Gently frame the first stop of the selected trip when not playing
    if (!this.isPlaying && this.activeStops.length > 0 && viewMode === 'trip') {
      const focusStop = this.activeStops[0];
      this.targetLat = THREE.MathUtils.clamp(focusStop.lat * 0.88, -83, 83);
      this.targetLng = focusStop.lng;
      this.targetDist = 2.75;
    } else if (viewMode === 'passport') {
      this.targetDist = 3.15;
    }
  }

  private rebuildGlobeTexture(): void {
    const iso2Codes: string[] = [];
    if (this.viewMode === 'passport') {
      for (const t of this.allTrips) {
        for (const s of t.stops) {
          if (s.iso2) iso2Codes.push(s.iso2);
        }
      }
    } else {
      for (const s of this.activeStops) {
        if (s.iso2) iso2Codes.push(s.iso2);
      }
    }

    const numericSet = iso2ToNumericSet(iso2Codes);
    const { texture } = buildGlobeTexture(this.theme, numericSet, this.globeCanvas);
    if (this.globeMaterial.map) {
      this.globeMaterial.map.dispose();
    }
    this.globeMaterial.map = texture;
    this.globeMaterial.needsUpdate = true;
  }

  private clearGroup(group: THREE.Group): void {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      child.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        } else if (obj instanceof THREE.Sprite) {
          obj.material.dispose();
        }
      });
    }
  }

  private rebuildRoutesAndBeacons(): void {
    this.clearGroup(this.arcsGroup);
    this.clearGroup(this.beaconsGroup);
    this.arcs = [];
    this.beacons = [];

    if (this.viewMode === 'passport') {
      const uniqueStops = new Map<string, TripStop>();
      for (const trip of this.allTrips) {
        for (let i = 0; i < trip.stops.length; i++) {
          const stop = trip.stops[i];
          uniqueStops.set(`${stop.name}-${stop.iso2}`, stop);
          if (i > 0) {
            this.addArcSegment(trip.stops[i - 1], stop, true);
          }
        }
      }
      let idx = 0;
      for (const stop of uniqueStops.values()) {
        this.addBeacon(stop, idx++);
      }
      this.vehicleGroup.visible = false;
      return;
    }

    // Single trip mode
    for (let i = 0; i < this.activeStops.length; i++) {
      this.addBeacon(this.activeStops[i], i);
      if (i > 0) {
        this.addArcSegment(this.activeStops[i - 1], this.activeStops[i], false);
      }
    }

    this.syncArcProgressUniforms();
  }

  private addArcSegment(from: TripStop, to: TripStop, isPassportDim: boolean): void {
    const { points, angularDistance } = computeGeodesicArcPoints(
      from.lat,
      from.lng,
      to.lat,
      to.lng,
      to.mode,
      72,
      1.004,
    );
    const curve = new THREE.CatmullRomCurve3(points);
    const tubeRadius = isPassportDim ? 0.0038 : 0.0052;
    const geom = new THREE.TubeGeometry(curve, 76, tubeRadius, 8, false);
    const mat = createRouteArcMaterial(this.theme, isPassportDim);
    const mesh = new THREE.Mesh(geom, mat);
    this.arcsGroup.add(mesh);

    this.arcs.push({
      mesh,
      material: mat,
      curve,
      distanceKm: haversineDistanceKm(from.lat, from.lng, to.lat, to.lng),
      angularDistance,
      mode: to.mode,
      fromStop: from,
      toStop: to,
    });
  }

  private addBeacon(stop: TripStop, index: number): void {
    const pos = latLngToVector3(stop.lat, stop.lng, 1.0045);
    const normal = pos.clone().normalize();

    const group = new THREE.Group();
    group.position.copy(pos);
    group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.0085, 14, 14),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(this.theme.beaconCore) }),
    );
    group.add(core);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.013, 0.0175, 28),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(this.theme.beaconRing),
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    group.add(ring);

    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.021, 0.024, 28),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(this.theme.beaconRing),
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    group.add(outerRing);

    this.beaconsGroup.add(group);
    this.beacons.push({
      stop,
      index,
      group,
      core,
      ring,
      outerRing,
      position: pos,
      normal,
    });
  }

  private ensureVehicleForMode(mode: TransportMode): void {
    if (this.currentVehicleMode === mode && this.vehicleMesh) return;
    this.clearGroup(this.vehicleGroup);
    this.vehicleMesh = createVehicleMesh(mode, this.theme.arcPulse, this.theme.arcStart);
    this.vehicleGroup.add(this.vehicleMesh);
    this.currentVehicleMode = mode;
  }

  // ==========================================
  // PLAYBACK & CAMERA CHOREOGRAPHY CONTROLS
  // ==========================================

  public startPlayback(fromStart = false): void {
    if (this.viewMode !== 'trip' || this.arcs.length === 0) return;

    if (fromStart || this.phase === 'idle' || this.phase === 'finale') {
      this.currentLegIndex = 0;
      this.legProgress = 0;
      this.dwellTimer = 0;
      this.finaleTimer = 0;
      this.finaleFired = false;
      this.phase = 'traveling';
      // Swoop camera smoothly into origin stop for cinematic launch
      const startStop = this.activeStops[0];
      if (startStop) {
        this.targetLat = THREE.MathUtils.clamp(startStop.lat * 0.94, -84, 84);
        this.targetLng = startStop.lng;
        this.targetDist = 1.72;
      }
    }

    this.isPlaying = true;
    this.vehicleGroup.visible = true;
    this.syncArcProgressUniforms();
    this.emitPlayback(true);
  }

  public pausePlayback(): void {
    this.isPlaying = false;
    this.emitPlayback(true);
  }

  public togglePlayback(): void {
    if (this.isPlaying) {
      this.pausePlayback();
    } else {
      this.startPlayback(false);
    }
  }

  public stopPlayback(emit = true): void {
    this.isPlaying = false;
    this.phase = 'idle';
    this.currentLegIndex = 0;
    this.legProgress = 0;
    this.dwellTimer = 0;
    this.finaleTimer = 0;
    this.finaleFired = false;
    this.vehicleGroup.visible = false;
    this.syncArcProgressUniforms();
    if (emit) this.emitPlayback(true);
  }

  public setSpeed(speed: number): void {
    this.speed = speed;
    this.emitPlayback(true);
  }

  public seekToStop(stopIndex: number): void {
    if (this.arcs.length === 0) return;
    const clamped = THREE.MathUtils.clamp(stopIndex, 0, this.activeStops.length - 1);
    if (clamped === 0) {
      this.currentLegIndex = 0;
      this.legProgress = 0;
      this.phase = 'traveling';
    } else {
      this.currentLegIndex = Math.min(clamped - 1, this.arcs.length - 1);
      this.legProgress = 1;
      this.phase = 'arrived';
      this.dwellTimer = 0;
    }
    const stop = this.activeStops[clamped];
    if (stop) {
      this.focusOnStop(stop, 2.35);
      this.triggerArrivalRipple(stop);
    }
    this.syncArcProgressUniforms();
    this.emitPlayback(true);
  }

  public seekToTotalProgress(progress01: number): void {
    if (this.arcs.length === 0) return;
    const p = THREE.MathUtils.clamp(progress01, 0, 1);
    const scaled = p * this.arcs.length;
    const legIdx = Math.min(Math.floor(scaled), this.arcs.length - 1);
    const legP = p >= 1 ? 1 : scaled - legIdx;
    this.currentLegIndex = legIdx;
    this.legProgress = legP;
    this.phase = p >= 1 ? 'finale' : 'traveling';
    this.dwellTimer = 0;
    this.vehicleGroup.visible = p < 1;
    this.syncArcProgressUniforms();
    this.positionVehicleAndCameraForCurrentLeg();
    this.emitPlayback(true);
  }

  public focusOnStop(stop: TripStop, distance = 2.45): void {
    this.targetLat = THREE.MathUtils.clamp(stop.lat * 0.92, -84, 84);
    this.targetLng = stop.lng;
    this.targetDist = distance;
    this.lastInteractionTime = performance.now();
  }

  public getPlaybackSnapshot(): PlaybackSnapshot {
    const legCount = this.arcs.length;
    let distanceCoveredKm = 0;
    for (let i = 0; i < legCount; i++) {
      if (this.phase === 'idle' || this.phase === 'finale') {
        distanceCoveredKm += this.arcs[i].distanceKm;
      } else if (i < this.currentLegIndex) {
        distanceCoveredKm += this.arcs[i].distanceKm;
      } else if (i === this.currentLegIndex) {
        distanceCoveredKm += this.arcs[i].distanceKm * this.legProgress;
      }
    }

    const totalProgress =
      legCount === 0
        ? 0
        : this.phase === 'finale'
          ? 1
          : this.phase === 'idle'
            ? 0
            : (this.currentLegIndex + this.legProgress) / legCount;

    const activeStopIndex =
      this.phase === 'idle'
        ? 0
        : this.phase === 'finale'
          ? Math.max(0, this.activeStops.length - 1)
          : this.phase === 'arrived'
            ? Math.min(this.currentLegIndex + 1, this.activeStops.length - 1)
            : this.currentLegIndex;

    return {
      isPlaying: this.isPlaying,
      phase: this.phase,
      currentLegIndex: this.currentLegIndex,
      legProgress: this.legProgress,
      totalProgress,
      distanceCoveredKm,
      activeStopIndex,
      speed: this.speed,
    };
  }

  private emitPlayback(force = false): void {
    if (!this.callbacks.onPlaybackChange) return;
    const now = performance.now();
    if (!force && now - this.lastPlaybackEmit < 55) return;
    this.lastPlaybackEmit = now;
    this.callbacks.onPlaybackChange(this.getPlaybackSnapshot());
  }

  private syncArcProgressUniforms(): void {
    for (let i = 0; i < this.arcs.length; i++) {
      const arc = this.arcs[i];
      if (this.viewMode === 'passport' || this.phase === 'idle' || this.phase === 'finale') {
        arc.material.uniforms.uProgress.value = 1.0;
        arc.material.uniforms.uActive.value = 0.0;
      } else if (i < this.currentLegIndex) {
        arc.material.uniforms.uProgress.value = 1.0;
        arc.material.uniforms.uActive.value = 0.0;
      } else if (i === this.currentLegIndex) {
        arc.material.uniforms.uProgress.value = this.legProgress;
        arc.material.uniforms.uActive.value = 1.0;
      } else {
        arc.material.uniforms.uProgress.value = 0.0;
        arc.material.uniforms.uActive.value = 0.0;
      }
    }
  }

  private positionVehicleAndCameraForCurrentLeg(): void {
    const arc = this.arcs[this.currentLegIndex];
    if (!arc) return;

    // Smooth 3-phase velocity blend: graceful takeoff -> swift orbital cruise -> silky landing
    const rawT = THREE.MathUtils.clamp(this.legProgress, 0.001, 0.999);
    const t = THREE.MathUtils.lerp(rawT, easeInOutCubic(rawT), 0.48);
    const pos = arc.curve.getPoint(t);
    const tangent = arc.curve.getTangent(t).normalize();
    const normal = pos.clone().normalize();

    // Orient 3D vehicle cleanly along tangent with up = surface normal
    this.ensureVehicleForMode(arc.mode);
    this.vehicleGroup.position.copy(pos);
    const right = new THREE.Vector3().crossVectors(normal, tangent).normalize();
    const correctedUp = new THREE.Vector3().crossVectors(tangent, right).normalize();
    const basis = new THREE.Matrix4().makeBasis(right, correctedUp, tangent);
    this.vehicleGroup.quaternion.setFromRotationMatrix(basis);

    // 3-phase dynamic altitude: intimate takeoff/landing swoop (1.48..1.78), high orbital cruise scaled to leg distance
    const angleNorm = THREE.MathUtils.clamp(arc.angularDistance / Math.PI, 0.03, 1);
    const cruiseAlt = 1.62 + Math.pow(angleNorm, 0.62) * 1.42;
    const endpointAlt = THREE.MathUtils.clamp(1.48 + angleNorm * 0.28, 1.48, 1.78);
    const archFactor = Math.pow(Math.sin(Math.PI * t), 0.85);
    const desiredDist = THREE.MathUtils.lerp(endpointAlt, cruiseAlt, archFactor);

    // Spherical coordinates of current point on arc
    const lat = Math.asin(THREE.MathUtils.clamp(normal.y, -1, 1)) * (180 / Math.PI);
    const theta = Math.atan2(normal.z, -normal.x);
    let lng = theta * (180 / Math.PI) - 180;
    if (lng < -180) lng += 360;
    if (lng > 180) lng -= 360;

    this.targetLat = THREE.MathUtils.clamp(lat * 0.95, -84, 84);
    this.targetLng = lng;
    this.targetDist = desiredDist;

    // Subtle chase-cam look-ahead along route tangent for immersive horizon perspective
    const leadWeight = 0.16 * (1 - archFactor * 0.35);
    this.desiredLookTarget.copy(normal).multiplyScalar(0.14).addScaledVector(tangent, leadWeight);
  }

  private updatePlayback(dt: number): void {
    if (!this.isPlaying || this.arcs.length === 0) return;

    if (this.phase === 'traveling') {
      const arc = this.arcs[this.currentLegIndex];
      // Duration scaled smoothly by leg distance: 2.1s for short hops up to 4.2s for long intercontinental flights
      const legDurationSec = THREE.MathUtils.clamp(2.0 + arc.angularDistance * 1.4, 2.1, 4.2);
      this.legProgress += (dt * this.speed) / legDurationSec;

      if (this.legProgress >= 1.0) {
        this.legProgress = 1.0;
        this.phase = 'arrived';
        this.dwellTimer = 0;
        this.triggerArrivalRipple(arc.toStop);
        this.callbacks.onArrival?.(this.currentLegIndex + 1);
      }

      this.vehicleGroup.visible = true;
      this.syncArcProgressUniforms();
      this.positionVehicleAndCameraForCurrentLeg();
      this.emitPlayback(false);
    } else if (this.phase === 'arrived') {
      this.dwellTimer += dt * this.speed;
      const dwellDuration = 1.55;
      // Intimate swoop-in landing & gentle orbital pan around destination beacon
      const arc = this.arcs[this.currentLegIndex];
      if (arc) {
        const panOffset = (this.dwellTimer / dwellDuration) * 6.5;
        this.targetLat = THREE.MathUtils.clamp(arc.toStop.lat * 0.95, -84, 84);
        this.targetLng = arc.toStop.lng + panOffset;
        this.targetDist = THREE.MathUtils.lerp(this.targetDist, 1.56, 0.08);
        const destNormal = latLngToVector3(arc.toStop.lat, arc.toStop.lng, 1.0).normalize();
        this.desiredLookTarget.copy(destNormal).multiplyScalar(0.18);
      }

      if (this.dwellTimer >= dwellDuration) {
        if (this.currentLegIndex < this.arcs.length - 1) {
          this.currentLegIndex++;
          this.legProgress = 0;
          this.phase = 'traveling';
          this.emitPlayback(true);
        } else {
          // Enter Grand Finale pullback
          this.phase = 'finale';
          this.finaleTimer = 0;
          this.finaleFired = false;
          this.vehicleGroup.visible = false;
          this.syncArcProgressUniforms();
          this.emitPlayback(true);
        }
      }
    } else if (this.phase === 'finale') {
      this.finaleTimer += dt;
      // Grand finale pullback & slow majestic orbital showcase
      const pullT = easeInOutCubic(Math.min(1, this.finaleTimer / 2.2));
      this.targetDist = THREE.MathUtils.lerp(this.targetDist, 3.28, pullT * 0.12 + 0.04);
      this.targetLat = THREE.MathUtils.lerp(this.targetLat, 22, 0.025);
      this.targetLng += dt * 11.5;
      this.desiredLookTarget.set(0, 0, 0);

      if (!this.finaleFired && this.finaleTimer >= 3.4) {
        this.finaleFired = true;
        this.callbacks.onFinaleComplete?.();
      }
      this.emitPlayback(false);
    }
  }

  private updateCameraPosition(dt = 0.016): void {
    // Aspect-ratio-aware FOV compensation: smoothly pull camera back on portrait/narrow screens
    // (phones, foldable cover screens) so the entire Earth & glowing arcs frame cleanly without horizontal cropping.
    const aspect = Math.max(0.38, this.camera.aspect || 1);
    const aspectBoost = aspect < 1.0 ? Math.min(1.62, 1.0 / Math.pow(aspect, 0.56)) : 1.0;
    const effectiveDist = this.camDist * aspectBoost;
    const pos = latLngToVector3(this.camLat, this.camLng, effectiveDist);
    this.camera.position.copy(pos);

    // Dynamic oblique horizon tilt when zoomed close in manual exploration
    if (!this.isPlaying) {
      const closeT = THREE.MathUtils.clamp((2.15 - this.camDist) / (2.15 - MIN_CAM_DIST), 0, 1);
      const smoothClose = easeInOutCubic(closeT);
      if (smoothClose > 0.001) {
        const camNorm = pos.clone().normalize();
        // Compute tangent-plane northern horizon vector so close-up zoom tilts gently toward the curved horizon
        const worldUp = Math.abs(camNorm.y) > 0.94 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
        const east = new THREE.Vector3().crossVectors(worldUp, camNorm).normalize();
        const localNorth = new THREE.Vector3().crossVectors(camNorm, east).normalize();
        this.desiredLookTarget.copy(localNorth).multiplyScalar(smoothClose * 0.23);
      } else {
        this.desiredLookTarget.set(0, 0, 0);
      }
    }

    // Smoothly damp look-target so transitions between close-up, playback, and orbit feel buttery
    const lookDamp = 1 - Math.exp(-dt * 5.2);
    this.currentLookTarget.lerp(this.desiredLookTarget, lookDamp);
    this.camera.lookAt(this.currentLookTarget);

    // Dynamic cinema FOV breathing: telephoto close-up (35.5 deg) -> standard orbit (42 deg) -> finale wide (46 deg)
    if (this.phase === 'finale') {
      this.targetFov = 46;
    } else {
      const closeFovT = THREE.MathUtils.clamp((2.1 - this.camDist) / (2.1 - MIN_CAM_DIST), 0, 1);
      this.targetFov = THREE.MathUtils.lerp(42, 35.5, easeInOutCubic(closeFovT));
    }
    this.currentFov += (this.targetFov - this.currentFov) * (1 - Math.exp(-dt * 4.5));
    if (Math.abs(this.camera.fov - this.currentFov) > 0.02) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }
  }

  private shortestAngleDelta(fromDeg: number, toDeg: number): number {
    let diff = ((toDeg - fromDeg + 180) % 360) - 180;
    if (diff < -180) diff += 360;
    return diff;
  }

  private projectLabels(): void {
    if (!this.callbacks.onLabelsUpdate) return;
    const now = performance.now();
    if (now - this.lastLabelEmit < 45) return;
    this.lastLabelEmit = now;

    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (width <= 0 || height <= 0) return;

    const camDir = this.camera.position.clone().normalize();
    const candidates: {
      beacon: BeaconRecord;
      x: number;
      y: number;
      dot: number;
      priority: number;
    }[] = [];

    const activeStopIdx = this.getPlaybackSnapshot().activeStopIndex;

    for (const b of this.beacons) {
      const dot = b.normal.dot(camDir);
      // Hemisphere occlusion check: fade out behind the horizon
      if (dot < 0.16) continue;

      const proj = b.position.clone().project(this.camera);
      if (proj.z > 1) continue;

      const x = (proj.x * 0.5 + 0.5) * width;
      const y = (-proj.y * 0.5 + 0.5) * height;
      if (x < -40 || x > width + 40 || y < -30 || y > height + 30) continue;

      const isActive =
        this.viewMode === 'trip' &&
        (b.index === activeStopIdx ||
          (this.phase === 'traveling' && b.index === this.currentLegIndex + 1));

      candidates.push({
        beacon: b,
        x,
        y,
        dot,
        priority: (isActive ? 100 : 0) + dot * 10 - b.index * 0.01,
      });
    }

    // Sort by priority so active/front-facing labels always win screen-space collision checks
    candidates.sort((a, b) => b.priority - a.priority);

    const placedBoxes: { x1: number; y1: number; x2: number; y2: number }[] = [];
    const labels: ProjectedLabel[] = [];

    for (const c of candidates) {
      const boxW = Math.min(138, 48 + c.beacon.stop.name.length * 7.2);
      const boxH = 26;
      const box = {
        x1: c.x - boxW / 2,
        y1: c.y - boxH - 8,
        x2: c.x + boxW / 2,
        y2: c.y - 4,
      };

      const collides = placedBoxes.some(
        (p) => !(box.x2 < p.x1 || box.x1 > p.x2 || box.y2 < p.y1 || box.y1 > p.y2),
      );

      if (collides) continue;
      placedBoxes.push(box);

      const isActive =
        this.viewMode === 'trip' &&
        (c.beacon.index === activeStopIdx ||
          (this.phase === 'traveling' && c.beacon.index === this.currentLegIndex + 1));

      const isVisited =
        this.viewMode === 'passport' ||
        this.phase === 'idle' ||
        this.phase === 'finale' ||
        c.beacon.index <= activeStopIdx;

      const opacity = THREE.MathUtils.clamp((c.dot - 0.16) / 0.28, 0, 1);

      labels.push({
        id: c.beacon.stop.id,
        name: c.beacon.stop.name,
        iata: c.beacon.stop.iata,
        country: c.beacon.stop.country,
        x: c.x,
        y: c.y,
        visible: true,
        isActive,
        isVisited,
        opacity,
      });
    }

    this.callbacks.onLabelsUpdate(labels);
  }

  private animate = (): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.animate);

    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
    this.lastFrameTime = now;
    this.elapsedTime += dt;

    // 1. Update playback choreography if active
    this.updatePlayback(dt);

    // 2. Gentle idle Earth rotation when user is not dragging or playing
    if (!this.isPlaying && !this.isDragging) {
      const idleDelayMs = 2600;
      if (now - this.lastInteractionTime > idleDelayMs) {
        this.targetLng += dt * 4.2;
      } else {
        // Apply inertial glide after drag release
        this.targetLng += this.velLng;
        this.targetLat = THREE.MathUtils.clamp(this.targetLat + this.velLat, -85, 85);
        this.velLng *= 0.92;
        this.velLat *= 0.92;
      }
    }

    // 3. Smooth quintic-like camera damping
    const damp = this.isPlaying ? 1 - Math.exp(-dt * 4.8) : 1 - Math.exp(-dt * 8.2);
    this.camLat += (this.targetLat - this.camLat) * damp;
    this.camLng += this.shortestAngleDelta(this.camLng, this.targetLng) * damp;
    this.camDist += (this.targetDist - this.camDist) * damp;

    this.updateCameraPosition(dt);

    // 4. Subtle starfield & living cloud layer drift
    this.starsPoints.rotation.y = this.elapsedTime * 0.008;
    this.starsPoints.rotation.x = Math.sin(this.elapsedTime * 0.015) * 0.04;
    if (this.cloudMesh.visible) {
      this.cloudMesh.rotation.y += dt * 0.0095;
    }

    // 5. Update route arc energy shimmer uniforms
    for (const arc of this.arcs) {
      arc.material.uniforms.uTime.value = this.elapsedTime;
    }

    // 6. Animate pulsing city beacons
    for (let i = 0; i < this.beacons.length; i++) {
      const b = this.beacons[i];
      const wave = 0.5 + 0.5 * Math.sin(this.elapsedTime * 2.8 - i * 0.55);
      const scale = 0.92 + wave * 0.32;
      b.outerRing.scale.setScalar(scale);
      (b.outerRing.material as THREE.MeshBasicMaterial).opacity = 0.14 + (1 - wave) * 0.34;
    }

    // 7. Animate arrival expanding ripple ring
    if (this.rippleProgress < 1.0) {
      this.rippleProgress = Math.min(1.0, this.rippleProgress + dt * 0.85);
      const easeOut = 1 - Math.pow(1 - this.rippleProgress, 3);
      this.rippleMesh.scale.setScalar(1 + easeOut * 4.8);
      this.rippleMat.opacity = (1 - this.rippleProgress) * 0.85;
      if (this.rippleProgress >= 1.0) {
        this.rippleMesh.visible = false;
      }
    }

    this.renderer.render(this.scene, this.camera);
    this.projectLabels();
  };

  // ==========================================
  // POINTER & RESIZE HANDLERS
  // ==========================================

  private onPointerDown = (e: PointerEvent): void => {
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    (e.target as HTMLElement)?.setPointerCapture?.(e.pointerId);

    if (this.activePointers.size === 1) {
      this.isDragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.velLat = 0;
      this.velLng = 0;
      this.lastInteractionTime = performance.now();
    } else if (this.activePointers.size === 2) {
      const pts = Array.from(this.activePointers.values());
      this.lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.activePointers.has(e.pointerId)) return;
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (this.activePointers.size === 2) {
      const pts = Array.from(this.activePointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (this.lastPinchDist > 0) {
        // Smooth proportional exponential pinch zoom down to low Earth orbit (1.24)
        const zoomFactor = Math.exp((this.lastPinchDist - dist) * 0.0042);
        this.targetDist = THREE.MathUtils.clamp(this.targetDist * zoomFactor, MIN_CAM_DIST, MAX_CAM_DIST);
      }
      this.lastPinchDist = dist;
      this.lastInteractionTime = performance.now();
      return;
    }

    if (!this.isDragging) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    // If user manually drags during playback, pause playback so they take immediate control
    if (this.isPlaying && Math.hypot(dx, dy) > 4) {
      this.pausePlayback();
    }

    // Altitude-scaled drag sensitivity keeps low-orbit close-up exploration silky & precise
    const altAboveSurface = Math.max(0.18, this.camDist - 1.0);
    const sensitivity = 0.145 * (altAboveSurface / 1.5);
    const dLng = -dx * sensitivity;
    const dLat = dy * sensitivity;

    this.targetLng += dLng;
    this.targetLat = THREE.MathUtils.clamp(this.targetLat + dLat, -85, 85);
    this.velLng = dLng * 0.55;
    this.velLat = dLat * 0.55;
    this.lastInteractionTime = performance.now();
  };

  private onPointerUp = (e: PointerEvent): void => {
    this.activePointers.delete(e.pointerId);
    if (this.activePointers.size < 2) {
      this.lastPinchDist = 0;
    }
    if (this.activePointers.size === 0) {
      this.isDragging = false;
      this.lastInteractionTime = performance.now();
    }
  };

  private onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    // Smooth proportional exponential zoom across global and low-orbit close-up scales
    const clampedDelta = THREE.MathUtils.clamp(e.deltaY, -180, 180);
    const zoomFactor = Math.exp(clampedDelta * 0.00115);
    this.targetDist = THREE.MathUtils.clamp(this.targetDist * zoomFactor, MIN_CAM_DIST, MAX_CAM_DIST);
    this.lastInteractionTime = performance.now();
  };

  private onDoubleClick = (e: MouseEvent): void => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObject(this.globeMesh, false);
    if (hits.length === 0) return;

    if (this.isPlaying) this.pausePlayback();

    const p = hits[0].point.clone().normalize();
    const lat = Math.asin(THREE.MathUtils.clamp(p.y, -1, 1)) * (180 / Math.PI);
    const theta = Math.atan2(p.z, -p.x);
    let lng = theta * (180 / Math.PI) - 180;
    if (lng < -180) lng += 360;
    if (lng > 180) lng -= 360;

    this.targetLat = THREE.MathUtils.clamp(lat, -84, 84);
    this.targetLng = lng;
    this.targetDist = this.targetDist < 1.48 ? 2.55 : Math.max(1.3, this.targetDist * 0.62);
    this.velLat = 0;
    this.velLng = 0;
    this.lastInteractionTime = performance.now();
  };

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    dom.style.touchAction = 'none';
    dom.style.cursor = 'grab';
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('pointercancel', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, { passive: false });
    dom.addEventListener('dblclick', this.onDoubleClick);
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('pointercancel', this.onPointerUp);
    dom.removeEventListener('wheel', this.onWheel);
    dom.removeEventListener('dblclick', this.onDoubleClick);

    this.clearGroup(this.arcsGroup);
    this.clearGroup(this.beaconsGroup);
    this.clearGroup(this.vehicleGroup);

    if (this.globeMaterial.map) this.globeMaterial.map.dispose();
    this.globeMaterial.dispose();
    this.globeMesh.geometry.dispose();
    this.cloudMaterial.dispose();
    this.cloudMesh.geometry.dispose();
    this.borderLines.geometry.dispose();
    this.borderMaterial.dispose();
    this.outerAtmoMat.dispose();
    this.innerAtmoMat.dispose();
    this.starsPoints.geometry.dispose();
    (this.starsPoints.material as THREE.Material).dispose();
    this.rippleMesh.geometry.dispose();
    this.rippleMat.dispose();

    this.renderer.dispose();
    if (dom.parentElement) {
      dom.parentElement.removeChild(dom);
    }
  }
}
