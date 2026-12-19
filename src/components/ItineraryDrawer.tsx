import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  Car,
  Copy,
  Download,
  Globe2,
  GripVertical,
  MapPin,
  Pencil,
  Plane,
  Plus,
  Search,
  Ship,
  Trash2,
  TrainFront,
  Upload,
  X,
} from 'lucide-react';
import {
  City,
  Continent,
  DistanceUnit,
  TransportMode,
  Trip,
  TripStats,
  TripStop,
} from '../types';
import { ThemeConfig } from '../engine/themes';
import { searchCities } from '../data/cities';
import { formatDuration, haversineDistanceKm, kmToMiles } from '../engine/geodesic';

interface ItineraryDrawerProps {
  open: boolean;
  onClose: () => void;
  trips: Trip[];
  activeTrip: Trip | null;
  stats: TripStats;
  theme: ThemeConfig;
  unit: DistanceUnit;
  onToggleUnit: () => void;
  onSelectTrip: (id: string) => void;
  onCreateTrip: (name: string) => void;
  onRenameTrip: (id: string, name: string) => void;
  onDuplicateTrip: (id: string) => void;
  onDeleteTrip: (id: string) => void;
  onAddStop: (tripId: string, stop: Omit<TripStop, 'id'>) => void;
  onUpdateStop: (tripId: string, stopId: string, patch: Partial<TripStop>) => void;
  onRemoveStop: (tripId: string, stopId: string) => void;
  onReorderStops: (tripId: string, fromIdx: number, toIdx: number) => void;
  onFocusStop: (stop: TripStop) => void;
  onImportJson: (raw: string) => { ok: boolean; count: number };
}

const MODES: { id: TransportMode; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'flight', label: 'Flight', icon: Plane },
  { id: 'train', label: 'Rail', icon: TrainFront },
  { id: 'road', label: 'Road', icon: Car },
  { id: 'sea', label: 'Sea', icon: Ship },
];

