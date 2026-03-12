import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "impulse.buy",
  appName: "Impulse Buy",
  webDir: "dist",
  server: {
    url: "http://10.0.2.2:3000", //<= use address the server is running on locally
  },
  plugins: {
    CapacitorHttp: {
      enabled: true,
    },
  },
};

export default config;
