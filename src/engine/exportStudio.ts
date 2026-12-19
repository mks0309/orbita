import { AspectRatio, DistanceUnit, PlaybackSnapshot, Trip, TripStats } from '../types';
import { ThemeConfig } from './themes';
import { kmToMiles } from './geodesic';
import { saveMediaNativeOrBrowser } from './nativeBridge';

export interface ExportOptions {
  aspectRatio: Exclude<AspectRatio, 'full'>;
  unit: DistanceUnit;
  includeWatermark: boolean;
}

function getExportDimensions(aspect: Exclude<AspectRatio, 'full'>, highRes = false): {
  width: number;
  height: number;
} {
  const scale = highRes ? 2 : 1;
  switch (aspect) {
    case '9:16':
      return { width: 720 * scale, height: 1280 * scale };
    case '1:1':
      return { width: 1080 * scale, height: 1080 * scale };
    case '16:9':
      return { width: 1280 * scale, height: 720 * scale };
  }
}

function drawCoverCanvas(
  ctx: CanvasRenderingContext2D,
  source: HTMLCanvasElement,
  targetW: number,
  targetH: number,
): void {
  const srcW = source.width;
  const srcH = source.height;
  if (srcW === 0 || srcH === 0) return;

  const srcAspect = srcW / srcH;
  const dstAspect = targetW / targetH;

  let sx = 0;
  let sy = 0;
  let sw = srcW;
  let sh = srcH;

  if (srcAspect > dstAspect) {
    sw = srcH * dstAspect;
    sx = (srcW - sw) / 2;
  } else {
    sh = srcW / dstAspect;
    sy = (srcH - sh) / 2;
  }

  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, targetW, targetH);
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Draws the cinema typography HUD overlay onto the unified export canvas
 * (used identically for both live video compositing and high-res PNG Travel Posters).
 */
