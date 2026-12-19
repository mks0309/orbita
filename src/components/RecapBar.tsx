import React from 'react';
import { Pause, Play, RotateCcw, SkipBack, SkipForward, Square } from 'lucide-react';
import { DistanceUnit, PlaybackSnapshot, Trip } from '../types';
import { ThemeConfig } from '../engine/themes';
import { kmToMiles } from '../engine/geodesic';

interface RecapBarProps {
  trip: Trip;
  snapshot: PlaybackSnapshot;
  theme: ThemeConfig;
  unit: DistanceUnit;
  onTogglePlay: () => void;
  onRestart: () => void;
  onStop: () => void;
  onStepPrev: () => void;
  onStepNext: () => void;
  onSeek: (progress01: number) => void;
  onSpeedChange: (speed: number) => void;
}

const SPEEDS = [0.75, 1, 1.5, 2];

export const RecapBar: React.FC<RecapBarProps> = ({
  trip,
  snapshot,
  theme,
  unit,
  onTogglePlay,
  onRestart,
  onStop,
  onStepPrev,
  onStepNext,
  onSeek,
  onSpeedChange,
}) => {
  if (trip.stops.length < 2) return null;

  const legCount = trip.stops.length - 1;
  const distVal =
    unit === 'km'
      ? Math.round(snapshot.distanceCoveredKm)
      : Math.round(kmToMiles(snapshot.distanceCoveredKm));

  const handleBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    onSeek(p);
  };

  return (
    <div className="fixed left-1/2 -translate-x-1/2 z-30 w-[min(94vw,660px)] safe-bottom-dock">
      <div
        className="glass-hud rounded-2xl border px-3 sm:px-4 py-2.5 sm:py-3 shadow-2xl"
        style={{
          backgroundColor: theme.hudBg,
          borderColor: theme.hudBorder,
          color: theme.hudText,
        }}
      >
        {/* Top Row: Controls + Live Odometer + Speed */}
        <div className="flex items-center justify-between gap-3 mb-2.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onTogglePlay}
              title="Play / Pause (Space)"
              className="w-9 h-9 rounded-full flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
              style={{
                backgroundColor: theme.accentHex,
                color: '#070910',
              }}
            >
              {snapshot.isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={onStepPrev}
              title="Previous Stop"
              className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors cursor-pointer"
            >
              <SkipBack className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={onStepNext}
              title="Next Stop"
              className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors cursor-pointer"
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={onRestart}
              title="Replay from Start"
              className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            {snapshot.phase !== 'idle' && (
              <button
                type="button"
                onClick={onStop}
                title="Exit Recap"
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors cursor-pointer opacity-70 hover:opacity-100"
              >
                <Square className="w-3 h-3 fill-current" />
              </button>
            )}
          </div>

          {/* Live Odometer */}
          <div className="flex items-baseline gap-1.5 font-telemetry">
            <span className="text-base font-semibold" style={{ color: theme.accentHex }}>
              {distVal.toLocaleString()}
            </span>
            <span className="text-[10px] uppercase tracking-widest opacity-60">{unit}</span>
          </div>

          {/* Speed Pills */}
          <div className="flex items-center gap-1 bg-white/5 rounded-full p-0.5 border border-white/10">
            {SPEEDS.map((s) => {
              const active = snapshot.speed === s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => onSpeedChange(s)}
                  className="px-2 py-0.5 rounded-full font-telemetry text-[11px] transition-colors cursor-pointer"
                  style={{
                    backgroundColor: active ? theme.accentSoft : 'transparent',
                    color: active ? theme.accentHex : theme.hudMuted,
                  }}
                >
                  {s}x
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Timeline Scrubber with Per-Leg Stop Markers */}
        <div
          onClick={handleBarClick}
          className="relative h-5 flex items-center cursor-pointer group"
          role="slider"
          aria-label="Trip Recap Timeline"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(snapshot.totalProgress * 100)}
        >
          <div className="w-full h-1.5 rounded-full bg-white/12 overflow-hidden">
            <div
              className="h-full rounded-full transition-[width] duration-75"
              style={{
                width: `${snapshot.totalProgress * 100}%`,
                background: `linear-gradient(90deg, ${theme.arcStart}, ${theme.arcEnd})`,
              }}
            />
          </div>

          {/* Stop Marker Dots */}
          {trip.stops.map((stop, idx) => {
            const pct = (idx / legCount) * 100;
            const passed = snapshot.totalProgress * legCount >= idx - 0.01;
            return (
              <div
                key={stop.id}
                title={`${stop.name} (${stop.country})`}
                style={{
                  left: `${pct}%`,
                  backgroundColor: passed ? theme.accentHex : 'rgba(255,255,255,0.35)',
                  borderColor: '#05070c',
                }}
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full border transition-transform group-hover:scale-125"
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};
