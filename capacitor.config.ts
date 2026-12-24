import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.personal.whattoeat',
  appName: '今天吃什么',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#FFFBF5',
    adjustMarginsForEdgeToEdge: 'force',
  },
};

export default config;
