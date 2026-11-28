import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.brilliantchess.app',
  appName: 'Brilliant Chess',
  webDir: 'dist',
  backgroundColor: '#302E2B',
  android: {
    backgroundColor: '#302E2B',
    allowMixedContent: false,
  },
};

export default config;
