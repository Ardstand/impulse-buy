import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "impulse.buy",
  appName: "Impulse Buy",
  webDir: "dist",
  server: {
    url: "https://impulsebuy.cc", //<= use address the server is running on locally http://10.0.2.2:3000
  },
  plugins: {
    CapacitorHttp: {
      enabled: true,
    },
  },
};

export default config;
