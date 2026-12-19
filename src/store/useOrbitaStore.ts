import { useCallback, useEffect, useState } from 'react';
import {
  AspectRatio,
  DistanceUnit,
  ThemeId,
  Trip,
  TripStop,
  ViewMode,
} from '../types';
import { DEMO_TRIPS } from '../data/demoTrips';

const STORAGE_KEY_TRIPS = 'orbita_trips_v1';
const STORAGE_KEY_PREFS = 'orbita_prefs_v1';

interface StoredPrefs {
  themeId: ThemeId;
  unit: DistanceUnit;
  activeTripId: string;
}

function encodeBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeBase64Url(b64: string): string {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Compact URL hash serializer (#trip=...) so shared links load and auto-play that exact journey.
 */
export function encodeTripToHashUrl(trip: Trip): string {
  const compact = {
    n: trip.name,
    s: trip.stops.map((st) => [
      st.name,
      st.country,
      st.iso2,
      st.continent,
      st.iata || '',
      Number(st.lat.toFixed(4)),
      Number(st.lng.toFixed(4)),
      st.date,
      st.mode,
      st.caption || '',
    ]),
  };
  const encoded = encodeBase64Url(JSON.stringify(compact));
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#trip=${encoded}`;
}

export function decodeTripFromHash(hash: string): Trip | null {
  if (!hash || !hash.startsWith('#trip=')) return null;
  try {
    const raw = decodeBase64Url(hash.slice('#trip='.length));
    const parsed = JSON.parse(raw) as {
      n?: string;
      s?: [string, string, string, TripStop['continent'], string, number, number, string, TripStop['mode'], string][];
    };
    if (!parsed || !Array.isArray(parsed.s) || parsed.s.length === 0) return null;

    const now = Date.now();
    const stops: TripStop[] = parsed.s.map((row, idx) => ({
      id: `shared-${now}-${idx}`,
      name: String(row[0] || 'Stop'),
      country: String(row[1] || ''),
      iso2: String(row[2] || ''),
      continent: row[3] || 'Europe',
      iata: row[4] || undefined,
      lat: Number(row[5]) || 0,
      lng: Number(row[6]) || 0,
      date: String(row[7] || ''),
      mode: row[8] || 'flight',
      caption: row[9] || undefined,
    }));

    return {
      id: `shared-${now}`,
      name: parsed.n || 'Shared Journey',
      subtitle: 'Loaded from Shared Link',
      createdAt: now,
      stops,
    };
  } catch {
    return null;
  }
}

function loadInitialState(): {
  trips: Trip[];
  activeTripId: string;
  themeId: ThemeId;
  unit: DistanceUnit;
  loadedFromHash: boolean;
} {
  let trips: Trip[] = DEMO_TRIPS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_TRIPS);
    if (raw) {
      const parsed = JSON.parse(raw) as Trip[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        const existingIds = new Set(parsed.map((t) => t.id));
        const newDemos = DEMO_TRIPS.filter((d) => !existingIds.has(d.id));
        trips = [...parsed, ...newDemos];
      }
    }
  } catch {
    trips = DEMO_TRIPS;
  }

  let prefs: StoredPrefs = {
    themeId: 'obsidian',
    unit: 'km',
    activeTripId: trips[0].id,
  };
  try {
    const rawPrefs = localStorage.getItem(STORAGE_KEY_PREFS);
    if (rawPrefs) {
      const parsed = JSON.parse(rawPrefs) as Partial<StoredPrefs>;
      prefs = {
        themeId: parsed.themeId || 'obsidian',
        unit: parsed.unit || 'km',
        activeTripId:
          parsed.activeTripId && trips.some((t) => t.id === parsed.activeTripId)
            ? parsed.activeTripId
            : trips[0].id,
      };
    }
  } catch {
    // use defaults
  }

  let loadedFromHash = false;
  if (typeof window !== 'undefined' && window.location.hash.startsWith('#trip=')) {
    const shared = decodeTripFromHash(window.location.hash);
    if (shared) {
      trips = [shared, ...trips];
      prefs.activeTripId = shared.id;
      loadedFromHash = true;
    }
  }

  return {
    trips,
    activeTripId: prefs.activeTripId,
    themeId: prefs.themeId,
    unit: prefs.unit,
    loadedFromHash,
  };
}

