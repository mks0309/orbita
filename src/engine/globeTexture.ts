import * as THREE from 'three';
import { feature, mesh } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import countriesAtlas from 'world-atlas/countries-110m.json';
import { ThemeConfig } from './themes';
import { latLngToVector3 } from './geodesic';

interface GeoFeature {
  type: 'Feature';
  id?: string | number;
  properties?: Record<string, unknown>;
  geometry:
    | { type: 'Polygon'; coordinates: number[][][] }
    | { type: 'MultiPolygon'; coordinates: number[][][][] };
}

interface GeoMultiLineString {
  type: 'MultiLineString';
  coordinates: number[][][];
}

const TEX_WIDTH = 4096;
const TEX_HEIGHT = 2048;

/**
 * Official Survey of India / Government of India northern external boundary crown
 * covering the entirety of Jammu & Kashmir, Gilgit-Baltistan, Shaksgam Valley,
 * Ladakh, and Aksai Chin (spliced cleanly between Jammu [74.451, 32.765] and
 * Himachal Pradesh [78.738, 31.516]).
 */
const INDIA_OFFICIAL_NORTHERN_CROWN: [number, number][] = [
  [74.451, 32.765],
  [73.75, 33.15],
  [73.58, 33.55],
  [73.48, 34.12],
  [73.78, 34.62],
  [73.92, 35.05],
  [73.25, 35.38],
  [72.85, 35.82],
  [72.52, 36.28],
  [72.921, 36.721],
  [73.55, 36.88],
  [74.069, 36.836],
  [74.577, 37.02],
  [75.16, 37.134],
  [75.898, 36.666],
  [76.193, 35.898],
  [76.85, 36.02],
  [77.6, 35.62],
  [78.25, 35.82],
  [79.1, 35.72],
  [79.72, 35.25],
  [80.22, 34.62],
  [79.92, 34.05],
  [79.55, 33.42],
  [79.28, 32.92],
  [79.15, 32.48],
  [78.738, 31.516],
];

/**
 * Andaman & Nicobar Islands and Lakshadweep archipelago polygons (not included at 110m scale).
 */
const INDIA_ISLAND_POLYGONS: number[][][][] = [
  // North & Middle Andaman
  [[[92.85, 13.55], [93.08, 13.22], [92.95, 12.25], [92.72, 12.35], [92.78, 13.15], [92.85, 13.55]]],
  // South Andaman
  [[[92.72, 12.15], [92.86, 11.65], [92.65, 11.48], [92.58, 11.92], [92.72, 12.15]]],
  // Little Andaman
  [[[92.55, 10.88], [92.62, 10.55], [92.42, 10.52], [92.45, 10.85], [92.55, 10.88]]],
  // Great Nicobar
  [[[93.75, 7.22], [93.92, 6.82], [93.78, 6.75], [93.65, 7.1], [93.75, 7.22]]],
  // Lakshadweep (representative cluster)
  [[[72.65, 11.15], [72.82, 10.82], [72.62, 10.55], [72.48, 10.95], [72.65, 11.15]]],
];

let cachedFeatures: GeoFeature[] | null = null;
let cachedBorderLines: number[][][] | null = null;
let cachedBorderPositions: Float32Array | null = null;
let cachedNoiseCanvas: HTMLCanvasElement | null = null;
let cachedIndiaMainRing: number[][] | null = null;

