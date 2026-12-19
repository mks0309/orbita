import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  Check,
  Compass,
  Eye,
  EyeOff,
  Film,
  ListPlus,
  Palette,
  Play,
  Share2,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AspectRatio, PlaybackSnapshot, TripStop } from './types';
import { THEME_LIST, THEMES } from './engine/themes';
import { computePassportStats, computeTripStats } from './engine/geodesic';
import { OrbitaAudioEngine } from './engine/audioEngine';
import {
  downloadTravelPoster,
  ExportOptions,
  startRecapVideoRecording,
  VideoRecorderSession,
} from './engine/exportStudio';
import { shareTripNativeOrBrowser, triggerHaptic } from './engine/nativeBridge';
import { encodeTripToHashUrl, useOrbitaStore } from './store/useOrbitaStore';
import { GlobeStage, GlobeStageHandle } from './components/GlobeStage';
import { ItineraryDrawer } from './components/ItineraryDrawer';
import { ArrivalCard } from './components/ArrivalCard';
import { RecapBar } from './components/RecapBar';
import { PassportOverlay } from './components/PassportOverlay';
import { ExportModal } from './components/ExportModal';

const INITIAL_PLAYBACK: PlaybackSnapshot = {
  isPlaying: false,
  phase: 'idle',
  currentLegIndex: 0,
  legProgress: 0,
  totalProgress: 0,
  distanceCoveredKm: 0,
  activeStopIndex: 0,
  speed: 1,
};

const ASPECT_OPTIONS: { id: AspectRatio; label: string }[] = [
  { id: 'full', label: 'Full' },
  { id: '9:16', label: '9:16' },
  { id: '1:1', label: '1:1' },
  { id: '16:9', label: '16:9' },
];