export const ItineraryDrawer: React.FC<ItineraryDrawerProps> = ({
  open,
  onClose,
  trips,
  activeTrip,
  stats,
  theme,
  unit,
  onToggleUnit,
  onSelectTrip,
  onCreateTrip,
  onRenameTrip,
  onDuplicateTrip,
  onDeleteTrip,
  onAddStop,
  onUpdateStop,
  onRemoveStop,
  onReorderStops,
  onFocusStop,
  onImportJson,
}) => {
  const [query, setQuery] = useState('');
  const [selectedMode, setSelectedMode] = useState<TransportMode>('flight');
  const [showCustomCoords, setShowCustomCoords] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customLat, setCustomLat] = useState('');
  const [customLng, setCustomLng] = useState('');
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [importToast, setImportToast] = useState<string | null>(null);
  const [onlineSearching, setOnlineSearching] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const cityMatches = useMemo(() => searchCities(query, 8), [query]);

  const handleAddCity = (city: City) => {
    if (!activeTrip) return;
    const today = new Date().toISOString().slice(0, 10);
    const prevDate = activeTrip.stops[activeTrip.stops.length - 1]?.date || today;
    onAddStop(activeTrip.id, {
      cityId: city.id,
      name: city.name,
      country: city.country,
      iso2: city.iso2,
      continent: city.continent,
      iata: city.iata,
      lat: city.lat,
      lng: city.lng,
      date: prevDate,
      mode: selectedMode,
      caption: '',
    });
    setQuery('');
  };

  const handleAddCustomStop = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrip) return;
    const lat = Number(customLat);
    const lng = Number(customLng);
    if (!customName.trim() || Number.isNaN(lat) || Number.isNaN(lng)) return;
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return;

    onAddStop(activeTrip.id, {
      name: customName.trim(),
      country: 'Custom',
      iso2: '',
      continent: 'Europe',
      lat,
      lng,
      date: new Date().toISOString().slice(0, 10),
      mode: selectedMode,
      caption: '',
    });
    setCustomName('');
    setCustomLat('');
    setCustomLng('');
    setShowCustomCoords(false);
  };

  const handleOnlineLookup = async () => {
    if (!activeTrip || !query.trim()) return;
    setOnlineSearching(true);
    try {
      const resp = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=1&q=${encodeURIComponent(
          query.trim(),
        )}`,
      );
      if (!resp.ok) throw new Error('Lookup unavailable');
      const data = (await resp.json()) as {
        display_name?: string;
        lat?: string;
        lon?: string;
        address?: { country?: string; country_code?: string };
      }[];
      if (data && data.length > 0) {
        const hit = data[0];
        const lat = Number(hit.lat);
        const lng = Number(hit.lon);
        const iso2 = (hit.address?.country_code || '').toUpperCase();
        const country = hit.address?.country || 'Unknown';
        const continent: Continent =
          lng < -30 ? (lat > 12 ? 'North America' : 'South America') : lat < -10 && lng > 110 ? 'Oceania' : lng > 45 ? 'Asia' : lat > 35 ? 'Europe' : 'Africa';
        onAddStop(activeTrip.id, {
          name: query.trim(),
          country,
          iso2,
          continent,
          lat,
          lng,
          date: new Date().toISOString().slice(0, 10),
          mode: selectedMode,
          caption: '',
        });
        setQuery('');
      } else {
        setImportToast('No matching place found online');
        setTimeout(() => setImportToast(null), 2600);
      }
    } catch {
      setImportToast('Offline mode: use local city search or custom coordinates');
      setTimeout(() => setImportToast(null), 2800);
    } finally {
      setOnlineSearching(false);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify({ version: 1, trips }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `orbita-trips-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = onImportJson(String(reader.result || ''));
      setImportToast(res.ok ? `Imported ${res.count} trip(s)` : 'Invalid Orbita JSON file');
      setTimeout(() => setImportToast(null), 3000);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const totalDistStr =
    unit === 'km'
      ? `${Math.round(stats.totalKm).toLocaleString()} km`
      : `${Math.round(stats.totalMiles).toLocaleString()} mi`;

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 40, opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-x-2 bottom-2 max-h-[72dvh] md:inset-x-auto md:top-16 md:left-4 md:bottom-24 md:max-h-none md:w-[390px] z-40 md:z-30 flex flex-col rounded-t-3xl rounded-b-2xl md:rounded-2xl border glass-hud shadow-2xl overflow-hidden"
          style={{
            backgroundColor: theme.hudBg,
            borderColor: theme.hudBorder,
            color: theme.hudText,
            marginBottom: 'var(--safe-bottom)',
          }}
        >
          {/* Mobile Bottom-Sheet Grab Handle */}
          <div className="md:hidden flex justify-center pt-2 pb-0.5 shrink-0">
            <div className="w-10 h-1 rounded-full bg-white/25" />
          </div>
          {/* Drawer Header & Trip Selector */}
          <div className="px-4 pt-3.5 pb-3 border-b border-white/10">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <Globe2 className="w-4 h-4 shrink-0" style={{ color: theme.accentHex }} />
                {editingTitle && activeTrip ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      onRenameTrip(activeTrip.id, titleDraft);
                      setEditingTitle(false);
                    }}
                    className="flex items-center gap-1 flex-1"
                  >
                    <input
                      autoFocus
                      value={titleDraft}
                      onChange={(e) => setTitleDraft(e.target.value)}
                      onBlur={() => {
                        onRenameTrip(activeTrip.id, titleDraft);
                        setEditingTitle(false);
                      }}
                      className="w-full bg-white/10 rounded px-2 py-0.5 text-sm outline-none border border-white/20"
                    />
                  </form>
                ) : (
                  <h2
                    className={`text-sm font-semibold truncate ${
                      theme.useSerifHud ? 'font-editorial text-base' : ''
                    }`}
                  >
                    {activeTrip?.name || 'Trip Builder'}
                  </h2>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {activeTrip && !editingTitle && (
                  <button
                    type="button"
                    onClick={() => {
                      setTitleDraft(activeTrip.name);
                      setEditingTitle(true);
                    }}
                    title="Rename Trip"
                    className="p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5 opacity-75" />
                  </button>
                )}
                {activeTrip && (
                  <button
                    type="button"
                    onClick={() => onDuplicateTrip(activeTrip.id)}
                    title="Duplicate Trip"
                    className="p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5 opacity-75" />
                  </button>
                )}
                {activeTrip && trips.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteTrip(activeTrip.id)}
                    title="Delete Trip"
                    className="p-1.5 rounded-lg hover:bg-red-500/20 hover:text-red-300 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5 opacity-75" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  title="Close Builder"
                  className="p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Trip Switcher Pills + New Trip */}
            <div className="flex items-center gap-1.5 overflow-x-auto orbita-scroll pb-1">
              {trips.map((t) => {
                const isActive = t.id === activeTrip?.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSelectTrip(t.id)}
                    className="px-2.5 py-1 rounded-full text-[11px] whitespace-nowrap border transition-colors cursor-pointer"
                    style={{
                      backgroundColor: isActive ? theme.accentSoft : 'rgba(255,255,255,0.04)',
                      borderColor: isActive ? theme.accentHex : 'rgba(255,255,255,0.1)',
                      color: isActive ? theme.accentHex : theme.hudMuted,
                    }}
                  >
                    {t.name}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => onCreateTrip(`My Journey ${trips.length + 1}`)}
                className="px-2.5 py-1 rounded-full text-[11px] whitespace-nowrap border border-dashed border-white/25 hover:border-white/50 flex items-center gap-1 cursor-pointer opacity-80 hover:opacity-100"
              >
                <Plus className="w-3 h-3" />
                New
              </button>
            </div>
          </div>

          {/* Live Stats Telemetry Strip */}
          <div className="grid grid-cols-4 gap-1 px-3 py-2.5 bg-black/20 border-b border-white/10 text-center">
            <button
              type="button"
              onClick={onToggleUnit}
              title="Click to switch km / miles"
              className="cursor-pointer hover:opacity-85 transition-opacity"
            >
              <div className="font-telemetry text-xs font-semibold" style={{ color: theme.accentHex }}>
                {totalDistStr}
              </div>
              <div className="font-telemetry text-[9px] uppercase opacity-55">Distance ⇄</div>
            </button>
            <div>
              <div className="font-telemetry text-xs font-semibold">
                {formatDuration(stats.estimatedHours)}
              </div>
              <div className="font-telemetry text-[9px] uppercase opacity-55">Est. Time</div>
            </div>
            <div>
              <div className="font-telemetry text-xs font-semibold">
                {stats.countriesCount} / {stats.continentsCount}
              </div>
              <div className="font-telemetry text-[9px] uppercase opacity-55">Ctry / Cont</div>
            </div>
            <div>
              <div className="font-telemetry text-xs font-semibold">
                {stats.earthCircumferencePct.toFixed(0)}%
              </div>
              <div className="font-telemetry text-[9px] uppercase opacity-55">Earth Orbit</div>
            </div>
          </div>

          {/* Instant Offline City Search & Add Stop */}
          <div className="p-3 border-b border-white/10 space-y-2">
            {/* Transport mode selector for next stop */}
            <div className="flex items-center justify-between gap-1">
              <span className="font-telemetry text-[10px] uppercase tracking-wider opacity-60">
                Add Stop Via
              </span>
              <div className="flex items-center gap-1">
                {MODES.map((m) => {
                  const Icon = m.icon;
                  const active = selectedMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedMode(m.id)}
                      className="px-2 py-1 rounded-lg text-[10.5px] flex items-center gap-1 border transition-colors cursor-pointer"
                      style={{
                        backgroundColor: active ? theme.accentSoft : 'transparent',
                        borderColor: active ? theme.accentHex : 'rgba(255,255,255,0.1)',
                        color: active ? theme.accentHex : theme.hudMuted,
                      }}
                    >
                      <Icon className="w-3 h-3" />
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 opacity-55" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search 265+ cities or IATA (Tokyo, JFK, Paris...)"
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-white/7 border border-white/12 text-xs outline-none focus:border-white/35 placeholder:opacity-45"
              />
            </div>

            {/* Instant Search Suggestions */}
            {query.trim().length > 0 && (
              <div className="max-h-44 overflow-y-auto orbita-scroll rounded-xl bg-black/50 border border-white/12 divide-y divide-white/5">
                {cityMatches.map((city) => (
                  <button
                    key={city.id}
                    type="button"
                    onClick={() => handleAddCity(city)}
                    className="w-full px-3 py-2 text-left hover:bg-white/10 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium truncate">{city.name}</div>
                      <div className="text-[10.5px] opacity-55 truncate">{city.country}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {city.iata && (
                        <span
                          className="font-telemetry text-[10px] px-1.5 py-0.5 rounded bg-white/8"
                          style={{ color: theme.accentHex }}
                        >
                          {city.iata}
                        </span>
                      )}
                      <Plus className="w-3.5 h-3.5 opacity-75" />
                    </div>
                  </button>
                ))}

                {cityMatches.length === 0 && (
                  <div className="p-2.5 text-center space-y-1.5">
                    <div className="text-[11px] opacity-65">No offline match for “{query}”</div>
                    <button
                      type="button"
                      disabled={onlineSearching}
                      onClick={handleOnlineLookup}
                      className="px-2.5 py-1 rounded-lg text-[11px] border border-white/20 hover:bg-white/10 cursor-pointer"
                    >
                      {onlineSearching ? 'Searching OpenStreetMap…' : 'Lookup via OpenStreetMap'}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Toggle Custom Lat/Lng */}
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setShowCustomCoords((v) => !v)}
                className="text-[10.5px] opacity-65 hover:opacity-100 flex items-center gap-1 cursor-pointer"
              >
                <MapPin className="w-3 h-3" />
                {showCustomCoords ? 'Hide custom coordinates' : 'Add custom lat / lng'}
              </button>
            </div>

            {showCustomCoords && (
              <form onSubmit={handleAddCustomStop} className="grid grid-cols-3 gap-1.5 pt-1">
                <input
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Place name"
                  className="col-span-3 px-2.5 py-1.5 rounded-lg bg-white/7 border border-white/12 text-xs outline-none"
                />
                <input
                  value={customLat}
                  onChange={(e) => setCustomLat(e.target.value)}
                  placeholder="Lat (-90..90)"
                  className="px-2 py-1.5 rounded-lg bg-white/7 border border-white/12 text-xs font-telemetry outline-none"
                />
                <input
                  value={customLng}
                  onChange={(e) => setCustomLng(e.target.value)}
                  placeholder="Lng (-180..180)"
                  className="px-2 py-1.5 rounded-lg bg-white/7 border border-white/12 text-xs font-telemetry outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg text-xs font-medium cursor-pointer"
                  style={{ backgroundColor: theme.accentHex, color: '#06080f' }}
                >
                  Add
                </button>
              </form>
            )}
          </div>

          {/* Stops Itinerary List (Drag-and-drop + Up/Down) */}
          <div className="flex-1 overflow-y-auto orbita-scroll p-3 space-y-2">
            {(!activeTrip || activeTrip.stops.length === 0) && (
              <div className="text-center py-10 px-4 opacity-65 text-xs leading-relaxed">
                Search and add at least 2 cities above to illuminate geodesic routes on the 3D
                globe.
              </div>
            )}

            {activeTrip?.stops.map((stop, idx) => {
              const prevStop = idx > 0 ? activeTrip.stops[idx - 1] : null;
              const legKm = prevStop
                ? haversineDistanceKm(prevStop.lat, prevStop.lng, stop.lat, stop.lng)
                : 0;
              const legStr =
                unit === 'km'
                  ? `${Math.round(legKm).toLocaleString()} km`
                  : `${Math.round(kmToMiles(legKm)).toLocaleString()} mi`;

              return (
                <div
                  key={stop.id}
                  draggable
                  onDragStart={() => setDragIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIdx !== null && dragIdx !== idx) {
                      onReorderStops(activeTrip.id, dragIdx, idx);
                    }
                    setDragIdx(null);
                  }}
                  className="rounded-xl bg-white/5 border border-white/10 p-2.5 hover:border-white/25 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <GripVertical className="w-3.5 h-3.5 opacity-35 cursor-grab shrink-0" />
                      <button
                        type="button"
                        onClick={() => onFocusStop(stop)}
                        className="text-left min-w-0 cursor-pointer group"
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className="font-telemetry text-[10px] w-4 h-4 rounded-full flex items-center justify-center shrink-0"
                            style={{
                              backgroundColor: theme.accentSoft,
                              color: theme.accentHex,
                            }}
                          >
                            {idx + 1}
                          </span>
                          <span className="text-xs font-semibold truncate group-hover:underline">
                            {stop.name}
                          </span>
                          {stop.iata && (
                            <span className="font-telemetry text-[10px] opacity-55">
                              {stop.iata}
                            </span>
                          )}
                        </div>
                        <div className="text-[10.5px] opacity-55 ml-5.5 truncate">
                          {stop.country}
                          {prevStop ? ` · ${legStr} from ${prevStop.name}` : ' · Origin'}
                        </div>
                      </button>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => onReorderStops(activeTrip.id, idx, idx - 1)}
                        className="p-1 rounded hover:bg-white/10 disabled:opacity-25 cursor-pointer"
                        title="Move Up"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === activeTrip.stops.length - 1}
                        onClick={() => onReorderStops(activeTrip.id, idx, idx + 1)}
                        className="p-1 rounded hover:bg-white/10 disabled:opacity-25 cursor-pointer"
                        title="Move Down"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveStop(activeTrip.id, stop.id)}
                        className="p-1 rounded hover:bg-red-500/20 hover:text-red-300 cursor-pointer"
                        title="Remove Stop"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Date + Transport Mode + Memory Caption */}
                  <div className="mt-2 ml-5.5 grid grid-cols-2 gap-1.5">
                    <input
                      type="date"
                      value={stop.date}
                      onChange={(e) =>
                        onUpdateStop(activeTrip.id, stop.id, { date: e.target.value })
                      }
                      className="px-2 py-1 rounded-lg bg-black/30 border border-white/10 text-[10.5px] font-telemetry outline-none"
                    />
                    <select
                      value={stop.mode}
                      onChange={(e) =>
                        onUpdateStop(activeTrip.id, stop.id, {
                          mode: e.target.value as TransportMode,
                        })
                      }
                      className="px-2 py-1 rounded-lg bg-black/30 border border-white/10 text-[10.5px] outline-none"
                    >
                      <option value="flight">Flight</option>
                      <option value="train">Train / Rail</option>
                      <option value="road">Road Trip</option>
                      <option value="sea">Sea / Ferry</option>
                    </select>
                    <input
                      type="text"
                      value={stop.caption || ''}
                      onChange={(e) =>
                        onUpdateStop(activeTrip.id, stop.id, { caption: e.target.value })
                      }
                      placeholder="Short memory caption..."
                      className="col-span-2 px-2 py-1 rounded-lg bg-black/25 border border-white/8 text-[11px] outline-none focus:border-white/25 placeholder:opacity-35"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Footer: JSON Backup Export / Import */}
          <div className="px-3.5 py-2.5 border-t border-white/10 flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="flex items-center gap-1 opacity-70 hover:opacity-100 cursor-pointer"
              >
                <Download className="w-3 h-3" />
                Backup JSON
              </button>
              <span className="opacity-25">·</span>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1 opacity-70 hover:opacity-100 cursor-pointer"
              >
                <Upload className="w-3 h-3" />
                Import
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>

            {importToast && (
              <span className="font-telemetry text-[10px]" style={{ color: theme.accentHex }}>
                {importToast}
              </span>
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