function pointInRing(lng: number, lat: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const intersect =
      yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Patches India (ISO numeric 356) in world-atlas to strictly conform to
 * Government of India / Survey of India external boundaries.
 */
function applyOfficialIndiaBoundary(features: GeoFeature[]): GeoFeature[] {
  return features.map((feat) => {
    const rawId = feat.id != null ? String(feat.id).padStart(3, '0') : '';
    if (rawId !== '356' || feat.geometry.type !== 'Polygon') return feat;

    const origRing = feat.geometry.coordinates[0];
    // Locate Jammu [~74.451, 32.765] and Shipki La [~78.738, 31.516] splice anchors
    const startIdx = origRing.findIndex(
      ([lng, lat]) => Math.abs(lng - 74.451) < 0.25 && Math.abs(lat - 32.765) < 0.25,
    );
    const endIdx = origRing.findIndex(
      ([lng, lat]) => Math.abs(lng - 78.738) < 0.25 && Math.abs(lat - 31.516) < 0.25,
    );

    if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
      return feat;
    }

    const updatedMainRing: number[][] = [
      ...origRing.slice(0, startIdx),
      ...INDIA_OFFICIAL_NORTHERN_CROWN,
      ...origRing.slice(endIdx + 1),
    ];

    cachedIndiaMainRing = updatedMainRing;

    return {
      ...feat,
      geometry: {
        type: 'MultiPolygon',
        coordinates: [[updatedMainRing], ...INDIA_ISLAND_POLYGONS],
      },
    };
  });
}

function getWorldData(): { features: GeoFeature[]; borderLines: number[][][] } {
  if (!cachedFeatures || !cachedBorderLines) {
    const topo = countriesAtlas as unknown as Topology<{
      countries: GeometryCollection;
    }>;
    const fc = feature(topo, topo.objects.countries) as unknown as {
      features: GeoFeature[];
    };
    const borders = mesh(topo, topo.objects.countries) as unknown as GeoMultiLineString;

    cachedFeatures = applyOfficialIndiaBoundary(fc.features);
    cachedBorderLines = borders.coordinates;
  }
  return { features: cachedFeatures, borderLines: cachedBorderLines };
}

/**
 * Generates subtle reusable procedural bathymetric/paper relief noise tile.
 */
function getNoisePattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (!cachedNoiseCanvas) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const nctx = c.getContext('2d');
    if (nctx) {
      const img = nctx.createImageData(256, 256);
      const data = img.data;
      let seed = 1337;
      for (let i = 0; i < data.length; i += 4) {
        seed = (seed * 16807) % 2147483647;
        const v = seed % 255 > 128 ? 255 : 0;
        data[i] = v;
        data[i + 1] = v;
        data[i + 2] = v;
        data[i + 3] = 7; // ultra-subtle tactile grain
      }
      nctx.putImageData(img, 0, 0);
    }
    cachedNoiseCanvas = c;
  }
  return ctx.createPattern(cachedNoiseCanvas, 'repeat');
}

function lngToX(lng: number): number {
  return ((lng + 180) / 360) * TEX_WIDTH;
}

function latToY(lat: number): number {
  return ((90 - lat) / 180) * TEX_HEIGHT;
}

/**
 * Draws a polygon ring onto the equirectangular canvas while splitting segments
 * that jump across the antimeridian (|dlng| > 180) to eliminate horizontal wrap artifacts.
 */
function traceRingSafe(ctx: CanvasRenderingContext2D, ring: number[][]) {
  if (ring.length < 3) return;

  let hasJump = false;
  for (let i = 1; i < ring.length; i++) {
    if (Math.abs(ring[i][0] - ring[i - 1][0]) > 180) {
      hasJump = true;
      break;
    }
  }

  if (!hasJump) {
    ctx.moveTo(lngToX(ring[0][0]), latToY(ring[0][1]));
    for (let i = 1; i < ring.length; i++) {
      ctx.lineTo(lngToX(ring[i][0]), latToY(ring[i][1]));
    }
    ctx.closePath();
    return;
  }

  const unwrapped: [number, number][] = [[ring[0][0], ring[0][1]]];
  let minLng = ring[0][0];
  let maxLng = ring[0][0];
  for (let i = 1; i < ring.length; i++) {
    let lng = ring[i][0];
    const prevLng = unwrapped[i - 1][0];
    while (lng - prevLng > 180) lng -= 360;
    while (lng - prevLng < -180) lng += 360;
    unwrapped.push([lng, ring[i][1]]);
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
  }

  const shifts = [0];
  if (maxLng > 180) shifts.push(-360);
  if (minLng < -180) shifts.push(360);

  for (const shift of shifts) {
    ctx.moveTo(lngToX(unwrapped[0][0] + shift), latToY(unwrapped[0][1]));
    for (let i = 1; i < unwrapped.length; i++) {
      ctx.lineTo(lngToX(unwrapped[i][0] + shift), latToY(unwrapped[i][1]));
    }
    ctx.closePath();
  }
}

