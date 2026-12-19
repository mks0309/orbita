export type ThemeId = 'obsidian' | 'orbital' | 'nature' | 'atlas';

export type TransportMode = 'flight' | 'train' | 'road' | 'sea';

export type AspectRatio = 'full' | '9:16' | '1:1' | '16:9';

export type ViewMode = 'trip' | 'passport';

export type DistanceUnit = 'km' | 'mi';

export type Continent =
  | 'North America'
  | 'South America'
  | 'Europe'
  | 'Asia'
  | 'Africa'
  | 'Oceania'
  | 'Antarctica';

export interface City {
  id: string;
  name: string;
  country: string;
  iso2: string;
  iso3: string;
  continent: Continent;
  iata?: string;
  lat: number;
  lng: number;
}

export interface TripStop {
  id: string;
  cityId?: string;
  name: string;
  country: string;
  iso2: string;
  continent: Continent;
  iata?: string;
  lat: number;
  lng: number;
  date: string;
  mode: TransportMode;
  caption?: string;
}

export interface Trip {
  id: string;
  name: string;
  subtitle?: string;
  createdAt: number;
  stops: TripStop[];
}

export type PlaybackPhase = 'idle' | 'traveling' | 'arrived' | 'finale';

export interface PlaybackSnapshot {
  isPlaying: boolean;
  phase: PlaybackPhase;
  currentLegIndex: number; // 0 .. stops.length - 2
  legProgress: number; // 0 .. 1 within current leg
  totalProgress: number; // 0 .. 1 across entire journey
  distanceCoveredKm: number;
  activeStopIndex: number;
  speed: number;
}

export interface ProjectedLabel {
  id: string;
  name: string;
  iata?: string;
  country: string;
  x: number;
  y: number;
  visible: boolean;
  isActive: boolean;
  isVisited: boolean;
  opacity: number;
}

export interface TripStats {
  totalKm: number;
  totalMiles: number;
  estimatedHours: number;
  countriesCount: number;
  countriesIso2: string[];
  continentsCount: number;
  continents: Continent[];
  earthCircumferencePct: number;
  worldExploredPct: number;
  legDistancesKm: number[];
  modeCounts: Record<TransportMode, number>;
}

export interface PassportStats {
  totalTrips: number;
  totalStops: number;
  totalKm: number;
  totalMiles: number;
  countriesCount: number;
  countriesIso2: string[];
  worldExploredPct: number;
  earthCircumferencePct: number;
  continentBreakdown: {
    continent: Continent;
    countries: number;
    totalCountries: number;
    pct: number;
  }[];
  topRoutes: {
    from: string;
    to: string;
    distanceKm: number;
    mode: TransportMode;
    tripName: string;
  }[];
}
