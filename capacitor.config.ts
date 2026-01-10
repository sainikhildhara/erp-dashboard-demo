import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.constelli.signals',
  appName: 'Constelli Signals',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
