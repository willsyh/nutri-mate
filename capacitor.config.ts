import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.nutrimate.app",
  appName: "NutriMate",
  // The static export from `npm run build:app`.
  webDir: "out",
  // Open Food Facts asks apps to identify themselves. A WebView can't set
  // User-Agent per request, so it's appended to the app's user agent instead.
  appendUserAgent: "NutriMate/0.1 (personal Android app)",
  android: {
    // The app only loads its own files and Open Food Facts over HTTPS.
    allowMixedContent: false,
  },
};

export default config;