export function useOrbitaStore() {
  const [initial] = useState(loadInitialState);
  const [trips, setTrips] = useState<Trip[]>(initial.trips);
  const [activeTripId, setActiveTripId] = useState<string>(initial.activeTripId);
  const [themeId, setThemeId] = useState<ThemeId>(initial.themeId);
  const [unit, setUnit] = useState<DistanceUnit>(initial.unit);
  const [viewMode, setViewMode] = useState<ViewMode>('trip');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('full');

  // Persist trips automatically
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_TRIPS, JSON.stringify(trips));
    } catch {
      // ignore quota errors
    }
  }, [trips]);

  // Persist preferences automatically
  useEffect(() => {
    try {
      const payload: StoredPrefs = { themeId, unit, activeTripId };
      localStorage.setItem(STORAGE_KEY_PREFS, JSON.stringify(payload));
    } catch {
      // ignore quota errors
    }
  }, [themeId, unit, activeTripId]);

  const activeTrip = trips.find((t) => t.id === activeTripId) || trips[0] || null;

  const createTrip = useCallback((name: string) => {
    const newTrip: Trip = {
      id: `trip-${Date.now()}`,
      name: name.trim() || 'Untitled Journey',
      subtitle: 'Custom Itinerary',
      createdAt: Date.now(),
      stops: [],
    };
    setTrips((prev) => [newTrip, ...prev]);
    setActiveTripId(newTrip.id);
    setViewMode('trip');
    return newTrip;
  }, []);

  const renameTrip = useCallback((tripId: string, name: string) => {
    setTrips((prev) =>
      prev.map((t) => (t.id === tripId ? { ...t, name: name.trim() || t.name } : t)),
    );
  }, []);

  const duplicateTrip = useCallback((tripId: string) => {
    setTrips((prev) => {
      const src = prev.find((t) => t.id === tripId);
      if (!src) return prev;
      const now = Date.now();
      const copy: Trip = {
        ...src,
        id: `trip-${now}`,
        name: `${src.name} (Copy)`,
        createdAt: now,
        stops: src.stops.map((s, i) => ({ ...s, id: `stop-${now}-${i}` })),
      };
      setActiveTripId(copy.id);
      return [copy, ...prev];
    });
  }, []);

  const deleteTrip = useCallback(
    (tripId: string) => {
      setTrips((prev) => {
        if (prev.length <= 1) return prev;
        const filtered = prev.filter((t) => t.id !== tripId);
        if (activeTripId === tripId && filtered.length > 0) {
          setActiveTripId(filtered[0].id);
        }
        return filtered;
      });
    },
    [activeTripId],
  );

  const addStop = useCallback((tripId: string, stop: Omit<TripStop, 'id'>) => {
    const newStop: TripStop = {
      ...stop,
      id: `stop-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    };
    setTrips((prev) =>
      prev.map((t) => (t.id === tripId ? { ...t, stops: [...t.stops, newStop] } : t)),
    );
    return newStop;
  }, []);

  const updateStop = useCallback(
    (tripId: string, stopId: string, patch: Partial<TripStop>) => {
      setTrips((prev) =>
        prev.map((t) =>
          t.id === tripId
            ? {
                ...t,
                stops: t.stops.map((s) => (s.id === stopId ? { ...s, ...patch } : s)),
              }
            : t,
        ),
      );
    },
    [],
  );

  const removeStop = useCallback((tripId: string, stopId: string) => {
    setTrips((prev) =>
      prev.map((t) =>
        t.id === tripId ? { ...t, stops: t.stops.filter((s) => s.id !== stopId) } : t,
      ),
    );
  }, []);

  const reorderStops = useCallback((tripId: string, fromIdx: number, toIdx: number) => {
    setTrips((prev) =>
      prev.map((t) => {
        if (t.id !== tripId) return t;
        if (
          fromIdx < 0 ||
          toIdx < 0 ||
          fromIdx >= t.stops.length ||
          toIdx >= t.stops.length ||
          fromIdx === toIdx
        ) {
          return t;
        }
        const next = [...t.stops];
        const [moved] = next.splice(fromIdx, 1);
        next.splice(toIdx, 0, moved);
        return { ...t, stops: next };
      }),
    );
  }, []);

  const importTripsJson = useCallback((jsonText: string): { ok: boolean; count: number } => {
    try {
      const parsed = JSON.parse(jsonText);
      const list: Trip[] = Array.isArray(parsed) ? parsed : parsed?.trips;
      if (!Array.isArray(list) || list.length === 0) return { ok: false, count: 0 };
      const valid = list.filter(
        (t) => t && typeof t.name === 'string' && Array.isArray(t.stops),
      );
      if (valid.length === 0) return { ok: false, count: 0 };
      const now = Date.now();
      const normalized = valid.map((t, idx) => ({
        ...t,
        id: `imp-${now}-${idx}`,
        createdAt: t.createdAt || now,
        stops: t.stops.map((s, sIdx) => ({
          ...s,
          id: s.id || `imp-stop-${now}-${idx}-${sIdx}`,
          mode: s.mode || 'flight',
        })),
      }));
      setTrips((prev) => [...normalized, ...prev]);
      setActiveTripId(normalized[0].id);
      return { ok: true, count: normalized.length };
    } catch {
      return { ok: false, count: 0 };
    }
  }, []);

  const resetDemoTrips = useCallback(() => {
    setTrips(DEMO_TRIPS);
    setActiveTripId(DEMO_TRIPS[0].id);
  }, []);

  return {
    trips,
    activeTrip,
    activeTripId,
    setActiveTripId,
    themeId,
    setThemeId,
    unit,
    setUnit,
    viewMode,
    setViewMode,
    aspectRatio,
    setAspectRatio,
    loadedFromHash: initial.loadedFromHash,
    createTrip,
    renameTrip,
    duplicateTrip,
    deleteTrip,
    addStop,
    updateStop,
    removeStop,
    reorderStops,
    importTripsJson,
    resetDemoTrips,
  };
}
