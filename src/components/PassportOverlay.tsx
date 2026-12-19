import React from 'react';
import { motion } from 'framer-motion';
import { Award, Compass, Globe, Route } from 'lucide-react';
import { DistanceUnit, PassportStats } from '../types';
import { ThemeConfig } from '../engine/themes';
import { kmToMiles } from '../engine/geodesic';

interface PassportOverlayProps {
  stats: PassportStats;
  theme: ThemeConfig;
  unit: DistanceUnit;
  onToggleUnit: () => void;
}

function ContinentRing({
  label,
  countries,
  total,
  pct,
  accent,
}: {
  label: string;
  countries: number;
  total: number;
  pct: number;
  accent: string;
}) {
  const radius = 18;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, pct) / 100) * circumference;

  return (
    <div className="flex items-center gap-2.5 p-2 rounded-xl bg-white/4 border border-white/8">
      <div className="relative w-11 h-11 shrink-0">
        <svg className="w-11 h-11 -rotate-90" viewBox="0 0 44 44">
          <circle
            cx="22"
            cy="22"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth="3.5"
          />
          <circle
            cx="22"
            cy="22"
            r={radius}
            fill="none"
            stroke={accent}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-telemetry text-[10px] font-semibold">
          {countries}
        </span>
      </div>
      <div className="min-w-0">
        <div className="text-[11px] font-medium truncate">{label}</div>
        <div className="font-telemetry text-[9.5px] opacity-55">
          {countries}/{total} ({pct.toFixed(0)}%)
        </div>
      </div>
    </div>
  );
}

export const PassportOverlay: React.FC<PassportOverlayProps> = ({
  stats,
  theme,
  unit,
  onToggleUnit,
}) => {
  const distVal =
    unit === 'km'
      ? `${Math.round(stats.totalKm).toLocaleString()} km`
      : `${Math.round(stats.totalMiles).toLocaleString()} mi`;

  return (
    <motion.aside
      initial={{ y: 36, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 36, opacity: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-x-2 bottom-2 max-h-[48dvh] md:inset-x-auto md:top-16 md:left-4 md:bottom-8 md:max-h-none md:w-[365px] z-20 rounded-t-3xl rounded-b-2xl md:rounded-2xl border glass-hud shadow-2xl overflow-y-auto orbita-scroll p-4 space-y-4"
      style={{
        backgroundColor: theme.hudBg,
        borderColor: theme.hudBorder,
        color: theme.hudText,
        marginBottom: 'var(--safe-bottom)',
      }}
    >
      {/* Mobile Bottom-Sheet Grab Handle */}
      <div className="md:hidden flex justify-center -mt-1.5 mb-1">
        <div className="w-10 h-1 rounded-full bg-white/25" />
      </div>
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <div
            className="font-telemetry text-[10px] uppercase tracking-[0.2em] flex items-center gap-1.5"
            style={{ color: theme.accentHex }}
          >
            <Award className="w-3.5 h-3.5" />
            All-Time Passport
          </div>
          <h2
            className={`text-lg font-semibold mt-0.5 ${
              theme.useSerifHud ? 'font-editorial text-2xl' : ''
            }`}
          >
            Lifetime World Footprint
          </h2>
        </div>
        <span className="font-telemetry text-xs px-2.5 py-1 rounded-full bg-white/7 border border-white/10">
          {stats.totalTrips} Trips
        </span>
      </div>

      {/* Headline Telemetry Grid */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onToggleUnit}
          className="text-left p-3 rounded-xl bg-white/5 border border-white/10 hover:border-white/25 transition-colors cursor-pointer"
        >
          <div className="font-telemetry text-[10px] uppercase opacity-55">Lifetime Distance ⇄</div>
          <div
            className="font-telemetry text-lg font-semibold mt-0.5"
            style={{ color: theme.accentHex }}
          >
            {distVal}
          </div>
          <div className="font-telemetry text-[10px] opacity-60 mt-0.5">
            {stats.earthCircumferencePct.toFixed(0)}% of Earth Circumference
          </div>
        </button>

        <div className="p-3 rounded-xl bg-white/5 border border-white/10">
          <div className="font-telemetry text-[10px] uppercase opacity-55">World Explored</div>
          <div className="font-telemetry text-lg font-semibold mt-0.5">
            {stats.countriesCount}{' '}
            <span className="text-xs font-normal opacity-60">Countries</span>
          </div>
          <div className="font-telemetry text-[10px] opacity-60 mt-0.5">
            {stats.worldExploredPct.toFixed(1)}% of UN Nations
          </div>
        </div>
      </div>

      {/* Continent Breakdown Ring Charts */}
      <div>
        <div className="flex items-center gap-1.5 font-telemetry text-[10px] uppercase tracking-wider opacity-65 mb-2">
          <Globe className="w-3 h-3" style={{ color: theme.accentHex }} />
          Continents Breakdown
        </div>
        <div className="grid grid-cols-2 gap-2">
          {stats.continentBreakdown.map((c) => (
            <ContinentRing
              key={c.continent}
              label={c.continent}
              countries={c.countries}
              total={c.totalCountries}
              pct={c.pct}
              accent={theme.accentHex}
            />
          ))}
        </div>
      </div>

      {/* Top Longest Routes */}
      <div>
        <div className="flex items-center gap-1.5 font-telemetry text-[10px] uppercase tracking-wider opacity-65 mb-2">
          <Route className="w-3 h-3" style={{ color: theme.accentHex }} />
          Signature Long-Haul Legs
        </div>
        <div className="space-y-1.5">
          {stats.topRoutes.map((r, idx) => {
            const dStr =
              unit === 'km'
                ? `${Math.round(r.distanceKm).toLocaleString()} km`
                : `${Math.round(kmToMiles(r.distanceKm)).toLocaleString()} mi`;
            return (
              <div
                key={`${r.from}-${r.to}-${idx}`}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/4 border border-white/8 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-medium truncate">
                    {r.from} <span style={{ color: theme.accentHex }}>→</span> {r.to}
                  </div>
                  <div className="text-[10px] opacity-50 truncate">{r.tripName}</div>
                </div>
                <span className="font-telemetry text-[11px] shrink-0" style={{ color: theme.accentHex }}>
                  {dStr}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="pt-1 text-[10.5px] opacity-55 flex items-center gap-1.5">
        <Compass className="w-3.5 h-3.5 shrink-0" />
        All {stats.countriesCount} visited countries are illuminated on the 3D globe.
      </div>
    </motion.aside>
  );
};
