const config = {
  appId: 'com.onichann.anime',
  appName: 'Onichann',
  webDir: 'dist',
  bundledWebRuntime: false,
  android: {
    backgroundColor: '#09090b',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
