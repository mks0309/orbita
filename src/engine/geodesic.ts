import * as THREE from 'three';
import { Continent, PassportStats, TransportMode, Trip, TripStats, TripStop } from '../types';

export const EARTH_RADIUS_KM = 6371;
export const EARTH_CIRCUMFERENCE_KM = 40075;
export const TOTAL_WORLD_COUNTRIES = 195;

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export const CONTINENT_COUNTRY_TOTALS: Record<Continent, number> = {
  Africa: 54,
  Asia: 48,
  Europe: 44,
  'North America': 23,
  Oceania: 14,
  'South America': 12,
  Antarctica: 1,
};

/**
 * Exact spherical-to-Cartesian conversion aligned with Three.js SphereGeometry equirectangular UV mapping.
 * (lat=0, lng=0) -> (+r, 0, 0), North Pole -> (0, +r, 0), East (+lng) -> -z, West (-lng) -> +z.
 */
export function latLngToVector3(lat: number, lng: number, radius = 1): THREE.Vector3 {
  const phi = (90 - lat) * DEG2RAD;
  const theta = (lng + 180) * DEG2RAD;
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const y = radius * Math.cos(phi);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  return new THREE.Vector3(x, y, z);
}

/**
 * Inverse conversion: Cartesian position on sphere -> { lat, lng } in degrees.
 */
export function vector3ToLatLng(vec: THREE.Vector3): { lat: number; lng: number } {
  const n = vec.clone().normalize();
  const lat = Math.asin(THREE.MathUtils.clamp(n.y, -1, 1)) * RAD2DEG;
  const theta = Math.atan2(n.z, -n.x); // -PI..PI
  let lng = theta * RAD2DEG - 180;
  if (lng < -180) lng += 360;
  if (lng > 180) lng -= 360;
  return { lat, lng };
}

/**
 * Great-circle Haversine distance in kilometers.
 */
export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const dLat = (lat2 - lat1) * DEG2RAD;
  const dLng = (lng2 - lng1) * DEG2RAD;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * DEG2RAD) *
      Math.cos(lat2 * DEG2RAD) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
  return EARTH_RADIUS_KM * c;
}

export function kmToMiles(km: number): number {
  return km * 0.621371;
}

export function estimateTravelTimeHours(distKm: number, mode: TransportMode): number {
  switch (mode) {
    case 'flight':
      return distKm / 820 + 0.55;
    case 'train':
      return (distKm * 1.18) / 145;
    case 'road':
      return (distKm * 1.25) / 82;
    case 'sea':
      return (distKm * 1.15) / 38;
  }
}