export default function App() {
  const store = useOrbitaStore();
  const theme = THEMES[store.themeId];

  const stageRef = useRef<GlobeStageHandle>(null);
  const audioRef = useRef<OrbitaAudioEngine | null>(null);
  const recorderRef = useRef<VideoRecorderSession | null>(null);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cinemaMode, setCinemaMode] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [playback, setPlayback] = useState<PlaybackSnapshot>(INITIAL_PLAYBACK);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingProgress, setRecordingProgress] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  useEffect(() => {
    audioRef.current = new OrbitaAudioEngine();
    return () => {
      audioRef.current?.dispose();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (store.loadedFromHash && store.activeTrip && store.activeTrip.stops.length >= 2) {
      const t = window.setTimeout(() => {
        stageRef.current?.startPlayback(true);
      }, 900);
      return () => window.clearTimeout(t);
    }
  }, [store.loadedFromHash]);

  const tripStats = useMemo(
    () => computeTripStats(store.activeTrip?.stops || []),
    [store.activeTrip],
  );
  const passportStats = useMemo(() => computePassportStats(store.trips), [store.trips]);

  const handleToggleSound = useCallback(() => {
    triggerHaptic('light');
    setSoundEnabled((prev) => {
      const next = !prev;
      audioRef.current?.setEnabled(next);
      return next;
    });
  }, []);

  const handleArrival = useCallback((stopIndex: number) => {
    triggerHaptic('light');
    audioRef.current?.playArrivalChime(stopIndex);
  }, []);

  const handleStopRecording = useCallback(() => {
    if (recorderRef.current) {
      recorderRef.current.stop();
      recorderRef.current = null;
    }
    setIsRecording(false);
  }, []);

  const handleFinaleComplete = useCallback(() => {
    triggerHaptic('confirm');
    if (recorderRef.current) {
      recorderRef.current.stop();
      recorderRef.current = null;
      setIsRecording(false);
    }
  }, []);

  const handleStartVideoRecording = useCallback(
    (opts: ExportOptions) => {
      const canvas = stageRef.current?.getCanvas();
      if (!canvas || !store.activeTrip || store.activeTrip.stops.length < 2) {
        showToast('Add at least 2 stops before recording.');
        return;
      }

      triggerHaptic('medium');
      store.setViewMode('trip');
      store.setAspectRatio(opts.aspectRatio);
      setDrawerOpen(false);
      setMobileMenuOpen(false);
      setIsRecording(true);
      setRecordingProgress(0);

      stageRef.current?.startPlayback(true);

      recorderRef.current = startRecapVideoRecording(
        canvas,
        store.activeTrip,
        tripStats,
        theme,
        () => stageRef.current?.getSnapshot() || INITIAL_PLAYBACK,
        opts,
        (pct) => setRecordingProgress(pct),
        (filename) => {
          setIsRecording(false);
          triggerHaptic('confirm');
          showToast(`Saved ${filename}`);
        },
        (errMsg) => {
          setIsRecording(false);
          showToast(errMsg);
        },
      );
    },
    [store, tripStats, theme, showToast],
  );

  const handleDownloadPoster = useCallback(
    (opts: ExportOptions) => {
      const canvas = stageRef.current?.getCanvas();
      if (!canvas || !store.activeTrip) return;
      triggerHaptic('confirm');
      downloadTravelPoster(canvas, store.activeTrip, tripStats, theme, opts);
      showToast(`Saved ${opts.aspectRatio} Travel Poster (PNG)`);
    },
    [store.activeTrip, tripStats, theme, showToast],
  );

  const handleShareLink = useCallback(async () => {
    if (!store.activeTrip || store.activeTrip.stops.length === 0) return;
    triggerHaptic('light');
    const url = encodeTripToHashUrl(store.activeTrip);
    const msg = await shareTripNativeOrBrowser(store.activeTrip.name, url);
    showToast(msg);
  }, [store.activeTrip, showToast]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (store.viewMode === 'trip') {
          setDrawerOpen(false);
          stageRef.current?.togglePlayback();
        }
      } else if (e.key === 'h' || e.key === 'H') {
        setCinemaMode((v) => !v);
      } else if (e.key === 'Escape') {
        if (exportOpen) setExportOpen(false);
        else if (mobileMenuOpen) setMobileMenuOpen(false);
        else if (cinemaMode) setCinemaMode(false);
        else if (drawerOpen) setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [store.viewMode, exportOpen, mobileMenuOpen, cinemaMode, drawerOpen]);

  const hideChrome = cinemaMode || isRecording;
  const isActivelyRecapping = playback.phase !== 'idle' && store.viewMode === 'trip';

  const handleFocusStop = useCallback((stop: TripStop) => {
    triggerHaptic('light');
    stageRef.current?.focusOnStop(stop, 2.38);
  }, []);

  return (
    <div
      className="relative w-screen h-[100dvh] overflow-hidden"
      style={{ backgroundColor: theme.spaceBg, color: theme.hudText }}
    >
      {/* 1. Full-Bleed WebGL Globe Stage */}
      <GlobeStage
        ref={stageRef}
        themeId={store.themeId}
        viewMode={store.viewMode}
        activeTrip={store.activeTrip}
        allTrips={store.trips}
        aspectRatio={store.aspectRatio}
        showLabels={!isRecording}
        onPlaybackChange={setPlayback}
        onArrival={handleArrival}
        onFinaleComplete={handleFinaleComplete}
      />

      {/* 2. Top Navigation & Studio Controls Bar (Safe-area aware, single-row across all aspect ratios) */}
      <AnimatePresence>
        {!hideChrome && (
          <motion.header
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.28 }}
            className="fixed safe-top-bar z-30 flex items-center justify-between gap-2 pointer-events-none"
          >
            {/* Left Pill: Brand Wordmark + Trip / Passport Mode Switcher */}
            <div
              className="pointer-events-auto glass-hud rounded-full border px-2.5 sm:px-3 py-1.5 flex items-center gap-2 sm:gap-2.5 shadow-xl min-w-0"
              style={{
                backgroundColor: theme.hudBg,
                borderColor: theme.hudBorder,
              }}
            >
              <div className="flex items-center gap-1.5 sm:gap-2 pl-0.5 shrink-0">
                <span
                  className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full"
                  style={{
                    backgroundColor: theme.accentHex,
                    boxShadow: `0 0 12px ${theme.accentHex}`,
                  }}
                />
                <span
                  className={`text-xs sm:text-sm font-semibold tracking-[0.2em] ${
                    theme.useSerifHud ? 'font-editorial tracking-[0.16em] text-sm sm:text-base' : ''
                  }`}
                >
                  ORBITA
                </span>
              </div>

              <div className="h-3.5 w-px bg-white/15 shrink-0" />

              {/* Single Trip vs All-Time Passport Switch */}
              <div className="flex items-center gap-0.5 bg-white/5 rounded-full p-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    store.setViewMode('trip');
                  }}
                  className="px-2 sm:px-2.5 py-1 rounded-full text-[10.5px] sm:text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer"
                  style={{
                    backgroundColor:
                      store.viewMode === 'trip' ? theme.accentSoft : 'transparent',
                    color: store.viewMode === 'trip' ? theme.accentHex : theme.hudMuted,
                  }}
                >
                  <Compass className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  <span>Trip</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    stageRef.current?.stopPlayback();
                    setDrawerOpen(false);
                    setMobileMenuOpen(false);
                    store.setViewMode('passport');
                  }}
                  className="px-2 sm:px-2.5 py-1 rounded-full text-[10.5px] sm:text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer"
                  style={{
                    backgroundColor:
                      store.viewMode === 'passport' ? theme.accentSoft : 'transparent',
                    color: store.viewMode === 'passport' ? theme.accentHex : theme.hudMuted,
                  }}
                >
                  <Award className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  <span>Passport</span>
                </button>
              </div>

              {/* Quick Trip Selector Dropdown (tablet / desktop) */}
              {store.viewMode === 'trip' && store.activeTrip && (
                <select
                  aria-label="Select Trip"
                  value={store.activeTrip.id}
                  onChange={(e) => {
                    triggerHaptic('light');
                    stageRef.current?.stopPlayback();
                    store.setActiveTripId(e.target.value);
                  }}
                  className="hidden lg:block max-w-[185px] bg-transparent text-xs font-medium outline-none cursor-pointer pr-1 truncate opacity-85 hover:opacity-100"
                >
                  {store.trips.map((t) => (
                    <option key={t.id} value={t.id} className="bg-[#0b0f19] text-white">
                      {t.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Right Pill: Desktop Full Studio Controls + Mobile Compact Studio Menu */}
            <div
              className="pointer-events-auto glass-hud rounded-full border px-2 sm:px-2.5 py-1.5 flex items-center gap-1 sm:gap-1.5 shadow-xl shrink-0"
              style={{
                backgroundColor: theme.hudBg,
                borderColor: theme.hudBorder,
              }}
            >
              {/* 4 Switchable Visual Themes (md+ inline) */}
              <div className="hidden md:flex items-center gap-1 bg-white/5 rounded-full p-0.5">
                {THEME_LIST.map((t) => {
                  const active = store.themeId === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        store.setThemeId(t.id);
                      }}
                      title={`${t.name} — ${t.tagline}`}
                      className="px-2 py-1 rounded-full text-[11px] flex items-center gap-1.5 transition-all cursor-pointer"
                      style={{
                        backgroundColor: active ? theme.accentSoft : 'transparent',
                        color: active ? theme.accentHex : theme.hudMuted,
                      }}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-white/30 shrink-0"
                        style={{ backgroundColor: t.swatch }}
                      />
                      <span className="hidden xl:inline">{t.name.split(' ')[0]}</span>
                    </button>
                  );
                })}
              </div>

              <div className="hidden md:block h-4 w-px bg-white/15" />

              {/* Aspect Ratio Framing Pills (md+ inline) */}
              <div className="hidden md:flex items-center gap-0.5 bg-white/5 rounded-full p-0.5">
                {ASPECT_OPTIONS.map((opt) => {
                  const active = store.aspectRatio === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        store.setAspectRatio(opt.id);
                      }}
                      className="px-2 py-1 rounded-full font-telemetry text-[10.5px] transition-colors cursor-pointer"
                      style={{
                        backgroundColor: active ? theme.accentSoft : 'transparent',
                        color: active ? theme.accentHex : theme.hudMuted,
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {/* Mobile Compact Studio Popover Trigger (< md) */}
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setMobileMenuOpen((v) => !v);
                }}
                title="Themes & Studio Options"
                className="md:hidden p-1.5 rounded-full hover:bg-white/10 transition-colors cursor-pointer flex items-center gap-1"
                style={{ color: mobileMenuOpen ? theme.accentHex : theme.hudText }}
              >
                <Palette className="w-4 h-4" />
              </button>

              <div className="hidden md:block h-4 w-px bg-white/15" />

              {/* Audio Soundscape Toggle (md+) */}
              <button
                type="button"
                onClick={handleToggleSound}
                title={soundEnabled ? 'Mute Ambient Audio' : 'Enable Ambient Audio'}
                className="hidden md:flex p-1.5 rounded-full hover:bg-white/10 transition-colors cursor-pointer"
                style={{ color: soundEnabled ? theme.accentHex : theme.hudMuted }}
              >
                {soundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" />
                )}
              </button>

              {/* Pure Cinema Mode Toggle (md+) */}
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setCinemaMode(true);
                }}
                title="Pure Cinema Mode (H)"
                className="hidden md:flex p-1.5 rounded-full hover:bg-white/10 transition-colors cursor-pointer opacity-75 hover:opacity-100"
              >
                <EyeOff className="w-3.5 h-3.5" />
              </button>

              {/* Share Trip Link */}
              {store.viewMode === 'trip' && (
                <button
                  type="button"
                  onClick={handleShareLink}
                  title="Share 3D Trip Link"
                  className="p-1.5 rounded-full hover:bg-white/10 transition-colors cursor-pointer opacity-80 hover:opacity-100"
                >
                  <Share2 className="w-3.5 h-3.5" />
                </button>
              )}

              {/* Export Studio Button */}
              {store.viewMode === 'trip' && (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setMobileMenuOpen(false);
                    setExportOpen(true);
                  }}
                  className="px-2.5 sm:px-3 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1.5 transition-transform active:scale-95 cursor-pointer"
                  style={{
                    backgroundColor: theme.accentHex,
                    color: '#06080f',
                  }}
                >
                  <Film className="w-3.5 h-3.5" />
                  <span className="hidden xs:inline sm:inline">Export</span>
                </button>
              )}
            </div>
          </motion.header>
        )}
      </AnimatePresence>

      {/* Mobile Compact Studio Popover (Themes, Aspect Framing, Sound, Cinema Mode) */}
      <AnimatePresence>
        {!hideChrome && mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="md:hidden fixed right-3 z-40 w-[min(88vw,290px)] rounded-2xl border glass-hud p-3.5 shadow-2xl space-y-3"
            style={{
              top: 'calc(var(--safe-top) + 60px)',
              backgroundColor: theme.posterBgBottom,
              borderColor: theme.hudBorder,
              color: theme.hudText,
            }}
          >
            {/* Theme Selector */}
            <div className="space-y-1.5">
              <div className="font-telemetry text-[10px] uppercase tracking-wider opacity-60">
                Globe Theme
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {THEME_LIST.map((t) => {
                  const active = store.themeId === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        store.setThemeId(t.id);
                      }}
                      className="px-2 py-1.5 rounded-xl border text-[11px] flex flex-col items-center gap-1 cursor-pointer"
                      style={{
                        backgroundColor: active ? theme.accentSoft : 'rgba(255,255,255,0.03)',
                        borderColor: active ? theme.accentHex : 'rgba(255,255,255,0.1)',
                        color: active ? theme.accentHex : theme.hudMuted,
                      }}
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-white/30"
                        style={{ backgroundColor: t.swatch }}
                      />
                      <span>{t.name.split(' ')[0]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Aspect Framing */}
            <div className="space-y-1.5">
              <div className="font-telemetry text-[10px] uppercase tracking-wider opacity-60">
                Export Frame Guide
              </div>
              <div className="grid grid-cols-4 gap-1">
                {ASPECT_OPTIONS.map((opt) => {
                  const active = store.aspectRatio === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        store.setAspectRatio(opt.id);
                      }}
                      className="py-1.5 rounded-lg border font-telemetry text-[10.5px] cursor-pointer"
                      style={{
                        backgroundColor: active ? theme.accentSoft : 'rgba(255,255,255,0.03)',
                        borderColor: active ? theme.accentHex : 'rgba(255,255,255,0.1)',
                        color: active ? theme.accentHex : theme.hudMuted,
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sound & Cinema Row */}
            <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-white/10">
              <button
                type="button"
                onClick={handleToggleSound}
                className="py-1.5 px-2.5 rounded-xl bg-white/5 border border-white/10 text-[11px] flex items-center justify-center gap-1.5 cursor-pointer"
                style={{ color: soundEnabled ? theme.accentHex : theme.hudText }}
              >
                {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                {soundEnabled ? 'Sound On' : 'Sound Off'}
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setMobileMenuOpen(false);
                  setCinemaMode(true);
                }}
                className="py-1.5 px-2.5 rounded-xl bg-white/5 border border-white/10 text-[11px] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <EyeOff className="w-3.5 h-3.5" />
                Cinema
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Exit Pure Cinema Mode floating micro-button */}
      {cinemaMode && !isRecording && (
        <button
          type="button"
          onClick={() => setCinemaMode(false)}
          className="fixed right-4 z-40 glass-hud rounded-full border px-3 py-1.5 text-[11px] font-telemetry flex items-center gap-1.5 opacity-65 hover:opacity-100 transition-opacity cursor-pointer"
          style={{
            top: 'calc(var(--safe-top) + 12px)',
            backgroundColor: theme.hudBg,
            borderColor: theme.hudBorder,
          }}
        >
          <Eye className="w-3.5 h-3.5" />
          EXIT CINEMA
        </button>
      )}

      {/* Live Video Recording Indicator Pill */}
      {isRecording && (
        <div
          className="fixed right-4 z-40 glass-hud rounded-full border border-red-400/45 bg-red-950/75 px-3.5 py-1.5 flex items-center gap-3 shadow-2xl"
          style={{ top: 'calc(var(--safe-top) + 12px)' }}
        >
          <span className="flex items-center gap-2 font-telemetry text-xs text-red-200">
            <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
            REC · {recordingProgress}%
          </span>
          <button
            type="button"
            onClick={handleStopRecording}
            className="px-2.5 py-0.5 rounded-full bg-red-500/35 hover:bg-red-500/55 text-[11px] font-medium text-white cursor-pointer"
          >
            Finish &amp; Save
          </button>
        </div>
      )}

      {/* 3. Cinematic Arrival & Grand Finale HUD Card (shown during Playback) */}
      {store.activeTrip && store.viewMode === 'trip' && !isRecording && (
        <ArrivalCard
          trip={store.activeTrip}
          stats={tripStats}
          snapshot={playback}
          theme={theme}
          unit={store.unit}
        />
      )}

      {/* 4. Collapsible Itinerary Builder Drawer (Bottom Sheet on Mobile, Side Drawer on Tablet/Desktop) */}
      {!hideChrome && store.viewMode === 'trip' && (
        <ItineraryDrawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          trips={store.trips}
          activeTrip={store.activeTrip}
          stats={tripStats}
          theme={theme}
          unit={store.unit}
          onToggleUnit={() => store.setUnit(store.unit === 'km' ? 'mi' : 'km')}
          onSelectTrip={(id) => {
            triggerHaptic('light');
            stageRef.current?.stopPlayback();
            store.setActiveTripId(id);
          }}
          onCreateTrip={store.createTrip}
          onRenameTrip={store.renameTrip}
          onDuplicateTrip={store.duplicateTrip}
          onDeleteTrip={store.deleteTrip}
          onAddStop={store.addStop}
          onUpdateStop={store.updateStop}
          onRemoveStop={store.removeStop}
          onReorderStops={store.reorderStops}
          onFocusStop={handleFocusStop}
          onImportJson={store.importTripsJson}
        />
      )}

      {/* 5. All-Time Passport Analytics Overlay */}
      <AnimatePresence>
        {!hideChrome && store.viewMode === 'passport' && (
          <PassportOverlay
            stats={passportStats}
            theme={theme}
            unit={store.unit}
            onToggleUnit={() => store.setUnit(store.unit === 'km' ? 'mi' : 'km')}
          />
        )}
      </AnimatePresence>

      {/* 6. Bottom Dock: Hero Floating Action Pill (Idle) OR Recap Studio Timeline Bar (Active Playback) */}
      <AnimatePresence mode="wait">
        {!hideChrome && store.viewMode === 'trip' && store.activeTrip && !isActivelyRecapping && (
          <motion.div
            key="hero-pill"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.3 }}
            className={`fixed safe-bottom-dock left-1/2 -translate-x-1/2 z-30 flex-col items-center gap-2 max-w-[94vw] ${
              drawerOpen ? 'hidden md:flex' : 'flex'
            }`}
          >
            {/* Subtle current journey telemetry caption (hidden on ultra-short landscape phones) */}
            <div
              className="landscape-hide px-3 py-1 rounded-full glass-hud border text-[10.5px] sm:text-[11px] font-telemetry flex items-center gap-2 whitespace-nowrap opacity-90"
              style={{
                backgroundColor: theme.hudBg,
                borderColor: theme.hudBorder,
              }}
            >
              <span className="truncate max-w-[160px] sm:max-w-[280px] font-medium">
                {store.activeTrip.name}
              </span>
              <span className="opacity-35">·</span>
              <span style={{ color: theme.accentHex }}>
                {store.unit === 'km'
                  ? `${Math.round(tripStats.totalKm).toLocaleString()} km`
                  : `${Math.round(tripStats.totalMiles).toLocaleString()} mi`}
              </span>
              <span className="hidden sm:inline opacity-35">·</span>
              <span className="hidden sm:inline opacity-70">
                {tripStats.countriesCount} Countries
              </span>
            </div>

            {/* Single Floating Glassmorphic Action Pill */}
            <div
              className="glass-hud rounded-full border p-1.5 flex items-center gap-1.5 shadow-2xl"
              style={{
                backgroundColor: theme.hudBg,
                borderColor: theme.hudBorder,
              }}
            >
              <button
                type="button"
                disabled={store.activeTrip.stops.length < 2}
                onClick={() => {
                  triggerHaptic('medium');
                  setDrawerOpen(false);
                  setMobileMenuOpen(false);
                  stageRef.current?.startPlayback(true);
                }}
                className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-semibold flex items-center gap-2 transition-transform active:scale-95 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: theme.accentHex,
                  color: '#06080f',
                }}
              >
                <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current" />
                Play Recap
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setMobileMenuOpen(false);
                  setDrawerOpen((v) => !v);
                }}
                className="px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-medium flex items-center gap-2 hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
              >
                {drawerOpen ? (
                  <>
                    <SlidersHorizontal className="w-3.5 h-3.5 sm:w-4 sm:h-4" style={{ color: theme.accentHex }} />
                    Hide Builder
                  </>
                ) : (
                  <>
                    <ListPlus className="w-3.5 h-3.5 sm:w-4 sm:h-4" style={{ color: theme.accentHex }} />
                    + Build My Trip
                  </>
                )}
              </button>
            </div>
          </motion.div>
        )}

        {!hideChrome && store.viewMode === 'trip' && store.activeTrip && isActivelyRecapping && (
          <motion.div
            key="recap-bar"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.25 }}
          >
            <RecapBar
              trip={store.activeTrip}
              snapshot={playback}
              theme={theme}
              unit={store.unit}
              onTogglePlay={() => {
                triggerHaptic('light');
                stageRef.current?.togglePlayback();
              }}
              onRestart={() => {
                triggerHaptic('medium');
                stageRef.current?.startPlayback(true);
              }}
              onStop={() => {
                triggerHaptic('light');
                stageRef.current?.stopPlayback();
              }}
              onStepPrev={() => {
                triggerHaptic('light');
                stageRef.current?.seekToStop(Math.max(0, playback.activeStopIndex - 1));
              }}
              onStepNext={() => {
                triggerHaptic('light');
                stageRef.current?.seekToStop(
                  Math.min(
                    (store.activeTrip?.stops.length || 1) - 1,
                    playback.activeStopIndex + 1,
                  ),
                );
              }}
              onSeek={(p) => stageRef.current?.seekToTotalProgress(p)}
              onSpeedChange={(s) => {
                triggerHaptic('light');
                stageRef.current?.setSpeed(s);
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* 7. Export Studio Modal */}
      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        trip={store.activeTrip}
        theme={theme}
        aspectRatio={store.aspectRatio}
        onAspectRatioChange={store.setAspectRatio}
        unit={store.unit}
        onUnitChange={store.setUnit}
        isRecording={isRecording}
        recordingProgress={recordingProgress}
        onStartVideoRecording={handleStartVideoRecording}
        onStopVideoRecording={handleStopRecording}
        onDownloadPoster={handleDownloadPoster}
      />

      {/* 8. Crisp Floating Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="fixed bottom-24 right-4 z-50 glass-hud rounded-full border px-4 py-2 text-xs flex items-center gap-2 shadow-xl max-w-[90vw]"
            style={{
              backgroundColor: theme.hudBg,
              borderColor: theme.accentHex,
              color: theme.hudText,
            }}
          >
            <Check className="w-3.5 h-3.5 shrink-0" style={{ color: theme.accentHex }} />
            <span className="truncate">{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
