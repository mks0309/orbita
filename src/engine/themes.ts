import { ThemeId } from '../types';

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  tagline: string;
  swatch: string;
  swatchSecondary: string;
  // Space & Globe Canvas colors
  spaceBg: string;
  oceanDeep: string;
  oceanMid: string;
  oceanShallow: string;
  landBase: string;
  landHighlight: string;
  visitedFill: string;
  visitedStroke: string;
  borderCanvas: string;
  border3D: string;
  border3DOpacity: number;
  graticule: string;
  // Atmosphere Fresnel shader
  atmosphereOuter: string;
  atmosphereInner: string;
  atmosphereIntensity: number;
  // Route arcs & beacons
  arcStart: string;
  arcEnd: string;
  arcCompleted: string;
  arcPulse: string;
  beaconCore: string;
  beaconRing: string;
  // Starfield
  starColors: [string, string, string];
  // UI / HUD tokens
  accentHex: string;
  accentSoft: string;
  hudBg: string;
  hudBorder: string;
  hudText: string;
  hudMuted: string;
  useSerifHud: boolean;
  posterBgTop: string;
  posterBgBottom: string;
}

export const THEMES: Record<ThemeId, ThemeConfig> = {
  obsidian: {
    id: 'obsidian',
    name: 'Obsidian & Gold',
    tagline: 'Viral Luxury',
    swatch: '#d9b56c',
    swatchSecondary: '#0b0e16',
    spaceBg: '#04060b',
    oceanDeep: '#060911',
    oceanMid: '#0a101d',
    oceanShallow: '#111a2c',
    landBase: '#181c26',
    landHighlight: '#212735',
    visitedFill: '#47391f',
    visitedStroke: '#e6c57a',
    borderCanvas: 'rgba(217, 181, 108, 0.34)',
    border3D: '#c9a459',
    border3DOpacity: 0.36,
    graticule: 'rgba(217, 181, 108, 0.08)',
    atmosphereOuter: '#d9a959',
    atmosphereInner: '#f3d48c',
    atmosphereIntensity: 0.72,
    arcStart: '#f5d88e',
    arcEnd: '#e69b4a',
    arcCompleted: '#d9b56c',
    arcPulse: '#fff6db',
    beaconCore: '#fff3cf',
    beaconRing: '#e5be6b',
    starColors: ['#fff6e0', '#d8e4ff', '#f0cf95'],
    accentHex: '#e6c57a',
    accentSoft: 'rgba(230, 197, 122, 0.16)',
    hudBg: 'rgba(10, 13, 20, 0.74)',
    hudBorder: 'rgba(230, 197, 122, 0.22)',
    hudText: '#f6f2e9',
    hudMuted: 'rgba(246, 242, 233, 0.62)',
    useSerifHud: false,
    posterBgTop: '#070910',
    posterBgBottom: '#110f0d',
  },
  orbital: {
    id: 'orbital',
    name: 'Orbital Blue',
    tagline: 'Cinematic Space',
    swatch: '#38bdf8',
    swatchSecondary: '#071b36',
    spaceBg: '#020612',
    oceanDeep: '#05142b',
    oceanMid: '#082348',
    oceanShallow: '#0e3666',
    landBase: '#193549',
    landHighlight: '#234a62',
    visitedFill: '#125e78',
    visitedStroke: '#5eead4',
    borderCanvas: 'rgba(125, 211, 252, 0.34)',
    border3D: '#67e8f9',
    border3DOpacity: 0.34,
    graticule: 'rgba(56, 189, 248, 0.1)',
    atmosphereOuter: '#2596ff',
    atmosphereInner: '#67e8f9',
    atmosphereIntensity: 0.88,
    arcStart: '#67e8f9',
    arcEnd: '#38bdf8',
    arcCompleted: '#22d3ee',
    arcPulse: '#ffffff',
    beaconCore: '#ecfeff',
    beaconRing: '#38bdf8',
    starColors: ['#ffffff', '#bae6fd', '#c4b5fd'],
    accentHex: '#38bdf8',
    accentSoft: 'rgba(56, 189, 248, 0.18)',
    hudBg: 'rgba(6, 16, 34, 0.74)',
    hudBorder: 'rgba(103, 232, 249, 0.24)',
    hudText: '#f0f9ff',
    hudMuted: 'rgba(224, 242, 254, 0.65)',
    useSerifHud: false,
    posterBgTop: '#030a18',
    posterBgBottom: '#071830',
  },
  nature: {
    id: 'nature',
    name: 'Natural Earth',
    tagline: 'Living Satellite',
    swatch: '#34d399',
    swatchSecondary: '#0a3b5c',
    spaceBg: '#02060f',
    oceanDeep: '#041c38',
    oceanMid: '#073157',
    oceanShallow: '#0c4b78',
    landBase: '#2d633c',
    landHighlight: '#4b8248',
    visitedFill: 'rgba(250, 204, 21, 0.24)',
    visitedStroke: '#fde047',
    borderCanvas: 'rgba(255, 255, 255, 0.26)',
    border3D: '#d9f2ff',
    border3DOpacity: 0.26,
    graticule: 'rgba(186, 230, 253, 0.07)',
    atmosphereOuter: '#38bdf8',
    atmosphereInner: '#bae6fd',
    atmosphereIntensity: 0.94,
    arcStart: '#fde047',
    arcEnd: '#fb923c',
    arcCompleted: '#facc15',
    arcPulse: '#ffffff',
    beaconCore: '#ffffff',
    beaconRing: '#fde047',
    starColors: ['#ffffff', '#dbeafe', '#fef3c7'],
    accentHex: '#34d399',
    accentSoft: 'rgba(52, 211, 153, 0.18)',
    hudBg: 'rgba(5, 18, 28, 0.76)',
    hudBorder: 'rgba(52, 211, 153, 0.28)',
    hudText: '#f0fdf4',
    hudMuted: 'rgba(220, 252, 231, 0.68)',
    useSerifHud: false,
    posterBgTop: '#031020',
    posterBgBottom: '#072238',
  },
  atlas: {
    id: 'atlas',
    name: 'Editorial Atlas',
    tagline: 'Museum Cartography',
    swatch: '#d96b4e',
    swatchSecondary: '#221f1c',
    spaceBg: '#0e0d0b',
    oceanDeep: '#1a1917',
    oceanMid: '#23211e',
    oceanShallow: '#2d2a26',
    landBase: '#d8ceb9',
    landHighlight: '#e6decb',
    visitedFill: '#c96247',
    visitedStroke: '#f7ece1',
    borderCanvas: 'rgba(42, 37, 32, 0.55)',
    border3D: '#3b342c',
    border3DOpacity: 0.45,
    graticule: 'rgba(216, 206, 185, 0.11)',
    atmosphereOuter: '#d97a5c',
    atmosphereInner: '#f0d7b8',
    atmosphereIntensity: 0.55,
    arcStart: '#ef6c4d',
    arcEnd: '#c8422b',
    arcCompleted: '#d95b40',
    arcPulse: '#fff5e9',
    beaconCore: '#fff7ed',
    beaconRing: '#e06346',
    starColors: ['#f7efe4', '#e6d3bd', '#d4b89c'],
    accentHex: '#e36b4d',
    accentSoft: 'rgba(227, 107, 77, 0.18)',
    hudBg: 'rgba(24, 21, 18, 0.80)',
    hudBorder: 'rgba(226, 211, 190, 0.22)',
    hudText: '#f5efe6',
    hudMuted: 'rgba(245, 239, 230, 0.65)',
    useSerifHud: true,
    posterBgTop: '#161412',
    posterBgBottom: '#241e19',
  },
};

export const THEME_LIST: ThemeConfig[] = [
  THEMES.obsidian,
  THEMES.orbital,
  THEMES.nature,
  THEMES.atlas,
];