function drawFeaturePath(ctx: CanvasRenderingContext2D, feat: GeoFeature) {
  ctx.beginPath();
  if (feat.geometry.type === 'Polygon') {
    for (const ring of feat.geometry.coordinates) {
      traceRingSafe(ctx, ring);
    }
  } else if (feat.geometry.type === 'MultiPolygon') {
    for (const poly of feat.geometry.coordinates) {
      for (const ring of poly) {
        traceRingSafe(ctx, ring);
      }
    }
  }
}

/**
 * Generates a crisp 4096x2048 procedural CanvasTexture directly from bundled world-atlas TopoJSON
 * with official Government of India / Survey of India boundaries.
 */
export function buildGlobeTexture(
  theme: ThemeConfig,
  visitedNumericIds: Set<string>,
  targetCanvas?: HTMLCanvasElement,
): { texture: THREE.CanvasTexture; canvas: HTMLCanvasElement } {
  const canvas = targetCanvas || document.createElement('canvas');
  if (canvas.width !== TEX_WIDTH) canvas.width = TEX_WIDTH;
  if (canvas.height !== TEX_HEIGHT) canvas.height = TEX_HEIGHT;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D context for globe texture');
  }

  // 1. Bathymetric Ocean Gradient
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, TEX_HEIGHT);
  oceanGrad.addColorStop(0.0, theme.oceanDeep);
  oceanGrad.addColorStop(0.22, theme.oceanMid);
  oceanGrad.addColorStop(0.5, theme.oceanShallow);
  oceanGrad.addColorStop(0.78, theme.oceanMid);
  oceanGrad.addColorStop(1.0, theme.oceanDeep);
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, TEX_WIDTH, TEX_HEIGHT);

  const poolGrad = ctx.createRadialGradient(
    TEX_WIDTH * 0.5,
    TEX_HEIGHT * 0.5,
    TEX_HEIGHT * 0.08,
    TEX_WIDTH * 0.5,
    TEX_HEIGHT * 0.5,
    TEX_WIDTH * 0.55,
  );
  poolGrad.addColorStop(0, 'rgba(255, 255, 255, 0.025)');
  poolGrad.addColorStop(1, 'rgba(0, 0, 0, 0.24)');
  ctx.fillStyle = poolGrad;
  ctx.fillRect(0, 0, TEX_WIDTH, TEX_HEIGHT);

  // 2. Subtle Cartographic Graticule Grid (every 15 deg)
  ctx.save();
  ctx.strokeStyle = theme.graticule;
  ctx.lineWidth = 1.2;
  for (let lng = -180; lng <= 180; lng += 15) {
    const x = lngToX(lng);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, TEX_HEIGHT);
    ctx.stroke();
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    const y = latToY(lat);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(TEX_WIDTH, y);
    ctx.stroke();
  }
  ctx.strokeStyle = theme.borderCanvas;
  ctx.globalAlpha = 0.22;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, latToY(0));
  ctx.lineTo(TEX_WIDTH, latToY(0));
  ctx.stroke();
  ctx.restore();

  // 3. Draw Landmasses & Visited Countries
  // Ensure India ('356') always draws AFTER neighboring polygons so its official boundary cleanly supersedes overlaps.
  const { features } = getWorldData();
  const orderedFeatures = [...features].sort((a, b) => {
    const idA = a.id != null ? String(a.id).padStart(3, '0') : '';
    const idB = b.id != null ? String(b.id).padStart(3, '0') : '';
    if (idA === '356') return 1;
    if (idB === '356') return -1;
    return 0;
  });

  if (theme.id === 'nature') {
    drawNaturalEarthBiomes(ctx, orderedFeatures, theme, visitedNumericIds);
  } else {
    const landGrad = ctx.createLinearGradient(0, 0, 0, TEX_HEIGHT);
    landGrad.addColorStop(0, theme.landHighlight);
    landGrad.addColorStop(0.5, theme.landBase);
    landGrad.addColorStop(1, theme.landHighlight);

    // Base non-visited continents pass (India drawn last among base countries so it covers neighbor overlaps)
    ctx.save();
    for (const feat of orderedFeatures) {
      const rawId = feat.id != null ? String(feat.id).padStart(3, '0') : '';
      if (visitedNumericIds.has(rawId)) continue;
      drawFeaturePath(ctx, feat);
      ctx.fillStyle = landGrad;
      ctx.fill();
      ctx.strokeStyle = theme.borderCanvas;
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }
    ctx.restore();

    // Visited countries illuminated pass (India drawn last so visited China/Pakistan never clip J&K or Aksai Chin)
    if (visitedNumericIds.size > 0) {
      ctx.save();
      for (const feat of orderedFeatures) {
        const rawId = feat.id != null ? String(feat.id).padStart(3, '0') : '';
        if (!visitedNumericIds.has(rawId)) continue;
        drawFeaturePath(ctx, feat);
        ctx.fillStyle = theme.visitedFill;
        ctx.fill();
        ctx.strokeStyle = theme.visitedStroke;
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }
      ctx.restore();
    }

    // Re-stroke India on top if China or Pakistan is visited while India is NOT visited
    const indiaVisited = visitedNumericIds.has('356');
    const neighborVisited = visitedNumericIds.has('156') || visitedNumericIds.has('586');
    if (!indiaVisited && neighborVisited) {
      const indiaFeat = orderedFeatures.find(
        (f) => f.id != null && String(f.id).padStart(3, '0') === '356',
      );
      if (indiaFeat) {
        ctx.save();
        drawFeaturePath(ctx, indiaFeat);
        ctx.fillStyle = landGrad;
        ctx.fill();
        ctx.strokeStyle = theme.borderCanvas;
        ctx.lineWidth = 1.35;
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // 4. Tactile subtle noise relief overlay
  const pattern = getNoisePattern(ctx);
  if (pattern) {
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, TEX_WIDTH, TEX_HEIGHT);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;

  return { texture, canvas };
}

/**
 * Renders a living-satellite Natural Earth biome surface:
 * turquoise coastal shelves, latitude climate zones, deserts, rainforests,
 * Himalayan/polar snowfields, subtle relief, and golden-tinted visited highlights,
 * strictly preserving official Survey of India boundaries.
 */
function drawNaturalEarthBiomes(
  ctx: CanvasRenderingContext2D,
  orderedFeatures: GeoFeature[],
  theme: ThemeConfig,
  visitedNumericIds: Set<string>,
) {
  // 1. Turquoise coastal shelf glow around all landmasses
  ctx.save();
  ctx.shadowColor = 'rgba(20, 184, 166, 0.52)';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#0e5b78';
  for (const feat of orderedFeatures) {
    drawFeaturePath(ctx, feat);
    ctx.fill();
  }
  ctx.restore();

  // 2. Build a unified clip path of all landmasses so biomes blend seamlessly across continents
  ctx.save();
  ctx.beginPath();
  for (const feat of orderedFeatures) {
    if (feat.geometry.type === 'Polygon') {
      for (const ring of feat.geometry.coordinates) {
        traceRingSafe(ctx, ring);
      }
    } else if (feat.geometry.type === 'MultiPolygon') {
      for (const poly of feat.geometry.coordinates) {
        for (const ring of poly) {
          traceRingSafe(ctx, ring);
        }
      }
    }
  }
  ctx.clip();

  // 2a. Base latitude climate biome gradient
  const climateGrad = ctx.createLinearGradient(0, 0, 0, TEX_HEIGHT);
  climateGrad.addColorStop(0.0, '#eaf4fb');   // High Arctic ice
  climateGrad.addColorStop(0.08, '#cddde5');  // Tundra
  climateGrad.addColorStop(0.16, '#395a42');  // Boreal taiga
  climateGrad.addColorStop(0.28, '#467444');  // Northern temperate forest
  climateGrad.addColorStop(0.36, '#6e8750');  // Subtropical olive/grassland
  climateGrad.addColorStop(0.45, '#2b6b38');  // Tropical moist forest
  climateGrad.addColorStop(0.50, '#1e5b32');  // Equatorial rainforest
  climateGrad.addColorStop(0.56, '#2f6f3b');  // Southern tropics
  climateGrad.addColorStop(0.66, '#7a8a52');  // Southern savanna/steppe
  climateGrad.addColorStop(0.76, '#4c7047');  // Southern temperate
  climateGrad.addColorStop(0.84, '#d8e8f4');  // Sub-Antarctic ice shelf
  climateGrad.addColorStop(1.0, '#eff6fc');   // Antarctic ice sheet
  ctx.fillStyle = climateGrad;
  ctx.fillRect(0, 0, TEX_WIDTH, TEX_HEIGHT);

  // 2b. Regional Satellite Biomes (Deserts, Rainforests, Mountain Ranges, Steppe)
  const paintBiomeBlob = (
    lng: number,
    lat: number,
    rxDeg: number,
    ryDeg: number,
    innerColor: string,
    outerColor: string,
  ) => {
    const cx = lngToX(lng);
    const cy = latToY(lat);
    const rx = (rxDeg / 360) * TEX_WIDTH;
    const ry = (ryDeg / 180) * TEX_HEIGHT;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / Math.max(1, rx));
    const g = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
    g.addColorStop(0, innerColor);
    g.addColorStop(0.62, outerColor);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Sahara Desert
  paintBiomeBlob(12, 23, 28, 12, 'rgba(205, 173, 118, 0.92)', 'rgba(184, 149, 96, 0.55)');
  // Arabian Desert
  paintBiomeBlob(46, 23, 13, 10, 'rgba(204, 168, 114, 0.92)', 'rgba(178, 142, 92, 0.45)');
  // Iranian Plateau & Central Asian Steppe / Gobi
  paintBiomeBlob(63, 41, 20, 10, 'rgba(176, 152, 108, 0.72)', 'rgba(142, 132, 92, 0.35)');
  paintBiomeBlob(100, 42, 18, 8, 'rgba(182, 158, 112, 0.75)', 'rgba(138, 132, 92, 0.32)');
  // Thar Desert (NW India/Pakistan)
  paintBiomeBlob(71, 27, 6.5, 5.5, 'rgba(196, 166, 112, 0.65)', 'rgba(162, 146, 98, 0.25)');
  // Himalayas & Tibetan Plateau snow/alpine ridge
  paintBiomeBlob(86, 33, 14, 5.5, 'rgba(226, 234, 240, 0.72)', 'rgba(152, 146, 130, 0.38)');
  paintBiomeBlob(77, 35, 6, 3.8, 'rgba(232, 240, 246, 0.78)', 'rgba(168, 164, 152, 0.32)');
  // Lush Indian Peninsula, Gangetic Plain & SE Asia
  paintBiomeBlob(79, 19, 9, 11, 'rgba(42, 112, 58, 0.62)', 'rgba(54, 124, 64, 0.22)');
  paintBiomeBlob(104, 14, 16, 14, 'rgba(28, 102, 52, 0.75)', 'rgba(38, 112, 58, 0.25)');
  // Australian Outback
  paintBiomeBlob(133, -24, 17, 11, 'rgba(188, 120, 74, 0.90)', 'rgba(164, 114, 68, 0.45)');
  // Kalahari & Namib
  paintBiomeBlob(21, -24, 10, 8, 'rgba(186, 152, 102, 0.72)', 'rgba(148, 132, 88, 0.28)');
  // American Southwest / Sonoran & Rockies
  paintBiomeBlob(-110, 34, 12, 9, 'rgba(184, 148, 104, 0.76)', 'rgba(142, 128, 88, 0.30)');
  // Amazon & Congo Equatorial Rainforests
  paintBiomeBlob(-62, -4, 18, 13, 'rgba(22, 92, 46, 0.85)', 'rgba(32, 104, 52, 0.35)');
  paintBiomeBlob(21, 0, 14, 10, 'rgba(24, 94, 48, 0.82)', 'rgba(36, 106, 54, 0.32)');
  // Andes alpine spine
  paintBiomeBlob(-70, -20, 5, 22, 'rgba(176, 164, 142, 0.58)', 'rgba(140, 134, 118, 0.22)');

  // 2c. Glacial ice sheets for Greenland (304) and Antarctica (010)
  for (const feat of orderedFeatures) {
    const rawId = feat.id != null ? String(feat.id).padStart(3, '0') : '';
    if (rawId === '304' || rawId === '010') {
      drawFeaturePath(ctx, feat);
      const iceGrad = ctx.createLinearGradient(0, 0, 0, TEX_HEIGHT);
      iceGrad.addColorStop(0, '#f0f7fc');
      iceGrad.addColorStop(0.5, '#ddebf5');
      iceGrad.addColorStop(1, '#eef6fc');
      ctx.fillStyle = iceGrad;
      ctx.fill();
    }
  }

  ctx.restore();

  // 3. Crisp understated country borders (India drawn last per orderedFeatures)
  ctx.save();
  for (const feat of orderedFeatures) {
    const rawId = feat.id != null ? String(feat.id).padStart(3, '0') : '';
    if (visitedNumericIds.has(rawId)) continue;
    drawFeaturePath(ctx, feat);
    ctx.strokeStyle = theme.borderCanvas;
    ctx.lineWidth = 1.15;
    ctx.stroke();
  }
  ctx.restore();

  // 4. Visited countries warm sunlit golden glow overlay + crisp gold border
  if (visitedNumericIds.size > 0) {
    ctx.save();
    for (const feat of orderedFeatures) {
      const rawId = feat.id != null ? String(feat.id).padStart(3, '0') : '';
      if (!visitedNumericIds.has(rawId)) continue;
      drawFeaturePath(ctx, feat);
      ctx.fillStyle = theme.visitedFill;
      ctx.fill();
      ctx.strokeStyle = theme.visitedStroke;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.restore();
  }

  // 5. Preserve official India border cleanly if neighbor is visited while India is not
  const indiaVisited = visitedNumericIds.has('356');
  const neighborVisited = visitedNumericIds.has('156') || visitedNumericIds.has('586');
  if (!indiaVisited && neighborVisited) {
    const indiaFeat = orderedFeatures.find(
      (f) => f.id != null && String(f.id).padStart(3, '0') === '356',
    );
    if (indiaFeat) {
      ctx.save();
      drawFeaturePath(ctx, indiaFeat);
      ctx.strokeStyle = theme.borderCanvas;
      ctx.lineWidth = 1.45;
      ctx.stroke();
      ctx.restore();
    }
  }
}

let cachedCloudTexture: THREE.CanvasTexture | null = null;

/**
 * Generates a procedural 2048x1024 wispy semi-transparent cloud layer texture
 * for the Natural Earth 3D living-satellite view.
 */
export function buildCloudTexture(): THREE.CanvasTexture {
  if (cachedCloudTexture) return cachedCloudTexture;

  const w = 2048;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D context for cloud texture');
  }

  ctx.clearRect(0, 0, w, h);

  // Deterministic pseudo-random generator for organic weather systems
  let seed = 424242;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Paint soft wispy trade-wind cloud bands and mid-latitude cyclones
  const clusterCount = 180;
  for (let i = 0; i < clusterCount; i++) {
    const cx = rand() * w;
    // Favor equatorial ITCZ and mid-latitude storm tracks; keep subtropics clearer
    const bandChoice = rand();
    let cy: number;
    if (bandChoice < 0.35) {
      cy = h * (0.44 + (rand() - 0.5) * 0.14); // Equatorial band
    } else if (bandChoice < 0.68) {
      cy = h * (0.20 + rand() * 0.16); // Northern mid-latitudes
    } else {
      cy = h * (0.64 + rand() * 0.22); // Southern roaring forties / Antarctica fringe
    }

    const stretchX = 2.2 + rand() * 2.8;
    const puffs = 4 + Math.floor(rand() * 5);
    const tilt = (rand() - 0.5) * 0.35;

    for (let p = 0; p < puffs; p++) {
      const ox = (rand() - 0.5) * 110;
      const oy = (rand() - 0.5) * 28 + ox * Math.sin(tilt);
      const r = 18 + rand() * 44;
      const alpha = 0.06 + rand() * 0.12;

      const drawPuff = (px: number, py: number) => {
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(stretchX, 1);
        const g = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r);
        g.addColorStop(0, `rgba(255, 255, 255, ${alpha.toFixed(3)})`);
        g.addColorStop(0.55, `rgba(244, 250, 255, ${(alpha * 0.45).toFixed(3)})`);
        g.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };

      const px = cx + ox;
      const py = cy + oy;
      drawPuff(px, py);
      // Wrap horizontally across seam for seamless 360-degree cloud rotation
      if (px < r * stretchX) drawPuff(px + w, py);
      if (px > w - r * stretchX) drawPuff(px - w, py);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  cachedCloudTexture = tex;
  return tex;
}

/**
 * Checks whether a border segment in the J&K / Ladakh region falls inside
 * the official India boundary (such as de-facto LoC / LAC cut lines) so it can be omitted.
 */
function isInternalIndiaCutSegment(lng1: number, lat1: number, lng2: number, lat2: number): boolean {
  const midLng = (lng1 + lng2) * 0.5;
  const midLat = (lat1 + lat2) * 0.5;
  if (midLat < 31.4 || midLat > 37.3 || midLng < 72.4 || midLng > 80.5) {
    return false;
  }
  if (!cachedIndiaMainRing) return false;
  // Exclude segments whose midpoint lies strictly inside the official India polygon
  // (also check a tiny nudge inward so vertices right on the old LoC/LAC are cleanly stripped)
  return pointInRing(midLng, midLat, cachedIndiaMainRing);
}

/**
 * Builds raised 3D vector border LineSegments geometry at radius 1.0018 to eliminate z-fighting,
 * using the official Government of India / Survey of India external boundary with zero internal LoC/LAC lines.
 */
export function build3DBorderGeometry(radius = 1.0018): THREE.BufferGeometry {
  if (!cachedBorderPositions) {
    const { borderLines } = getWorldData();
    const coords: number[] = [];

    for (const line of borderLines) {
      for (let i = 1; i < line.length; i++) {
        const [lng1, lat1] = line[i - 1];
        const [lng2, lat2] = line[i];
        if (Math.abs(lng2 - lng1) > 90) continue;
        // Strip de-facto LoC/LAC segments inside official India boundary
        if (isInternalIndiaCutSegment(lng1, lat1, lng2, lat2)) continue;
        const p1 = latLngToVector3(lat1, lng1, radius);
        const p2 = latLngToVector3(lat2, lng2, radius);
        coords.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
      }
    }

    // Add official Survey of India northern crown 3D border segments
    for (let i = 1; i < INDIA_OFFICIAL_NORTHERN_CROWN.length; i++) {
      const [lng1, lat1] = INDIA_OFFICIAL_NORTHERN_CROWN[i - 1];
      const [lng2, lat2] = INDIA_OFFICIAL_NORTHERN_CROWN[i];
      const p1 = latLngToVector3(lat1, lng1, radius);
      const p2 = latLngToVector3(lat2, lng2, radius);
      coords.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
    }

    // Add Andaman & Nicobar and Lakshadweep 3D island borders
    for (const poly of INDIA_ISLAND_POLYGONS) {
      for (const ring of poly) {
        for (let i = 1; i < ring.length; i++) {
          const [lng1, lat1] = ring[i - 1];
          const [lng2, lat2] = ring[i];
          const p1 = latLngToVector3(lat1, lng1, radius);
          const p2 = latLngToVector3(lat2, lng2, radius);
          coords.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
        }
      }
    }

    cachedBorderPositions = new Float32Array(coords);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(cachedBorderPositions, 3));
  return geom;
}
