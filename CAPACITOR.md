# Native apps (Android & iOS)

This project uses [Capacitor](https://capacitorjs.com/) so the same web app runs inside a native shell on Android and iOS.

## Workflow

1. **Build and sync** (after any web changes):
   ```bash
   npm run cap:sync
   ```
   This runs `vite build` and copies the output into the native projects.

2. **Open and run**:
   - **Android:** `npm run cap:android` (opens Android Studio). Run the app on a device or emulator.
   - **iOS:** `npm run cap:ios` (opens Xcode; requires macOS). Run on a simulator or device.

## Making the app work in the native shell

The app talks to your Express backend (`/api/...`). For that to work from the native app you have two options:

### Option A: Load from your deployed URL (recommended)

Deploy your app (frontend + backend) to a single origin (e.g. `https://yourapp.com`). Then in `capacitor.config.ts` set:

```ts
server: {
  url: 'https://yourapp.com',
  cleartext: true  // only for http:// in dev
},
```

The native app will open that URL in the WebView, so login, API, and Stripe work as on the web.

### Option B: Bundle the app and point API to your server

Keep the default (no `server.url`) so the app is bundled. Then you’d need to add a base API URL (e.g. `VITE_API_URL`) and use it in all `fetch('/api/...')` calls so they hit your deployed backend. This is more work and not required if you use Option A.

## iOS note

Building and running the iOS app requires **macOS** and Xcode. On Windows you can still add and edit the `ios` project; to build and run you’ll need a Mac or a cloud Mac service. If `pod install` failed during setup, run it on a Mac:

```bash
cd ios && pod install && cd ..
```

## Push notifications

To add push notifications on Android/iOS, install the Capacitor Push Notifications plugin and configure FCM (Android) and APNs (iOS). See [Capacitor Push Notifications](https://capacitorjs.com/docs/apis/push-notifications).
