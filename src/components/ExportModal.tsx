import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Camera, Film, Monitor, Smartphone, Square, X } from 'lucide-react';
import { AspectRatio, DistanceUnit, Trip } from '../types';
import { ThemeConfig } from '../engine/themes';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  trip: Trip | null;
  theme: ThemeConfig;
  aspectRatio: AspectRatio;
  onAspectRatioChange: (ratio: AspectRatio) => void;
  unit: DistanceUnit;
  onUnitChange: (u: DistanceUnit) => void;
  isRecording: boolean;
  recordingProgress: number;
  onStartVideoRecording: (opts: {
    aspectRatio: Exclude<AspectRatio, 'full'>;
    unit: DistanceUnit;
    includeWatermark: boolean;
  }) => void;
  onStopVideoRecording: () => void;
  onDownloadPoster: (opts: {
    aspectRatio: Exclude<AspectRatio, 'full'>;
    unit: DistanceUnit;
    includeWatermark: boolean;
  }) => void;
}

const FORMATS: {
  id: Exclude<AspectRatio, 'full'>;
  label: string;
  desc: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: '9:16', label: '9:16 Vertical', desc: 'Reels / TikTok / Shorts', icon: Smartphone },
  { id: '1:1', label: '1:1 Square', desc: 'Instagram Feed / Card', icon: Square },
  { id: '16:9', label: '16:9 Wide', desc: 'YouTube / Desktop Cinema', icon: Monitor },
];

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  onClose,
  trip,
  theme,
  aspectRatio,
  onAspectRatioChange,
  unit,
  onUnitChange,
  isRecording,
  recordingProgress,
  onStartVideoRecording,
  onStopVideoRecording,
  onDownloadPoster,
}) => {
  const [includeWatermark, setIncludeWatermark] = useState(true);
  const activeFormat: Exclude<AspectRatio, 'full'> =
    aspectRatio === 'full' ? '9:16' : aspectRatio;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.94, opacity: 0, y: 12 }}
            transition={{ duration: 0.25 }}
            className="w-full max-w-md rounded-2xl border glass-hud p-5 shadow-2xl space-y-4"
            style={{
              backgroundColor: theme.hudBg,
              borderColor: theme.hudBorder,
              color: theme.hudText,
            }}
          >
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <div
                  className="font-telemetry text-[10px] uppercase tracking-[0.2em]"
                  style={{ color: theme.accentHex }}
                >
                  Viral Export Studio
                </div>
                <h2
                  className={`text-lg font-semibold ${
                    theme.useSerifHud ? 'font-editorial text-2xl' : ''
                  }`}
                >
                  Export Recap &amp; Travel Poster
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Aspect Ratio Selector */}
            <div className="space-y-1.5">
              <label className="font-telemetry text-[10px] uppercase tracking-wider opacity-65">
                Output Framing
              </label>
              <div className="grid grid-cols-3 gap-2">
                {FORMATS.map((f) => {
                  const Icon = f.icon;
                  const selected = activeFormat === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => onAspectRatioChange(f.id)}
                      className="p-2.5 rounded-xl border text-left transition-all cursor-pointer"
                      style={{
                        backgroundColor: selected ? theme.accentSoft : 'rgba(255,255,255,0.03)',
                        borderColor: selected ? theme.accentHex : 'rgba(255,255,255,0.12)',
                      }}
                    >
                      <Icon
                        className="w-4 h-4 mb-1.5"
                      />
                      <div className="text-xs font-semibold">{f.label}</div>
                      <div className="text-[10px] opacity-55 leading-tight mt-0.5">{f.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Options Row: Units + Watermark */}
            <div className="flex items-center justify-between gap-3 py-2 border-y border-white/10">
              <div className="flex items-center gap-1.5">
                <span className="text-xs opacity-70">Units:</span>
                {(['km', 'mi'] as DistanceUnit[]).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => onUnitChange(u)}
                    className="px-2.5 py-0.5 rounded-full font-telemetry text-[11px] uppercase border cursor-pointer"
                    style={{
                      backgroundColor: unit === u ? theme.accentSoft : 'transparent',
                      borderColor: unit === u ? theme.accentHex : 'rgba(255,255,255,0.15)',
                      color: unit === u ? theme.accentHex : theme.hudMuted,
                    }}
                  >
                    {u}
                  </button>
                ))}
              </div>

              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeWatermark}
                  onChange={(e) => setIncludeWatermark(e.target.checked)}
                  className="accent-amber-400"
                />
                <span className="opacity-80">Orbita Badge</span>
              </label>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2.5">
              {isRecording ? (
                <div className="p-3 rounded-xl bg-red-500/15 border border-red-400/35 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 font-medium text-red-200">
                      <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
                      Recording Recap Video…
                    </span>
                    <span className="font-telemetry text-red-200">{recordingProgress}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-black/40 overflow-hidden">
                    <div
                      className="h-full bg-red-400 transition-all duration-150"
                      style={{ width: `${recordingProgress}%` }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={onStopVideoRecording}
                    className="w-full py-1.5 rounded-lg bg-red-500/30 hover:bg-red-500/45 text-xs font-medium cursor-pointer"
                  >
                    Stop &amp; Download Now
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={!trip || trip.stops.length < 2}
                  onClick={() => {
                    onStartVideoRecording({
                      aspectRatio: activeFormat,
                      unit,
                      includeWatermark,
                    });
                    onClose();
                  }}
                  className="w-full py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-transform active:scale-[0.99] disabled:opacity-40 cursor-pointer"
                  style={{
                    backgroundColor: theme.accentHex,
                    color: '#06080f',
                  }}
                >
                  <Film className="w-4 h-4" />
                  Record Animated Recap Video ({activeFormat})
                </button>
              )}

              <button
                type="button"
                disabled={!trip}
                onClick={() => {
                  onDownloadPoster({
                    aspectRatio: activeFormat,
                    unit,
                    includeWatermark,
                  });
                }}
                className="w-full py-2.5 rounded-xl font-medium text-xs flex items-center justify-center gap-2 border border-white/18 hover:bg-white/10 transition-colors disabled:opacity-40 cursor-pointer"
              >
                <Camera className="w-4 h-4" style={{ color: theme.accentHex }} />
                Download High-Res Travel Poster (PNG)
              </button>
            </div>

            <p className="text-[11px] opacity-55 leading-relaxed">
              Video recording plays your journey end-to-end with live typography overlays and
              automatically downloads upon the Grand Finale pullback.
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
