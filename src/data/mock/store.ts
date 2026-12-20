import { createSeedState, type MockDatabaseState } from "./seed";

const STORAGE_KEY = "taawun_mock_v1";

let memoryState: MockDatabaseState | null = null;
let simulatedSlowNetwork = false;
let simulatedOffline = false;

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function getMockState(): MockDatabaseState {
  if (memoryState) return memoryState;
  if (canUseStorage()) {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as MockDatabaseState;
        if (parsed && parsed.version === 1) {
          memoryState = parsed;
          return memoryState;
        }
      }
    } catch {
      // Fallback to fresh seed if corrupted
    }
  }
  memoryState = createSeedState();
  persistMockState();
  return memoryState;
}

export function persistMockState(): void {
  if (!memoryState || !canUseStorage()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryState));
  } catch {
    // Storage quota exceeded — keep in memory for session
  }
}

export function resetMockState(): MockDatabaseState {
  memoryState = createSeedState();
  persistMockState();
  return memoryState;
}

export function setSimulatedSlowNetwork(enabled: boolean): void {
  simulatedSlowNetwork = enabled;
}

export function getSimulatedSlowNetwork(): boolean {
  return simulatedSlowNetwork;
}

export function setSimulatedOffline(enabled: boolean): void {
  simulatedOffline = enabled;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("taawun:offline-change", { detail: enabled }));
  }
}

export function getSimulatedOffline(): boolean {
  return simulatedOffline;
}

function shouldInjectError(): boolean {
  if (typeof window === "undefined") return false;
  const sp = new URLSearchParams(window.location.search);
  return sp.get("fail") === "1";
}

export async function withMockLatency<T>(fn: () => T): Promise<T> {
  const isSlow = simulatedSlowNetwork;
  const delay = isSlow
    ? 1200 + Math.floor(Math.random() * 800)
    : 300 + Math.floor(Math.random() * 350);

  await new Promise((resolve) => setTimeout(resolve, delay));

  if (shouldInjectError()) {
    throw new Error("Simulated network error (?fail=1). Tap to try again.");
  }

  return fn();
}
