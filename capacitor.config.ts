import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.impulsebuy.app',
  appName: 'Impulse Buy Blocker',
  webDir: 'dist',
  server: {
    // When you deploy your app, set this to your live URL so the native app
    // loads the site and API calls work. Example:
    // url: 'https://yourdomain.com',
    // For local dev with Android emulator: url: 'http://10.0.2.2:3000'
    // For local dev with iOS simulator: url: 'http://localhost:3000'
  },
};

export default config;
