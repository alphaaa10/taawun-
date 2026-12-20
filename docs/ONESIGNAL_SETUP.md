# Optional OneSignal Web Push Setup

Taawun works completely without OneSignal. Web push is strictly gated behind:

```env
NEXT_PUBLIC_ENABLE_PUSH=true
NEXT_PUBLIC_ONESIGNAL_APP_ID=your-onesignal-app-id
```

## Setup steps (optional)
1. Create a free app at [onesignal.com](https://onesignal.com) and select **Web**.
2. Set your site URL (HTTPS production domain).
3. Copy the **OneSignal App ID** into `NEXT_PUBLIC_ONESIGNAL_APP_ID` and set `NEXT_PUBLIC_ENABLE_PUSH=true`.

## Honest platform limits
- **Android / Desktop Chrome & Edge:** Web push works reliably once permission is granted.
- **iOS Safari:** Web push **only** works when the user adds Taawun to their Home Screen (iOS 16.4+). Reliable background prayer reminders when the app is closed arrive with the **Capacitor native app build** (local scheduled notifications).
