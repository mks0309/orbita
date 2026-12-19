import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.orbita.globestudio',
  appName: 'ORBITA',
  webDir: 'dist',
  backgroundColor: '#04060b',
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: true,
    backgroundColor: '#04060b',
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
