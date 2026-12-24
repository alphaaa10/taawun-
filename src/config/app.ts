export interface LocalityOption {
  id: string;
  name: string;
  city: string;
  state: string;
  lat: number;
  lng: number;
  pincode?: string;
}

export const APP_CONFIG = {
  appName: process.env.NEXT_PUBLIC_APP_NAME ?? "Taawun",
  appNameArabic: "تعاون",
  greetingArabic: "السلام عليكم",
  greetingText: "Assalamu alaikum",
  version: "0.1.0",
  // Put your WhatsApp number here with country code and no "+" or spaces, e.g. "919820012345"
  developerWhatsapp: "917758882887",
  defaultCity: process.env.NEXT_PUBLIC_DEFAULT_CITY ?? "Vasai-Virar",
  defaultState: "Maharashtra",
  defaultLocalityId: "vasai-west",
  defaultLat: Number(process.env.NEXT_PUBLIC_DEFAULT_LAT ?? 19.3667),
  defaultLng: Number(process.env.NEXT_PUBLIC_DEFAULT_LNG ?? 72.8167),
  timezone: process.env.NEXT_PUBLIC_TIMEZONE ?? "Asia/Kolkata",
  maxBusinessesPerUser: 5,
  duplicateWarningDistanceM: 100,
  reportHideThreshold: 3,
  reviewMaxLength: 500,
  businessDescMaxLength: 300,
  helpDescMaxLength: 300,
  janazaRadiiKm: [5, 10, 25] as const,
  janazaExpiryHoursAfterEvent: 3,
  distanceOptionsKm: [1, 3, 5, 10] as const,
  jamaatStaleWarningDays: 30,
  closesSoonMinutes: 30,
  kaabaCoords: { lat: 21.4225, lng: 39.8262 },
  rankingWeights: {
    textMatch: 0.45,
    proximity: 0.3,
    rating: 0.15,
    verified: 0.1,
  },
  bayesianPriorMean: 4.0,
  bayesianPriorCount: 5,
  zakat: {
    silverNisabGrams: 612.36,
    goldNisabGrams: 87.48,
    rate: 0.025,
    // Placeholder INR per-gram estimates (editable by user; never fetched live)
    placeholderSilverPricePerGramInr: 105,
    placeholderGoldPricePerGramInr: 8200,
  },
  imageCompression: {
    maxSizeMB: 0.2,
    maxWidthOrHeight: 1000,
    fileType: "image/webp",
  },
  localities: [
    {
      id: "vasai-west",
      name: "Vasai West",
      city: "Vasai-Virar",
      state: "Maharashtra",
      lat: 19.3667,
      lng: 72.8167,
      pincode: "401202",
    },
    {
      id: "vasai-east",
      name: "Vasai East",
      city: "Vasai-Virar",
      state: "Maharashtra",
      lat: 19.3834,
      lng: 72.8632,
      pincode: "401208",
    },
    {
      id: "nalasopara-west",
      name: "Nalasopara West",
      city: "Vasai-Virar",
      state: "Maharashtra",
      lat: 19.4176,
      lng: 72.7966,
      pincode: "401203",
    },
    {
      id: "nalasopara-east",
      name: "Nalasopara East",
      city: "Vasai-Virar",
      state: "Maharashtra",
      lat: 19.4193,
      lng: 72.8453,
      pincode: "401209",
    },
    {
      id: "virar-west",
      name: "Virar West",
      city: "Vasai-Virar",
      state: "Maharashtra",
      lat: 19.4559,
      lng: 72.8012,
      pincode: "401303",
    },
    {
      id: "virar-east",
      name: "Virar East",
      city: "Vasai-Virar",
      state: "Maharashtra",
      lat: 19.4619,
      lng: 72.8388,
      pincode: "401305",
    },
  ] satisfies LocalityOption[],
  supportedLanguages: [
    { code: "en", label: "English", nativeLabel: "English", dir: "ltr" as const, enabled: true },
    { code: "hi", label: "Hindi", nativeLabel: "हिन्दी", dir: "ltr" as const, enabled: false },
    { code: "ur", label: "Urdu", nativeLabel: "اردو", dir: "rtl" as const, enabled: false },
    { code: "mr", label: "Marathi", nativeLabel: "मराठी", dir: "ltr" as const, enabled: false },
  ],
  spokenLanguages: ["English", "Hindi", "Urdu", "Marathi", "Gujarati", "Konkani"] as const,
} as const;

export function getLocalityById(id: string): LocalityOption {
  const found = APP_CONFIG.localities.find((l) => l.id === id);
  return found ?? APP_CONFIG.localities[0]!;
}

export function getLocalityByName(name: string): LocalityOption {
  const normalized = name.trim().toLowerCase();
  const found = APP_CONFIG.localities.find(
    (l) => l.name.toLowerCase() === normalized || l.id === normalized,
  );
  return found ?? APP_CONFIG.localities[0]!;
}
