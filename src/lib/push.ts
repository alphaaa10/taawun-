// Optional OneSignal Web Push integration (strictly behind NEXT_PUBLIC_ENABLE_PUSH=true).
// Never blocks app startup, auth, or offline features.

export function isPushFeatureEnabled(): boolean {
  return (
    process.env.NEXT_PUBLIC_ENABLE_PUSH === "true" &&
    Boolean(process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID)
  );
}

export async function requestOptionalWebPush(): Promise<"enabled" | "disabled" | "unsupported"> {
  if (!isPushFeatureEnabled() || typeof window === "undefined") {
    return "disabled";
  }
  if (!("Notification" in window) || !("serviceWorker" in navigator)) {
    return "unsupported";
  }
  const perm = await Notification.requestPermission();
  return perm === "granted" ? "enabled" : "disabled";
}
