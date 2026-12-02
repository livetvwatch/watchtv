import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.seelivetv.app",
  appName: "WatchTV",
  webDir: "android-web/out",
  backgroundColor: "#090d16",
  server: {
    url: "https://seelivetv.vercel.app",
    cleartext: true,
  },
};

export default config;
