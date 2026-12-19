import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  AspectRatio,
  PlaybackSnapshot,
  ProjectedLabel,
  ThemeId,
  Trip,
  TripStop,
  ViewMode,
} from '../types';
import { GlobeEngine } from '../engine/GlobeEngine';
import { THEMES } from '../engine/themes';

export interface GlobeStageHandle {
  startPlayback: (fromStart?: boolean) => void;
  pausePlayback: () => void;
  togglePlayback: () => void;
  stopPlayback: () => void;
  setSpeed: (speed: number) => void;
  seekToStop: (idx: number) => void;
  seekToTotalProgress: (p: number) => void;
  focusOnStop: (stop: TripStop, dist?: number) => void;
  getCanvas: () => HTMLCanvasElement | null;
  getSnapshot: () => PlaybackSnapshot | null;
}

interface GlobeStageProps {
  themeId: ThemeId;
  viewMode: ViewMode;
  activeTrip: Trip | null;
  allTrips: Trip[];
  aspectRatio: AspectRatio;
  showLabels: boolean;
  onPlaybackChange: (snapshot: PlaybackSnapshot) => void;
  onArrival: (stopIndex: number) => void;
  onFinaleComplete: () => void;
}

export const GlobeStage = React.forwardRef<GlobeStageHandle, GlobeStageProps>(
  (
    {
      themeId,
      viewMode,
      activeTrip,
      allTrips,
      aspectRatio,
      showLabels,
      onPlaybackChange,
      onArrival,
      onFinaleComplete,
    },
    ref,
  ) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const engineRef = useRef<GlobeEngine | null>(null);
    const [labels, setLabels] = useState<ProjectedLabel[]>([]);
    const theme = THEMES[themeId];

    // Keep latest callbacks in refs so engine instance stays persistent across re-renders
    const callbacksRef = useRef({ onPlaybackChange, onArrival, onFinaleComplete });
    callbacksRef.current = { onPlaybackChange, onArrival, onFinaleComplete };

    useEffect(() => {
      if (!containerRef.current) return;
      const engine = new GlobeEngine(containerRef.current, {
        onPlaybackChange: (snap) => callbacksRef.current.onPlaybackChange(snap),
        onLabelsUpdate: (nextLabels) => setLabels(nextLabels),
        onArrival: (idx) => callbacksRef.current.onArrival(idx),
        onFinaleComplete: () => callbacksRef.current.onFinaleComplete(),
      });
      engineRef.current = engine;

      return () => {
        engine.dispose();
        engineRef.current = null;
      };
    }, []);

    useEffect(() => {
      engineRef.current?.setTheme(themeId);
    }, [themeId]);

    useEffect(() => {
      engineRef.current?.setData(viewMode, activeTrip, allTrips);
    }, [viewMode, activeTrip, allTrips]);

    useImperativeHandle(ref, () => ({
      startPlayback: (fromStart = false) => engineRef.current?.startPlayback(fromStart),
      pausePlayback: () => engineRef.current?.pausePlayback(),
      togglePlayback: () => engineRef.current?.togglePlayback(),
      stopPlayback: () => engineRef.current?.stopPlayback(),
      setSpeed: (s: number) => engineRef.current?.setSpeed(s),
      seekToStop: (idx: number) => engineRef.current?.seekToStop(idx),
      seekToTotalProgress: (p: number) => engineRef.current?.seekToTotalProgress(p),
      focusOnStop: (stop: TripStop, dist = 2.45) => engineRef.current?.focusOnStop(stop, dist),
      getCanvas: () => engineRef.current?.getCanvas() ?? null,
      getSnapshot: () => engineRef.current?.getPlaybackSnapshot() ?? null,
    }));

    return (
      <div className="fixed inset-0 w-screen h-screen overflow-hidden">
        {/* Full-bleed WebGL Canvas Container */}
        <div ref={containerRef} className="w-full h-full" />

        {/* Subtle 3D-to-2D Projected City Tags (hemisphere-occluded & collision-culled) */}
        {showLabels && (
          <div className="pointer-events-none fixed inset-0 overflow-hidden z-10">
            {labels.map((label) => (
              <div
                key={label.id}
                style={{
                  transform: `translate3d(${label.x}px, ${label.y - 14}px, 0) translate(-50%, -100%)`,
                  opacity: label.opacity * (label.isVisited ? 1 : 0.45),
                  borderColor: label.isActive ? theme.accentHex : theme.hudBorder,
                  backgroundColor: label.isActive
                    ? 'rgba(10, 14, 22, 0.88)'
                    : 'rgba(8, 11, 18, 0.62)',
                  color: theme.hudText,
                }}
                className={`absolute left-0 top-0 px-2 py-0.5 rounded-full border text-[11px] leading-tight whitespace-nowrap flex items-center gap-1.5 transition-opacity duration-150 ${
                  theme.useSerifHud ? 'font-editorial tracking-wide' : 'font-medium tracking-tight'
                }`}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{
                    backgroundColor: label.isActive ? theme.accentHex : theme.beaconRing,
                    boxShadow: label.isActive ? `0 0 8px ${theme.accentHex}` : 'none',
                  }}
                />
                <span>{label.name}</span>
                {label.iata && (
                  <span
                    className="font-telemetry text-[9.5px] opacity-65"
                    style={{ color: theme.accentHex }}
                  >
                    {label.iata}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Live Aspect-Ratio Framing Guide Overlay (9:16 Reels, 1:1 Square, 16:9 Widescreen) */}
        {aspectRatio !== 'full' && (
          <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
            <div
              className="relative transition-all duration-300"
              style={{
                aspectRatio:
                  aspectRatio === '9:16'
                    ? '9 / 16'
                    : aspectRatio === '1:1'
                      ? '1 / 1'
                      : '16 / 9',
                height: aspectRatio === '16:9' ? 'auto' : 'min(84vh, 840px)',
                width: aspectRatio === '16:9' ? 'min(88vw, 1280px)' : 'auto',
                maxWidth: '92vw',
                maxHeight: '86vh',
                boxShadow: '0 0 0 9999px rgba(3, 5, 10, 0.56)',
                border: `1px solid ${theme.hudBorder}`,
                borderRadius: '18px',
              }}
            >
              {/* Corner crop brackets */}
              <div
                className="absolute -top-px -left-px w-5 h-5 border-t-2 border-l-2 rounded-tl-[18px]"
                style={{ borderColor: theme.accentHex }}
              />
              <div
                className="absolute -top-px -right-px w-5 h-5 border-t-2 border-r-2 rounded-tr-[18px]"
                style={{ borderColor: theme.accentHex }}
              />
              <div
                className="absolute -bottom-px -left-px w-5 h-5 border-b-2 border-l-2 rounded-bl-[18px]"
                style={{ borderColor: theme.accentHex }}
              />
              <div
                className="absolute -bottom-px -right-px w-5 h-5 border-b-2 border-r-2 rounded-br-[18px]"
                style={{ borderColor: theme.accentHex }}
              />
              <div
                className="absolute -top-7 right-0 px-2.5 py-0.5 rounded-full font-telemetry text-[10px] tracking-wider uppercase"
                style={{
                  backgroundColor: 'rgba(6, 9, 16, 0.84)',
                  color: theme.accentHex,
                  border: `1px solid ${theme.hudBorder}`,
                }}
              >
                {aspectRatio} FRAME
              </div>
            </div>
          </div>
        )}
      </div>
    );
  },
);

GlobeStage.displayName = 'GlobeStage';
