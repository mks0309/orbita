import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Car, Compass, Plane, Ship, TrainFront } from 'lucide-react';
import { DistanceUnit, PlaybackSnapshot, TransportMode, Trip, TripStats } from '../types';
import { ThemeConfig } from '../engine/themes';
import { estimateTravelTimeHours, formatDuration, haversineDistanceKm, kmToMiles } from '../engine/geodesic';

interface ArrivalCardProps {
  trip: Trip;
  stats: TripStats;
  snapshot: PlaybackSnapshot;
  theme: ThemeConfig;
  unit: DistanceUnit;
}

function ModeBadge({ mode, accent }: { mode: TransportMode; accent: string }) {
  const Icon =
    mode === 'flight'
      ? Plane
      : mode === 'train'
        ? TrainFront
        : mode === 'road'
          ? Car
          : Ship;
  const label =
    mode === 'flight' ? 'Flight' : mode === 'train' ? 'Rail' : mode === 'road' ? 'Road' : 'Sea';

  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-telemetry uppercase tracking-wider"
      style={{
        backgroundColor: 'rgba(255,255,255,0.06)',
        color: accent,
      }}
    >
      <Icon className="w-3 h-3" />
      {label}
    </span>
  );
}

export const ArrivalCard: React.FC<ArrivalCardProps> = ({
  trip,
  stats,
  snapshot,
  theme,
  unit,
}) => {
  if (snapshot.phase === 'idle' || trip.stops.length < 2) return null;

  const isFinale = snapshot.phase === 'finale';
  const legIdx = Math.min(snapshot.currentLegIndex, trip.stops.length - 2);
  const from = trip.stops[legIdx];
  const to = trip.stops[legIdx + 1];
  const legKm = haversineDistanceKm(from.lat, from.lng, to.lat, to.lng);
  const legDistDisplay =
    unit === 'km'
      ? `${Math.round(legKm).toLocaleString()} km`
      : `${Math.round(kmToMiles(legKm)).toLocaleString()} mi`;
  const legHours = estimateTravelTimeHours(legKm, to.mode);

  const totalDistDisplay =
    unit === 'km'
      ? `${Math.round(stats.totalKm).toLocaleString()} km`
      : `${Math.round(stats.totalMiles).toLocaleString()} mi`;

  return (
    <div
      className="pointer-events-none fixed left-1/2 -translate-x-1/2 z-20 w-[min(92vw,420px)] landscape-compact-card"
      style={{ top: 'calc(var(--safe-top) + 64px)' }}
    >
      <AnimatePresence mode="wait">
        {isFinale ? (
          <motion.div
            key="finale-card"
            initial={{ opacity: 0, y: -14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="glass-hud rounded-2xl border px-5 py-4 shadow-2xl"
            style={{
              backgroundColor: theme.hudBg,
              borderColor: theme.hudBorder,
              color: theme.hudText,
            }}
          >
            <div className="flex items-center justify-between mb-2">
              <span
                className="font-telemetry text-[10px] tracking-[0.2em] uppercase flex items-center gap-1.5"
                style={{ color: theme.accentHex }}
              >
                <Compass className="w-3.5 h-3.5" />
                Journey Complete
              </span>
              <span className="font-telemetry text-[11px] opacity-65">
                {trip.stops.length} Stops
              </span>
            </div>

            <h2
              className={`text-xl font-semibold tracking-tight mb-3 ${
                theme.useSerifHud ? 'font-editorial text-2xl' : ''
              }`}
            >
              {trip.name}
            </h2>

            <div className="grid grid-cols-3 gap-3 pt-2.5 border-t border-white/10">
              <div>
                <div className="font-telemetry text-[10px] uppercase opacity-55">Distance</div>
                <div
                  className="font-telemetry text-sm font-semibold mt-0.5"
                  style={{ color: theme.accentHex }}
                >
                  {totalDistDisplay}
                </div>
              </div>
              <div>
                <div className="font-telemetry text-[10px] uppercase opacity-55">Countries</div>
                <div className="font-telemetry text-sm font-semibold mt-0.5">
                  {stats.countriesCount} · {stats.continentsCount} Cont.
                </div>
              </div>
              <div>
                <div className="font-telemetry text-[10px] uppercase opacity-55">Earth Orbit</div>
                <div className="font-telemetry text-sm font-semibold mt-0.5">
                  {stats.earthCircumferencePct.toFixed(1)}%
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key={`leg-${legIdx}-${snapshot.phase}`}
            initial={{ opacity: 0, y: -12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="glass-hud rounded-2xl border px-5 py-3.5 shadow-2xl"
            style={{
              backgroundColor: theme.hudBg,
              borderColor: snapshot.phase === 'arrived' ? theme.accentHex : theme.hudBorder,
              color: theme.hudText,
            }}
          >
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <ModeBadge mode={to.mode} accent={theme.accentHex} />
              <span className="font-telemetry text-[11px] opacity-65">
                LEG {legIdx + 1} / {trip.stops.length - 1}
                {to.date ? ` · ${to.date}` : ''}
              </span>
            </div>

            <div
              className={`flex items-center gap-2 text-lg font-semibold tracking-tight ${
                theme.useSerifHud ? 'font-editorial text-xl' : ''
              }`}
            >
              <span className="truncate">{from.name}</span>
              <span style={{ color: theme.accentHex }}>→</span>
              <span className="truncate">{to.name}</span>
            </div>

            <div className="flex items-center justify-between mt-1.5 text-xs">
              <span className="font-telemetry opacity-80" style={{ color: theme.accentHex }}>
                {legDistDisplay} · ~{formatDuration(legHours)}
              </span>
              {snapshot.phase === 'arrived' && (
                <span className="font-telemetry text-[10px] uppercase tracking-widest opacity-80">
                  Arrived · {to.country}
                </span>
              )}
            </div>

            {to.caption && (
              <p className="mt-2 pt-2 border-t border-white/10 text-xs italic opacity-75 leading-relaxed">
                “{to.caption}”
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
