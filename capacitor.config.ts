import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.tarangam.radio',
  appName: 'KVR',
  webDir: 'dist',
  backgroundColor: '#1c1412',
  ios: { contentInset: 'never', backgroundColor: '#1c1412' },
  android: { backgroundColor: '#1c1412', allowMixedContent: false },
}

export default config