export function formatDuration(hours: number): string {
  const totalMins = Math.round(hours * 60);
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

/**
 * Computes exact spherical geodesic arc points using great-circle slerp
 * with smooth parabolic/cubic altitude lift scaled dynamically to leg distance & transport mode.
 */
export function computeGeodesicArcPoints(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number,
  mode: TransportMode = 'flight',
  segments = 72,
  baseRadius = 1.004,
): { points: THREE.Vector3[]; angularDistance: number; maxLift: number } {
  const vStart = latLngToVector3(fromLat, fromLng, 1).normalize();
  const vEnd = latLngToVector3(toLat, toLng, 1).normalize();

  const dot = THREE.MathUtils.clamp(vStart.dot(vEnd), -1, 1);
  const omega = Math.acos(dot); // 0..PI

  // Mode-aware altitude lift: flights soar gracefully, trains/road/sea hug the Earth closely
  const modeScale =
    mode === 'flight' ? 1.0 : mode === 'train' ? 0.24 : mode === 'road' ? 0.16 : 0.18;

  const normalizedAngle = omega / Math.PI; // 0..1
  const rawLift = Math.min(0.42, 0.025 + Math.pow(normalizedAngle, 0.85) * 0.38);
  const maxLift = rawLift * modeScale;

  const points: THREE.Vector3[] = [];
  const sinOmega = Math.sin(omega);

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    let p: THREE.Vector3;

    if (omega < 0.0005) {
      p = vStart.clone().lerp(vEnd, t).normalize();
    } else if (Math.abs(Math.PI - omega) < 0.001) {
      // Antipodal fallback: pick orthogonal axis
      const ortho =
        Math.abs(vStart.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
      const axis = new THREE.Vector3().crossVectors(vStart, ortho).normalize();
      p = vStart.clone().applyAxisAngle(axis, omega * t);
    } else {
      const a = Math.sin((1 - t) * omega) / sinOmega;
      const b = Math.sin(t * omega) / sinOmega;
      p = new THREE.Vector3(
        a * vStart.x + b * vEnd.x,
        a * vStart.y + b * vEnd.y,
        a * vStart.z + b * vEnd.z,
      ).normalize();
    }

    // Smooth arch lift profile: zero at endpoints, smooth peak at midpoint
    const lift = Math.sin(Math.PI * t) ** 1.15 * maxLift;
    points.push(p.multiplyScalar(baseRadius + lift));
  }

  return { points, angularDistance: omega, maxLift };
}

export function computeTripStats(stops: TripStop[]): TripStats {
  const legDistancesKm: number[] = [];
  let totalKm = 0;
  let estimatedHours = 0;
  const countriesSet = new Set<string>();
  const continentsSet = new Set<Continent>();
  const modeCounts: Record<TransportMode, number> = {
    flight: 0,
    train: 0,
    road: 0,
    sea: 0,
  };

  for (let i = 0; i < stops.length; i++) {
    const stop = stops[i];
    if (stop.iso2) countriesSet.add(stop.iso2.toUpperCase());
    if (stop.continent) continentsSet.add(stop.continent);
    if (i > 0) {
      const prev = stops[i - 1];
      const dist = haversineDistanceKm(prev.lat, prev.lng, stop.lat, stop.lng);
      legDistancesKm.push(dist);
      totalKm += dist;
      estimatedHours += estimateTravelTimeHours(dist, stop.mode);
      modeCounts[stop.mode] = (modeCounts[stop.mode] || 0) + 1;
    }
  }

  return {
    totalKm,
    totalMiles: kmToMiles(totalKm),
    estimatedHours,
    countriesCount: countriesSet.size,
    countriesIso2: Array.from(countriesSet),
    continentsCount: continentsSet.size,
    continents: Array.from(continentsSet),
    earthCircumferencePct: (totalKm / EARTH_CIRCUMFERENCE_KM) * 100,
    worldExploredPct: (countriesSet.size / TOTAL_WORLD_COUNTRIES) * 100,
    legDistancesKm,
    modeCounts,
  };
}

export function computePassportStats(trips: Trip[]): PassportStats {
  const countriesByContinent: Record<Continent, Set<string>> = {
    Europe: new Set(),
    Asia: new Set(),
    'North America': new Set(),
    'South America': new Set(),
    Africa: new Set(),
    Oceania: new Set(),
    Antarctica: new Set(),
  };

  const allCountries = new Set<string>();
  let totalKm = 0;
  let totalStops = 0;
  const routes: PassportStats['topRoutes'] = [];

  for (const trip of trips) {
    totalStops += trip.stops.length;
    for (let i = 0; i < trip.stops.length; i++) {
      const stop = trip.stops[i];
      if (stop.iso2) {
        const code = stop.iso2.toUpperCase();
        allCountries.add(code);
        if (stop.continent && countriesByContinent[stop.continent]) {
          countriesByContinent[stop.continent].add(code);
        }
      }
      if (i > 0) {
        const prev = trip.stops[i - 1];
        const dist = haversineDistanceKm(prev.lat, prev.lng, stop.lat, stop.lng);
        totalKm += dist;
        routes.push({
          from: prev.name,
          to: stop.name,
          distanceKm: dist,
          mode: stop.mode,
          tripName: trip.name,
        });
      }
    }
  }

  routes.sort((a, b) => b.distanceKm - a.distanceKm);

  const continentBreakdown = (Object.keys(CONTINENT_COUNTRY_TOTALS) as Continent[]).map(
    (continent) => {
      const count = countriesByContinent[continent].size;
      const total = CONTINENT_COUNTRY_TOTALS[continent];
      return {
        continent,
        countries: count,
        totalCountries: total,
        pct: Math.min(100, (count / total) * 100),
      };
    },
  );
  continentBreakdown.sort((a, b) => b.countries - a.countries);

  return {
    totalTrips: trips.length,
    totalStops,
    totalKm,
    totalMiles: kmToMiles(totalKm),
    countriesCount: allCountries.size,
    countriesIso2: Array.from(allCountries),
    worldExploredPct: (allCountries.size / TOTAL_WORLD_COUNTRIES) * 100,
    earthCircumferencePct: (totalKm / EARTH_CIRCUMFERENCE_KM) * 100,
    continentBreakdown,
    topRoutes: routes.slice(0, 5),
  };
}
