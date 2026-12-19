/**
 * Clean bridge to native Android capabilities injected by MainActivity.java (`window.OrbitaNative`).
 * Falls back gracefully when running in a standard desktop or mobile web browser.
 */

interface OrbitaNativeInterface {
  haptic?: (style: 'light' | 'medium' | 'confirm') => void;
  saveBase64Media?: (base64Data: string, filename: string, mimeType: string) => boolean;
  shareText?: (title: string, text: string) => void;
}

declare global {
  interface Window {
    OrbitaNative?: OrbitaNativeInterface;
  }
}

export function isAndroidNative(): boolean {
  return typeof window !== 'undefined' && Boolean(window.OrbitaNative);
}

export function triggerHaptic(style: 'light' | 'medium' | 'confirm' = 'light'): void {
  try {
    if (window.OrbitaNative?.haptic) {
      window.OrbitaNative.haptic(style);
      return;
    }
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(style === 'confirm' ? 18 : style === 'medium' ? 12 : 6);
    }
  } catch {
    // ignore haptic errors
  }
}

export function saveMediaNativeOrBrowser(
  dataUrlOrBlob: string | Blob,
  filename: string,
  mimeType: string,
): Promise<{ savedNatively: boolean }> {
  return new Promise((resolve) => {
    const finishNative = (base64Payload: string) => {
      try {
        if (window.OrbitaNative?.saveBase64Media) {
          const ok = window.OrbitaNative.saveBase64Media(base64Payload, filename, mimeType);
          if (ok) {
            resolve({ savedNatively: true });
            return;
          }
        }
      } catch {
        // fall through to browser download
      }
      // Browser download fallback
      if (typeof dataUrlOrBlob === 'string') {
        const link = document.createElement('a');
        link.href = dataUrlOrBlob;
        link.download = filename;
        link.click();
      } else {
        const url = URL.createObjectURL(dataUrlOrBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      }
      resolve({ savedNatively: false });
    };

    if (typeof dataUrlOrBlob === 'string') {
      const idx = dataUrlOrBlob.indexOf(',');
      finishNative(idx >= 0 ? dataUrlOrBlob.slice(idx + 1) : dataUrlOrBlob);
    } else if (window.OrbitaNative?.saveBase64Media) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const res = String(reader.result || '');
        const idx = res.indexOf(',');
        finishNative(idx >= 0 ? res.slice(idx + 1) : res);
      };
      reader.readAsDataURL(dataUrlOrBlob);
    } else {
      finishNative('');
    }
  });
}

export async function shareTripNativeOrBrowser(title: string, url: string): Promise<string> {
  try {
    if (window.OrbitaNative?.shareText) {
      window.OrbitaNative.shareText(title, `${title} — Explore in 3D on ORBITA:\n${url}`);
      return 'Opened Android Share Sheet';
    }
    if (typeof navigator !== 'undefined' && navigator.share) {
      await navigator.share({ title, text: `Explore ${title} in 3D on ORBITA`, url });
      return 'Shared trip link';
    }
    await navigator.clipboard.writeText(url);
    return 'Shareable 3D trip link copied!';
  } catch {
    window.location.hash = url.split('#')[1] || '';
    return 'Trip link updated in address bar';
  }
}