export function drawExportFrame(
  ctx: CanvasRenderingContext2D,
  webglCanvas: HTMLCanvasElement,
  width: number,
  height: number,
  trip: Trip,
  stats: TripStats,
  theme: ThemeConfig,
  snapshot: PlaybackSnapshot | null,
  options: ExportOptions,
  isPoster = false,
): void {
  const s = Math.min(width, height) / 720; // Responsive scale factor
  const sans = `'SF Pro Display', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif`;
  const serif = `'Iowan Old Style', 'Palatino Linotype', Georgia, serif`;
  const mono = `'SF Mono', 'JetBrains Mono', ui-monospace, monospace`;

  // 1. Background + 3D Globe snapshot
  ctx.fillStyle = theme.spaceBg;
  ctx.fillRect(0, 0, width, height);
  drawCoverCanvas(ctx, webglCanvas, width, height);

  // 2. Subtle top & bottom cinema vignettes for effortless typography legibility
  const topGrad = ctx.createLinearGradient(0, 0, 0, height * 0.26);
  topGrad.addColorStop(0, 'rgba(4, 6, 11, 0.82)');
  topGrad.addColorStop(1, 'rgba(4, 6, 11, 0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, width, height * 0.26);

  const botGrad = ctx.createLinearGradient(0, height * 0.62, 0, height);
  botGrad.addColorStop(0, 'rgba(4, 6, 11, 0)');
  botGrad.addColorStop(0.55, 'rgba(4, 6, 11, 0.72)');
  botGrad.addColorStop(1, 'rgba(4, 6, 11, 0.94)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, height * 0.62, width, height * 0.38);

  const pad = 42 * s;

  // 3. Top Header: Editorial Trip Title + Subtle Brand Stamp
  ctx.save();
  ctx.fillStyle = theme.accentHex;
  ctx.font = `600 ${Math.round(13 * s)}px ${mono}`;
  ctx.textBaseline = 'top';
  ctx.fillText(isPoster ? 'TRAVEL PASSPORT EDITION' : 'ORBITA · TRIP RECAP', pad, pad);

  ctx.fillStyle = theme.hudText;
  const titleFont = theme.useSerifHud ? serif : sans;
  ctx.font = `600 ${Math.round(34 * s)}px ${titleFont}`;
  ctx.fillText(trip.name, pad, pad + 22 * s, width - pad * 2);

  if (trip.subtitle) {
    ctx.fillStyle = theme.hudMuted;
    ctx.font = `400 ${Math.round(15 * s)}px ${sans}`;
    ctx.fillText(trip.subtitle, pad, pad + 64 * s, width - pad * 2);
  }
  ctx.restore();

  // 4. Active Leg Pill (during video playback) OR Route Strip (on poster)
  if (!isPoster && snapshot && trip.stops.length >= 2) {
    const legIdx = Math.min(snapshot.currentLegIndex, trip.stops.length - 2);
    const from = trip.stops[legIdx];
    const to = trip.stops[legIdx + 1];
    const pillText =
      snapshot.phase === 'finale'
        ? `JOURNEY COMPLETE · ${trip.stops.length} STOPS`
        : `${from.name.toUpperCase()}  →  ${to.name.toUpperCase()}`;

    ctx.save();
    ctx.font = `600 ${Math.round(15 * s)}px ${mono}`;
    const textW = ctx.measureText(pillText).width;
    const pillW = Math.min(width - pad * 2, textW + 40 * s);
    const pillH = 40 * s;
    const pillX = pad;
    const pillY = height - pad - 154 * s;

    roundRectPath(ctx, pillX, pillY, pillW, pillH, 20 * s);
    ctx.fillStyle = 'rgba(10, 14, 22, 0.78)';
    ctx.fill();
    ctx.strokeStyle = theme.hudBorder;
    ctx.lineWidth = 1.5 * s;
    ctx.stroke();

    ctx.fillStyle = theme.accentHex;
    ctx.textBaseline = 'middle';
    ctx.fillText(pillText, pillX + 20 * s, pillY + pillH / 2, pillW - 40 * s);
    ctx.restore();
  } else if (isPoster && trip.stops.length > 0) {
    // Editorial route ribbon for poster
    const routeChain = trip.stops.map((st) => st.iata || st.name.slice(0, 3).toUpperCase()).join(' · ');
    ctx.save();
    ctx.fillStyle = theme.accentHex;
    ctx.font = `500 ${Math.round(13 * s)}px ${mono}`;
    ctx.textBaseline = 'bottom';
    ctx.fillText(routeChain, pad, height - pad - 118 * s, width - pad * 2);
    ctx.restore();
  }

  // 5. Bottom Telemetry Passport Card
  const cardH = 98 * s;
  const cardY = height - pad - cardH;
  const cardW = width - pad * 2;

  ctx.save();
  roundRectPath(ctx, pad, cardY, cardW, cardH, 16 * s);
  ctx.fillStyle = 'rgba(10, 14, 22, 0.76)';
  ctx.fill();
  ctx.strokeStyle = theme.hudBorder;
  ctx.lineWidth = 1.4 * s;
  ctx.stroke();

  const distKm = !isPoster && snapshot ? snapshot.distanceCoveredKm : stats.totalKm;
  const distVal = options.unit === 'km' ? Math.round(distKm) : Math.round(kmToMiles(distKm));
  const distLabel = options.unit === 'km' ? 'KILOMETERS' : 'MILES';

  const metrics = [
    { label: distLabel, value: distVal.toLocaleString() },
    { label: 'COUNTRIES', value: String(stats.countriesCount) },
    { label: 'CONTINENTS', value: String(stats.continentsCount) },
    { label: 'EARTH ORBIT', value: `${stats.earthCircumferencePct.toFixed(1)}%` },
  ];

  const colW = cardW / metrics.length;
  metrics.forEach((m, idx) => {
    const cx = pad + colW * idx + 20 * s;
    ctx.fillStyle = theme.hudMuted;
    ctx.font = `500 ${Math.round(10.5 * s)}px ${mono}`;
    ctx.textBaseline = 'top';
    ctx.fillText(m.label, cx, cardY + 20 * s);

    ctx.fillStyle = idx === 0 ? theme.accentHex : theme.hudText;
    ctx.font = `600 ${Math.round(24 * s)}px ${mono}`;
    ctx.fillText(m.value, cx, cardY + 42 * s);
  });

  // Progress bar inside card bottom edge during video
  if (!isPoster && snapshot) {
    const barY = cardY + cardH - 4 * s;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(pad + 16 * s, barY, cardW - 32 * s, 3 * s);
    ctx.fillStyle = theme.accentHex;
    ctx.fillRect(pad + 16 * s, barY, (cardW - 32 * s) * snapshot.totalProgress, 3 * s);
  }
  ctx.restore();

  // 6. Optional subtle watermark
  if (options.includeWatermark) {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
    ctx.font = `500 ${Math.round(11 * s)}px ${mono}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText('MADE WITH ORBITA', width - pad, height - 14 * s);
    ctx.restore();
  }
}

/**
 * Generates & saves a crisp high-res Travel Passport PNG poster (to Android Gallery via MediaStore when native).
 */
export function downloadTravelPoster(
  webglCanvas: HTMLCanvasElement,
  trip: Trip,
  stats: TripStats,
  theme: ThemeConfig,
  options: ExportOptions,
): void {
  const { width, height } = getExportDimensions(options.aspectRatio, true);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  drawExportFrame(ctx, webglCanvas, width, height, trip, stats, theme, null, options, true);

  const safeName = trip.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const filename = `orbita-poster-${safeName || 'trip'}-${options.aspectRatio.replace(':', 'x')}.png`;
  const dataUrl = canvas.toDataURL('image/png', 1.0);
  void saveMediaNativeOrBrowser(dataUrl, filename, 'image/png');
}

function selectBestMimeType(): { mimeType: string; ext: string } {
  const candidates = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E', ext: 'mp4' },
    { mimeType: 'video/mp4', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
  ];
  for (const c of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: '', ext: 'webm' };
}

export interface VideoRecorderSession {
  stop: () => void;
}

/**
 * Composites 3D WebGL render + crisp vector typography onto an offscreen canvas at 30fps
 * and records cleanly via captureStream + MediaRecorder.
 */
export function startRecapVideoRecording(
  webglCanvas: HTMLCanvasElement,
  trip: Trip,
  stats: TripStats,
  theme: ThemeConfig,
  getSnapshot: () => PlaybackSnapshot,
  options: ExportOptions,
  onProgress: (pct: number) => void,
  onComplete: (filename: string) => void,
  onError: (msg: string) => void,
): VideoRecorderSession {
  if (typeof MediaRecorder === 'undefined') {
    onError('MediaRecorder is not supported in this browser.');
    return { stop: () => {} };
  }

  const { width, height } = getExportDimensions(options.aspectRatio, false);
  const compCanvas = document.createElement('canvas');
  compCanvas.width = width;
  compCanvas.height = height;
  const ctx = compCanvas.getContext('2d');
  if (!ctx) {
    onError('Could not initialize 2D export canvas.');
    return { stop: () => {} };
  }

  const { mimeType, ext } = selectBestMimeType();
  const stream = compCanvas.captureStream(30);
  const chunks: BlobPart[] = [];

  let recorder: MediaRecorder;
  try {
    recorder = mimeType
      ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 6_500_000 })
      : new MediaRecorder(stream);
  } catch (err) {
    onError(err instanceof Error ? err.message : 'Failed to start MediaRecorder');
    return { stop: () => {} };
  }

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };

  recorder.onstop = () => {
    const finalMime = mimeType || 'video/webm';
    const blob = new Blob(chunks, { type: finalMime });
    const safeName = trip.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const filename = `orbita-recap-${safeName || 'trip'}-${options.aspectRatio.replace(':', 'x')}.${ext}`;
    void saveMediaNativeOrBrowser(blob, filename, finalMime).then(() => {
      onComplete(filename);
    });
  };

  let stopped = false;
  let rafId = 0;

  const renderComposite = () => {
    if (stopped) return;
    const snap = getSnapshot();
    drawExportFrame(ctx, webglCanvas, width, height, trip, stats, theme, snap, options, false);
    onProgress(Math.round(snap.totalProgress * 100));
    rafId = requestAnimationFrame(renderComposite);
  };

  recorder.start(200);
  renderComposite();

  return {
    stop: () => {
      if (stopped) return;
      stopped = true;
      cancelAnimationFrame(rafId);
      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
      stream.getTracks().forEach((t) => t.stop());
    },
  };
}
