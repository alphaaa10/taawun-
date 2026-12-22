import type {
  Announcement,
  AppNotification,
  Business,
  Campaign,
  Category,
  Follow,
  HelpRequest,
  JamaatTimeEntry,
  Masjid,
  MasjidClaim,
  Pledge,
  Profile,
  Report,
  Review,
  UserBlock,
  Volunteer,
  VolunteerTask,
} from "@/domain/types";
import { createPresetHours } from "@/lib/hours";
import { slugify } from "@/lib/format";

export const MOCK_USER_IDS = {
  demoUser: "user-demo-001",
  businessOwner: "user-demo-002",
  volunteer: "user-demo-003",
  masjidAdmin: "user-demo-004",
  moderator: "user-demo-005",
} as const;

export interface MockDatabaseState {
  version: number;
  currentUserId: string | null;
  currentRole: "guest" | "user" | "business_owner" | "volunteer" | "masjid_admin" | "moderator" | "admin" | "super_admin";
  profiles: Profile[];
  categories: Category[];
  businesses: Business[];
  reviews: Review[];
  favorites: Record<string, string[]>;
  follows: Follow[];
  blocks: UserBlock[];
  reports: Report[];
  masjids: Masjid[];
  masjidClaims: MasjidClaim[];
  announcements: Announcement[];
  campaigns: Campaign[];
  pledges: Pledge[];
  helpRequests: HelpRequest[];
  volunteers: Volunteer[];
  tasks: VolunteerTask[];
  notifications: AppNotification[];
  autoApproveSubmissions: boolean;
}

const now = () => Date.now();
const isoDaysAgo = (days: number) => new Date(now() - days * 86400000).toISOString();
const isoDaysFromNow = (days: number) => new Date(now() + days * 86400000).toISOString();
const isoHoursAgo = (hours: number) => new Date(now() - hours * 3600000).toISOString();
const isoHoursFromNow = (hours: number) => new Date(now() + hours * 3600000).toISOString();

const defaultNotificationPrefs = {
  prayerReminders: {
    fajr: { enabled: true, minutesBefore: 10 },
    dhuhr: { enabled: false, minutesBefore: 10 },
    asr: { enabled: false, minutesBefore: 10 },
    maghrib: { enabled: true, minutesBefore: 5 },
    isha: { enabled: false, minutesBefore: 10 },
  },
  janazaAlerts: true,
  janazaRadiusKm: 10 as const,
  masjidAnnouncements: true,
  campaignUpdates: true,
};

export const SEED_CATEGORIES: Category[] = [
  {
    id: "cat-home",
    slug: "home-services",
    name: "Home services",
    icon: "tools",
    tint: "powder",
    sort: 1,
    synonyms: [
      "plumber", "nalsaaz", "pipe fitter", "leak", "water leak", "pipe burst", "sink", "tap", "bathroom",
      "electrician", "bijli", "wiring", "fan", "fan not working", "light issue", "switch", "inverter",
      "carpenter", "badhai", "furniture", "wood", "door lock",
      "ac repair", "ac service", "ac not cooling", "cool", "painter", "rang", "wall paint",
      "pest control", "termite", "cockroach", "appliance", "fridge", "washing machine", "mason", "mistri",
    ],
    subcategories: ["Plumber", "Electrician", "Carpenter", "AC repair", "Painter", "Pest control", "Appliance repair", "Mason"],
  },
  {
    id: "cat-food",
    slug: "food",
    name: "Food",
    icon: "tools-kitchen-2",
    tint: "cream",
    sort: 2,
    synonyms: [
      "biryani", "halal", "restaurant", "hotel", "khana", "catering", "caterer",
      "bakery", "bread", "cake", "pav", "meat", "gosht", "chicken", "mutton",
      "sweets", "mithai", "kebabs", "shawarma", "tiffin", "dabba",
    ],
    subcategories: ["Restaurants", "Caterers", "Bakery", "Halal meat", "Sweets"],
  },
  {
    id: "cat-health",
    slug: "health",
    name: "Health",
    icon: "stethoscope",
    tint: "mint",
    sort: 3,
    synonyms: [
      "doctor", "dr", "clinic", "hospital", "dawai", "pharmacy", "medical", "chemist",
      "lab", "blood test", "pathology", "unani", "homeopathy", "hakeem", "dentist", "clinic",
    ],
    subcategories: ["Doctors", "Clinics", "Pharmacy", "Labs", "Unani & homeopathy"],
  },
  {
    id: "cat-education",
    slug: "education",
    name: "Education",
    icon: "book-2",
    tint: "powder",
    sort: 4,
    synonyms: [
      "tutor", "tuition", "teacher", "coaching", "classes", "quran", "qari", "hafiz",
      "madrasa", "arabic", "urdu", "maths", "science", "school", "tajweed",
    ],
    subcategories: ["Tuition", "Quran teachers", "Madrasa", "Coaching"],
  },
  {
    id: "cat-shops",
    slug: "shops",
    name: "Shops",
    icon: "building-store",
    tint: "blush",
    sort: 5,
    synonyms: [
      "grocery", "kirana", "ration", "clothing", "kapda", "abaya", "burqa", "kurta",
      "attar", "perfume", "itr", "books", "kitab", "electronics", "mobile repair",
      "phone", "stationery", "dates", "khajoor", "dry fruits",
    ],
    subcategories: ["Grocery", "Clothing", "Attar & perfume", "Books", "Electronics", "Mobile repair", "Stationery"],
  },
  {
    id: "cat-services",
    slug: "services",
    name: "Services",
    icon: "briefcase",
    tint: "cream",
    sort: 6,
    synonyms: [
      "tailor", "darzi", "stitching", "salon", "barber", "hajjam", "lawyer", "advocate",
      "notary", "ca", "accounting", "tax", "real estate", "broker", "property",
      "travel", "hajj", "umrah", "passport", "events", "decor", "photography", "courier",
    ],
    subcategories: ["Tailor", "Salon & barber", "Lawyer & notary", "CA & accounting", "Real estate", "Travel & Hajj/Umrah", "Events & decor", "Photography", "Courier"],
  },
  {
    id: "cat-vehicles",
    slug: "vehicles",
    name: "Vehicles",
    icon: "car",
    tint: "mint",
    sort: 7,
    synonyms: [
      "mechanic", "garage", "puncture", "bike", "scooter", "car", "auto", "rickshaw",
      "driver", "taxi", "cab", "rentals", "tempo", "shifting",
    ],
    subcategories: ["Mechanic", "Driver & taxi", "Rentals"],
  },
  {
    id: "cat-skilled",
    slug: "skilled-workers",
    name: "Skilled workers",
    icon: "user-check",
    tint: "powder",
    sort: 8,
    synonyms: [
      "cook", "bawarchi", "khansama", "maid", "helper", "househelp", "driver",
      "labour", "majdoor", "loader", "helper", "caregiver", "nurse",
    ],
    subcategories: ["Cook", "Maid", "Driver", "Labour"],
  },
];

function mkJamaat(masjidId: string, times: Record<string, string>, jumuahKhutbah: string, daysAgo: number): JamaatTimeEntry[] {
  const updatedAt = isoDaysAgo(daysAgo);
  const eff = isoDaysAgo(Math.max(0, daysAgo)).slice(0, 10);
  return [
    { id: `${masjidId}-fajr`, masjidId, prayer: "fajr", time: times.fajr ?? "05:30", effectiveFrom: eff, updatedBy: MOCK_USER_IDS.masjidAdmin, updatedAt },
    { id: `${masjidId}-dhuhr`, masjidId, prayer: "dhuhr", time: times.dhuhr ?? "13:30", effectiveFrom: eff, updatedBy: MOCK_USER_IDS.masjidAdmin, updatedAt },
    { id: `${masjidId}-asr`, masjidId, prayer: "asr", time: times.asr ?? "17:00", effectiveFrom: eff, updatedBy: MOCK_USER_IDS.masjidAdmin, updatedAt },
    { id: `${masjidId}-maghrib`, masjidId, prayer: "maghrib", time: times.maghrib ?? "18:40", effectiveFrom: eff, updatedBy: MOCK_USER_IDS.masjidAdmin, updatedAt },
    { id: `${masjidId}-isha`, masjidId, prayer: "isha", time: times.isha ?? "20:15", effectiveFrom: eff, updatedBy: MOCK_USER_IDS.masjidAdmin, updatedAt },
    { id: `${masjidId}-jumuah`, masjidId, prayer: "jumuah", time: times.jumuah ?? "13:45", khutbahTime: jumuahKhutbah, effectiveFrom: eff, updatedBy: MOCK_USER_IDS.masjidAdmin, updatedAt },
    { id: `${masjidId}-eid`, masjidId, prayer: "eid", time: times.eid ?? "07:30", effectiveFrom: eff, updatedBy: MOCK_USER_IDS.masjidAdmin, updatedAt },
  ];
}

export function createParcelIllustration(label: string, bg: string, accent: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 360" width="600" height="360">
    <rect width="600" height="360" fill="${bg}"/>
    <g transform="translate(215, 78)">
      <rect x="0" y="45" width="170" height="125" rx="14" fill="#FFFFFF" stroke="${accent}" stroke-width="3"/>
      <rect x="74" y="45" width="22" height="125" fill="${accent}" opacity="0.25"/>
      <rect x="-8" y="30" width="186" height="28" rx="8" fill="${accent}" opacity="0.9"/>
      <path d="M62,30 C62,6 85,6 85,30" fill="none" stroke="${accent}" stroke-width="4" stroke-linecap="round"/>
      <path d="M108,30 C108,6 85,6 85,30" fill="none" stroke="${accent}" stroke-width="4" stroke-linecap="round"/>
      <circle cx="38" cy="112" r="10" fill="#E4EFE6"/>
      <path d="M33,112 L37,116 L44,108" fill="none" stroke="#35603F" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
    <text x="300" y="294" text-anchor="middle" font-family="system-ui, sans-serif" font-size="18" font-weight="500" fill="#1E2A4A">${label}</text>
    <text x="300" y="320" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" fill="#5E6B85">Demo illustration · Items only</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function createSeedState(): MockDatabaseState {
  const profiles: Profile[] = [
    {
      id: MOCK_USER_IDS.demoUser,
      displayName: "Demo Neighbour",
      email: "demo-user@example.invalid",
      phone: "+91 90000 00101",
      areaText: "Vasai West",
      localityId: "vasai-west",
      language: "en",
      role: "user",
      prayerMethod: "Karachi",
      asrSchool: "Hanafi",
      prayerAdjustments: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
      hijriOffset: 0,
      primaryMasjidId: "masjid-001",
      notificationPrefs: defaultNotificationPrefs,
      createdAt: isoDaysAgo(40),
      isDemo: true,
    },
    {
      id: MOCK_USER_IDS.businessOwner,
      displayName: "Demo Shop Owner",
      email: "demo-owner@example.invalid",
      phone: "+91 90000 00102",
      areaText: "Vasai West",
      localityId: "vasai-west",
      language: "en",
      role: "user",
      prayerMethod: "Karachi",
      asrSchool: "Hanafi",
      prayerAdjustments: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
      hijriOffset: 0,
      primaryMasjidId: "masjid-001",
      notificationPrefs: defaultNotificationPrefs,
      createdAt: isoDaysAgo(50),
      isDemo: true,
    },
    {
      id: MOCK_USER_IDS.volunteer,
      displayName: "Demo Volunteer",
      email: "demo-vol@example.invalid",
      phone: "+91 90000 00103",
      areaText: "Nalasopara West",
      localityId: "nalasopara-west",
      language: "en",
      role: "user",
      prayerMethod: "Karachi",
      asrSchool: "Hanafi",
      prayerAdjustments: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
      hijriOffset: 0,
      primaryMasjidId: "masjid-003",
      notificationPrefs: defaultNotificationPrefs,
      createdAt: isoDaysAgo(30),
      isDemo: true,
    },
    {
      id: MOCK_USER_IDS.masjidAdmin,
      displayName: "Demo Masjid Admin",
      email: "demo-admin@example.invalid",
      phone: "+91 90000 00104",
      areaText: "Vasai West",
      localityId: "vasai-west",
      language: "en",
      role: "user",
      prayerMethod: "Karachi",
      asrSchool: "Hanafi",
      prayerAdjustments: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
      hijriOffset: 0,
      primaryMasjidId: "masjid-001",
      notificationPrefs: defaultNotificationPrefs,
      createdAt: isoDaysAgo(90),
      isDemo: true,
    },
    {
      id: MOCK_USER_IDS.moderator,
      displayName: "Demo Moderator",
      email: "demo-mod@example.invalid",
      phone: "+91 90000 00105",
      areaText: "Vasai-Virar",
      localityId: "vasai-west",
      language: "en",
      role: "moderator",
      prayerMethod: "Karachi",
      asrSchool: "Hanafi",
      prayerAdjustments: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
      hijriOffset: 0,
      primaryMasjidId: "masjid-001",
      notificationPrefs: defaultNotificationPrefs,
      createdAt: isoDaysAgo(120),
      isDemo: true,
    },
  ];

  const masjids: Masjid[] = [
    {
      id: "masjid-001",
      name: "Demo Noor Masjid (Vasai West)",
      slug: "demo-noor-masjid-vasai-west",
      addressText: "Sample Lane 1, Near Demo Market, Vasai West",
      locality: "Vasai West",
      city: "Vasai-Virar",
      lat: 19.3692,
      lng: 72.8185,
      phones: ["+91 90000 00201"],
      showCommitteeContact: true,
      facilities: ["wudu_area", "womens_section", "parking", "ac", "madrasa"],
      verified: true,
      verifiedAt: isoDaysAgo(80),
      verifiedBy: MOCK_USER_IDS.moderator,
      donationInfo: {
        upiId: "demo-noor-masjid@example.upi",
        upiName: "Demo Noor Masjid Trust",
        bankAccountName: "Demo Noor Masjid Trust",
        bankName: "Sample Cooperative Bank",
        bankAccountNumber: "000000001234",
        bankIfsc: "SAMP0000001",
        cashContactName: "Demo Trustee Desk",
        cashContactPhone: "+91 90000 00201",
        cashContactWhatsapp: "+91 90000 00201",
        cashNote: "Available after Fajr and Maghrib in the office room.",
      },
      jamaatTimes: mkJamaat("masjid-001", { fajr: "05:35", dhuhr: "13:30", asr: "17:05", maghrib: "18:38", isha: "20:15", jumuah: "13:45", eid: "07:30" }, "13:15", 3),
      adminUserIds: [MOCK_USER_IDS.masjidAdmin],
      followerCount: 142,
      isDemo: true,
      createdAt: isoDaysAgo(120),
      updatedAt: isoDaysAgo(3),
    },
    {
      id: "masjid-002",
      name: "Demo Rehmat Masjid (Vasai East)",
      slug: "demo-rehmat-masjid-vasai-east",
      addressText: "Sample Cross Road 4, Vasai East",
      locality: "Vasai East",
      city: "Vasai-Virar",
      lat: 19.386,
      lng: 72.8605,
      phones: ["+91 90000 00202"],
      showCommitteeContact: true,
      facilities: ["wudu_area", "parking", "wheelchair_access", "madrasa"],
      verified: true,
      verifiedAt: isoDaysAgo(70),
      verifiedBy: MOCK_USER_IDS.moderator,
      donationInfo: {
        upiId: "demo-rehmat@example.upi",
        upiName: "Demo Rehmat Masjid Committee",
        cashContactName: "Demo Office",
        cashContactPhone: "+91 90000 00202",
      },
      jamaatTimes: mkJamaat("masjid-002", { fajr: "05:40", dhuhr: "13:15", asr: "17:00", maghrib: "18:40", isha: "20:30", jumuah: "13:30", eid: "07:45" }, "13:00", 12),
      adminUserIds: [MOCK_USER_IDS.masjidAdmin],
      followerCount: 98,
      isDemo: true,
      createdAt: isoDaysAgo(100),
      updatedAt: isoDaysAgo(12),
    },
    {
      id: "masjid-003",
      name: "Demo Salaam Masjid (Nalasopara West)",
      slug: "demo-salaam-masjid-nalasopara-west",
      addressText: "Sample Station Road, Nalasopara West",
      locality: "Nalasopara West",
      city: "Vasai-Virar",
      lat: 19.4192,
      lng: 72.7988,
      phones: ["+91 90000 00203"],
      showCommitteeContact: false,
      facilities: ["wudu_area", "womens_section", "ac", "wheelchair_access"],
      verified: true,
      verifiedAt: isoDaysAgo(60),
      verifiedBy: MOCK_USER_IDS.moderator,
      donationInfo: {
        upiId: "demo-salaam@example.upi",
        upiName: "Demo Salaam Masjid Trust",
        bankAccountName: "Demo Salaam Welfare Fund",
        bankName: "Sample Bank Ltd",
        bankAccountNumber: "000000005678",
        bankIfsc: "SAMP0000002",
      },
      jamaatTimes: mkJamaat("masjid-003", { fajr: "05:30", dhuhr: "13:30", asr: "17:10", maghrib: "18:36", isha: "20:10", jumuah: "14:00", eid: "07:15" }, "13:30", 5),
      adminUserIds: [MOCK_USER_IDS.masjidAdmin],
      followerCount: 215,
      isDemo: true,
      createdAt: isoDaysAgo(150),
      updatedAt: isoDaysAgo(5),
    },
    {
      id: "masjid-004",
      name: "Demo Hijrah Masjid (Nalasopara East)",
      slug: "demo-hijrah-masjid-nalasopara-east",
      addressText: "Sample Link Road, Nalasopara East",
      locality: "Nalasopara East",
      city: "Vasai-Virar",
      lat: 19.422,
      lng: 72.8435,
      phones: ["+91 90000 00204"],
      showCommitteeContact: true,
      facilities: ["wudu_area", "parking", "madrasa"],
      verified: true,
      verifiedAt: isoDaysAgo(45),
      verifiedBy: MOCK_USER_IDS.moderator,
      donationInfo: {
        upiId: "demo-hijrah@example.upi",
        upiName: "Demo Hijrah Masjid",
        cashContactName: "Demo Committee Member",
        cashContactPhone: "+91 90000 00204",
      },
      // Over 30 days old to demonstrate the gentle staleness warning!
      jamaatTimes: mkJamaat("masjid-004", { fajr: "05:45", dhuhr: "13:20", asr: "16:55", maghrib: "18:30", isha: "20:20", jumuah: "13:40", eid: "07:30" }, "13:10", 42),
      adminUserIds: [],
      followerCount: 64,
      isDemo: true,
      createdAt: isoDaysAgo(110),
      updatedAt: isoDaysAgo(42),
    },
    {
      id: "masjid-005",
      name: "Demo Taqwa Masjid (Virar West)",
      slug: "demo-taqwa-masjid-virar-west",
      addressText: "Sample Garden Road, Virar West",
      locality: "Virar West",
      city: "Vasai-Virar",
      lat: 19.4578,
      lng: 72.804,
      phones: ["+91 90000 00205"],
      showCommitteeContact: true,
      facilities: ["wudu_area", "womens_section", "parking", "ac", "wheelchair_access"],
      verified: true,
      verifiedAt: isoDaysAgo(55),
      verifiedBy: MOCK_USER_IDS.moderator,
      donationInfo: {
        upiId: "demo-taqwa@example.upi",
        upiName: "Demo Taqwa Trust",
        cashContactName: "Demo Caretaker",
        cashContactPhone: "+91 90000 00205",
      },
      jamaatTimes: mkJamaat("masjid-005", { fajr: "05:35", dhuhr: "13:30", asr: "17:00", maghrib: "18:37", isha: "20:15", jumuah: "13:45", eid: "07:30" }, "13:15", 8),
      adminUserIds: [MOCK_USER_IDS.masjidAdmin],
      followerCount: 118,
      isDemo: true,
      createdAt: isoDaysAgo(130),
      updatedAt: isoDaysAgo(8),
    },
    {
      id: "masjid-006",
      name: "Demo Aman Masjid (Virar East)",
      slug: "demo-aman-masjid-virar-east",
      addressText: "Sample Colony Street, Virar East",
      locality: "Virar East",
      city: "Vasai-Virar",
      lat: 19.464,
      lng: 72.841,
      phones: ["+91 90000 00206"],
      showCommitteeContact: false,
      facilities: ["wudu_area", "madrasa"],
      verified: true,
      verifiedAt: isoDaysAgo(35),
      verifiedBy: MOCK_USER_IDS.moderator,
      donationInfo: {
        upiId: "demo-aman@example.upi",
        upiName: "Demo Aman Masjid",
      },
      jamaatTimes: mkJamaat("masjid-006", { fajr: "05:40", dhuhr: "13:25", asr: "17:05", maghrib: "18:39", isha: "20:25", jumuah: "13:35", eid: "07:40" }, "13:05", 19),
      adminUserIds: [],
      followerCount: 53,
      isDemo: true,
      createdAt: isoDaysAgo(90),
      updatedAt: isoDaysAgo(19),
    },
  ];

  // 40 obviously fake demo businesses across all 8 categories & all statuses
  const bizSeeds: Array<{
    name: string;
    cat: string;
    desc: string;
    loc: string;
    lat: number;
    lng: number;
    tags: Business["tags"];
    halalVerified?: boolean;
    langs: string[];
    verified?: boolean;
    status?: Business["status"];
    ownerId?: string;
    rejectionReason?: string;
    hoursMode?: "mon_sat_9_8" | "every_day" | "24h" | "appointment";
    daysAgo?: number;
  }> = [
    // Home services (6)
    { name: "Demo PipeFix Plumbing", cat: "cat-home", desc: "Reliable leak repair, bathroom fittings, and water tank piping across Vasai West.", loc: "Vasai West", lat: 19.3679, lng: 72.8172, tags: ["Muslim-owned", "Home visit", "Free estimate"], langs: ["Hindi", "Urdu", "English"], verified: true, hoursMode: "mon_sat_9_8", ownerId: MOCK_USER_IDS.businessOwner },
    { name: "Demo SparkLine Electricians", cat: "cat-home", desc: "Home wiring, inverter setup, fan and switchboard repairs with upfront pricing.", loc: "Vasai West", lat: 19.3705, lng: 72.8201, tags: ["Home visit", "Free estimate"], langs: ["Hindi", "Marathi", "English"], verified: true, hoursMode: "24h" },
    { name: "Demo CoolBreeze AC Care", cat: "cat-home", desc: "Split and window AC servicing, gas refill, and installation on short notice.", loc: "Nalasopara West", lat: 19.4184, lng: 72.7975, tags: ["Muslim-owned", "Home visit"], langs: ["Hindi", "Urdu"], verified: true, hoursMode: "every_day" },
    { name: "Demo TimberCraft Carpentry", cat: "cat-home", desc: "Custom cupboards, door locks, modular kitchen fixes, and wooden repairs.", loc: "Vasai East", lat: 19.3845, lng: 72.8615, tags: ["Free estimate"], langs: ["Hindi", "Marathi"], verified: false, hoursMode: "mon_sat_9_8" },
    { name: "Demo FreshCoat Painters", cat: "cat-home", desc: "Interior and exterior house painting with neat masking and timely handover.", loc: "Virar West", lat: 19.4569, lng: 72.8025, tags: ["Home visit", "Free estimate"], langs: ["Hindi", "English"], verified: true, hoursMode: "mon_sat_9_8" },
    { name: "Demo SafeHome Pest Control", cat: "cat-home", desc: "Odourless termite, cockroach, and mosquito treatment for homes and shops.", loc: "Nalasopara East", lat: 19.4201, lng: 72.846, tags: ["Home visit"], langs: ["Hindi", "Marathi", "English"], verified: false, hoursMode: "every_day" },

    // Food (6)
    { name: "Demo Crescent Kitchen & Biryani", cat: "cat-food", desc: "Family-style dum biryani, korma, and weekend catering trays prepared fresh.", loc: "Vasai West", lat: 19.3658, lng: 72.8155, tags: ["Muslim-owned", "Halal"], halalVerified: true, langs: ["Hindi", "Urdu", "English"], verified: true, hoursMode: "every_day", ownerId: MOCK_USER_IDS.businessOwner },
    { name: "Demo Golden Crust Bakery", cat: "cat-food", desc: "Fresh pav, khari, rusk, and custom celebration cakes baked daily.", loc: "Vasai West", lat: 19.3712, lng: 72.8148, tags: ["Muslim-owned", "Halal"], halalVerified: false, langs: ["Hindi", "English"], verified: true, hoursMode: "every_day" },
    { name: "Demo Barkat Halal Meats", cat: "cat-food", desc: "Clean, hygienic fresh chicken and mutton cuts with optional home delivery.", loc: "Nalasopara West", lat: 19.4165, lng: 72.7959, tags: ["Muslim-owned", "Halal", "Home visit"], halalVerified: true, langs: ["Hindi", "Urdu"], verified: true, hoursMode: "every_day" },
    { name: "Demo Dastarkhwan Caterers", cat: "cat-food", desc: "Small family gatherings, nikah meals, and community iftar boxes on order.", loc: "Vasai East", lat: 19.3822, lng: 72.864, tags: ["Muslim-owned", "Halal", "Free estimate"], halalVerified: true, langs: ["Hindi", "Urdu", "Gujarati"], verified: true, hoursMode: "appointment" },
    { name: "Demo Mithas Sweet Corner", cat: "cat-food", desc: "Sheer khurma kits, gulab jamun, barfi, and festive dry-fruit hampers.", loc: "Virar West", lat: 19.4548, lng: 72.7998, tags: ["Halal"], langs: ["Hindi", "Marathi", "Gujarati"], verified: false, hoursMode: "every_day" },
    { name: "Demo Chai & Shawarma Spot", cat: "cat-food", desc: "Evening rolls, grilled shawarma, and warm sulaimani tea near the station.", loc: "Nalasopara East", lat: 19.4185, lng: 72.8442, tags: ["Muslim-owned", "Halal"], halalVerified: false, langs: ["Hindi", "Urdu"], verified: false, hoursMode: "every_day" },

    // Health (5)
    { name: "Demo Shifa Family Clinic", cat: "cat-health", desc: "General physician consultation, fever care, BP monitoring, and child checkups.", loc: "Vasai West", lat: 19.3688, lng: 72.8194, tags: ["Muslim-owned"], langs: ["English", "Hindi", "Urdu"], verified: true, hoursMode: "mon_sat_9_8" },
    { name: "Demo WellCare Pharmacy", cat: "cat-health", desc: "Prescription medicines, baby care, and senior essentials with quick delivery.", loc: "Vasai West", lat: 19.3661, lng: 72.8189, tags: ["Home visit"], langs: ["English", "Hindi", "Marathi"], verified: true, hoursMode: "24h" },
    { name: "Demo ClearPath Diagnostics Lab", cat: "cat-health", desc: "Blood tests, thyroid, sugar profiles, and morning home sample collection.", loc: "Nalasopara West", lat: 19.4202, lng: 72.7981, tags: ["Home visit", "Free estimate"], langs: ["English", "Hindi", "Marathi"], verified: true, hoursMode: "every_day" },
    { name: "Demo Hikmat Unani Centre", cat: "cat-health", desc: "Traditional Unani consultation and herbal wellness support by appointment.", loc: "Vasai East", lat: 19.385, lng: 72.862, tags: ["Muslim-owned"], langs: ["Urdu", "Hindi", "English"], verified: false, hoursMode: "appointment" },
    { name: "Demo SmileCare Dental Studio", cat: "cat-health", desc: "Gentle dental checkups, cleaning, fillings, and paediatric tooth care.", loc: "Virar West", lat: 19.4562, lng: 72.8018, tags: ["Free estimate"], langs: ["English", "Hindi", "Marathi"], verified: true, hoursMode: "mon_sat_9_8" },

    // Education (5)
    { name: "Demo Iqra Quran Academy", cat: "cat-education", desc: "One-on-one and small group Quran reading, tajweed, and basic duas for kids.", loc: "Vasai West", lat: 19.3698, lng: 72.8152, tags: ["Muslim-owned", "Home visit"], langs: ["Urdu", "Hindi", "English"], verified: true, hoursMode: "mon_sat_9_8" },
    { name: "Demo BrightSteps Maths Tuition", cat: "cat-education", desc: "SSC, CBSE, and ICSE Maths & Science coaching for classes 6 to 10.", loc: "Nalasopara West", lat: 19.417, lng: 72.7999, tags: ["Free estimate"], langs: ["English", "Hindi"], verified: true, hoursMode: "mon_sat_9_8" },
    { name: "Demo Qalam Urdu & Arabic Classes", cat: "cat-education", desc: "Beginner to intermediate Urdu script and spoken Arabic weekend batches.", loc: "Vasai East", lat: 19.3841, lng: 72.8648, tags: ["Muslim-owned"], langs: ["Urdu", "Hindi", "English"], verified: false, hoursMode: "appointment" },
    { name: "Demo Scholars Science Hub", cat: "cat-education", desc: "Focused board exam revision and concept notes for 11th and 12th science.", loc: "Virar East", lat: 19.4628, lng: 72.8396, tags: ["Muslim-owned"], langs: ["English", "Hindi", "Marathi"], verified: true, hoursMode: "mon_sat_9_8" },
    { name: "Demo Little Learners Preschool", cat: "cat-education", desc: "Calm, playful early-learning environment with caring local educators.", loc: "Virar West", lat: 19.4581, lng: 72.8032, tags: ["Muslim-owned"], langs: ["English", "Hindi"], verified: true, hoursMode: "mon_sat_9_8" },

    // Shops (5)
    { name: "Demo Rahmat Kirana & Dry Fruits", cat: "cat-shops", desc: "Everyday groceries, spices, basmati rice, dates, and Ramadan ration packs.", loc: "Vasai West", lat: 19.3671, lng: 72.8162, tags: ["Muslim-owned", "Halal", "Home visit"], halalVerified: false, langs: ["Hindi", "Urdu", "Marathi"], verified: true, hoursMode: "every_day" },
    { name: "Demo Haya Modest Wear", cat: "cat-shops", desc: "Abayas, hijabs, kurtas, and kids festive clothing with fair neighbourhood prices.", loc: "Nalasopara West", lat: 19.4189, lng: 72.7962, tags: ["Muslim-owned"], langs: ["Hindi", "Urdu", "English"], verified: true, hoursMode: "every_day" },
    { name: "Demo Misk Attar & Books", cat: "cat-shops", desc: "Alcohol-free attars, prayer mats, tasbeeh, and Islamic books in English & Urdu.", loc: "Vasai West", lat: 19.3683, lng: 72.8178, tags: ["Muslim-owned"], langs: ["Urdu", "Hindi", "English"], verified: true, hoursMode: "mon_sat_9_8" },
    { name: "Demo TechFix Mobile Repair", cat: "cat-shops", desc: "Same-day screen, battery, and charging port repairs plus phone accessories.", loc: "Nalasopara East", lat: 19.4209, lng: 72.8449, tags: ["Free estimate"], langs: ["Hindi", "Marathi", "English"], verified: false, hoursMode: "every_day" },
    { name: "Demo PageTurn Stationery", cat: "cat-shops", desc: "School notebooks, exam supplies, printing, and lamination services.", loc: "Virar East", lat: 19.4611, lng: 72.8375, tags: [], langs: ["Hindi", "Marathi", "English"], verified: true, hoursMode: "mon_sat_9_8" },

    // Services (5)
    { name: "Demo FineStitch Ladies & Gents Tailor", cat: "cat-services", desc: "Custom kurta-pajama, sherwani, abaya alterations, and everyday stitching.", loc: "Vasai West", lat: 19.3694, lng: 72.8168, tags: ["Muslim-owned"], langs: ["Hindi", "Urdu"], verified: true, hoursMode: "mon_sat_9_8" },
    { name: "Demo SafeJourney Hajj & Umrah", cat: "cat-services", desc: "Guided Umrah packages, visa assistance, and ticket bookings for families.", loc: "Vasai West", lat: 19.3665, lng: 72.821, tags: ["Muslim-owned", "Free estimate"], langs: ["English", "Hindi", "Urdu", "Gujarati"], verified: true, hoursMode: "mon_sat_9_8" },
    { name: "Demo LedgerEase CA & Tax Desk", cat: "cat-services", desc: "GST filing, income tax returns, trust accounts, and small shop bookkeeping.", loc: "Vasai East", lat: 19.3831, lng: 72.8628, tags: ["Free estimate"], langs: ["English", "Hindi", "Gujarati"], verified: true, hoursMode: "mon_sat_9_8" },
    { name: "Demo Classic Cuts Barber Shop", cat: "cat-services", desc: "Clean, calm family grooming salon for men and children.", loc: "Virar West", lat: 19.4551, lng: 72.801, tags: ["Muslim-owned"], langs: ["Hindi", "Urdu"], verified: false, hoursMode: "every_day" },
    { name: "Demo QuickDrop Local Courier", cat: "cat-services", desc: "Same-day parcel pickup across Vasai-Virar and reliable outstation shipping.", loc: "Nalasopara West", lat: 19.4179, lng: 72.7972, tags: ["Home visit"], langs: ["Hindi", "English", "Marathi"], verified: true, hoursMode: "mon_sat_9_8" },

    // Vehicles (3)
    { name: "Demo SpeedCare Two-Wheeler Garage", cat: "cat-vehicles", desc: "Bike and scooter servicing, oil change, brake work, and tyre repair.", loc: "Vasai East", lat: 19.3852, lng: 72.8655, tags: ["Muslim-owned", "Free estimate"], langs: ["Hindi", "Urdu", "Marathi"], verified: true, hoursMode: "mon_sat_9_8" },
    { name: "Demo SmoothRide Family Taxi", cat: "cat-vehicles", desc: "Airport drops, outstation family cabs, and punctual station pickups.", loc: "Vasai West", lat: 19.3652, lng: 72.8198, tags: ["Muslim-owned"], langs: ["Hindi", "Urdu", "English"], verified: true, hoursMode: "24h" },
    { name: "Demo AutoCheck Car Mechanic", cat: "cat-vehicles", desc: "Hatchback and sedan diagnostics, battery replacement, and AC repairs.", loc: "Virar East", lat: 19.4631, lng: 72.8404, tags: ["Free estimate"], langs: ["Hindi", "Marathi"], verified: false, hoursMode: "mon_sat_9_8" },

    // Skilled workers (2 live)
    { name: "Demo Home Chef & Bawarchi Service", cat: "cat-skilled", desc: "Experienced cook for small family functions, akeeqah, and weekend dinners.", loc: "Nalasopara West", lat: 19.4196, lng: 72.7955, tags: ["Muslim-owned", "Halal", "Home visit"], halalVerified: false, langs: ["Hindi", "Urdu"], verified: true, hoursMode: "appointment" },
    { name: "Demo HelpingHands Moving & Labour", cat: "cat-skilled", desc: "Careful home shifting helpers, loading support, and short-term maintenance work.", loc: "Virar West", lat: 19.4573, lng: 72.8045, tags: ["Home visit", "Free estimate"], langs: ["Hindi", "Marathi"], verified: false, hoursMode: "every_day" },

    // Non-live statuses for complete workflow testing (4 businesses)
    { name: "Demo New Leaf Stationery (Draft)", cat: "cat-shops", desc: "Draft listing saved by owner before completing photos and submission.", loc: "Vasai West", lat: 19.3675, lng: 72.8159, tags: ["Muslim-owned"], langs: ["English", "Hindi"], status: "draft", ownerId: MOCK_USER_IDS.businessOwner, hoursMode: "mon_sat_9_8", daysAgo: 2 },
    { name: "Demo Starlight Electronics (Pending)", cat: "cat-shops", desc: "Fan, LED lighting, and mixer repairs awaiting moderator review.", loc: "Vasai East", lat: 19.3839, lng: 72.8639, tags: ["Free estimate"], langs: ["Hindi", "English"], status: "pending", ownerId: MOCK_USER_IDS.businessOwner, hoursMode: "mon_sat_9_8", daysAgo: 1 },
    { name: "Demo QuickWash Laundry (Rejected)", cat: "cat-services", desc: "Steam ironing and pickup laundry service across Vasai West.", loc: "Vasai West", lat: 19.3702, lng: 72.8181, tags: ["Home visit"], langs: ["Hindi", "Marathi"], status: "rejected", rejectionReason: "Please upload a clearer storefront photo and verify your working hours.", ownerId: MOCK_USER_IDS.businessOwner, hoursMode: "mon_sat_9_8", daysAgo: 6 },
    { name: "Demo Old Corner Repairs (Suspended)", cat: "cat-home", desc: "Sample suspended listing demonstrating moderator action state.", loc: "Nalasopara East", lat: 19.4215, lng: 72.8468, tags: ["Home visit"], langs: ["Hindi"], status: "suspended", rejectionReason: "Temporarily suspended pending moderator review of reports.", ownerId: MOCK_USER_IDS.demoUser, hoursMode: "mon_sat_9_8", daysAgo: 15 },
  ];

  const businesses: Business[] = bizSeeds.map((seed, idx) => {
    const id = `biz-${String(idx + 1).padStart(3, "0")}`;
    const phoneSuffix = String(idx + 1).padStart(5, "0");
    const status = seed.status ?? "live";
    return {
      id,
      ownerId: seed.ownerId ?? `user-seed-${(idx % 6) + 1}`,
      name: seed.name,
      slug: slugify(seed.name),
      description: seed.desc,
      categoryIds: [seed.cat],
      phone: `+91 90000 ${phoneSuffix}`,
      whatsapp: `+91 90000 ${phoneSuffix}`,
      showPhone: true,
      showWhatsapp: true,
      email: `demo-${idx + 1}@example.invalid`,
      addressText: `Shop ${idx + 1}, Sample Complex, ${seed.loc}`,
      landmark: `Near Demo Landmark ${idx + 1}`,
      locality: seed.loc,
      city: "Vasai-Virar",
      lat: seed.lat,
      lng: seed.lng,
      hours: createPresetHours(seed.hoursMode ?? "mon_sat_9_8"),
      is24h: seed.hoursMode === "24h",
      languages: seed.langs,
      tags: seed.tags,
      halalVerified: Boolean(seed.halalVerified),
      photos: [],
      status,
      rejectionReason: seed.rejectionReason,
      verifiedAt: seed.verified ? isoDaysAgo(10 + (idx % 20)) : undefined,
      verifiedBy: seed.verified ? MOCK_USER_IDS.moderator : undefined,
      avgRating: 0,
      reviewCount: 0,
      isDemo: true,
      deletedAt: null,
      createdAt: isoDaysAgo(seed.daysAgo ?? idx + 3),
      updatedAt: isoDaysAgo(Math.max(1, (seed.daysAgo ?? idx + 3) - 1)),
    };
  });

  // Generate ~60 realistic, respectful fake reviews across live businesses
  const reviewTexts = [
    "Very polite, came on time, and explained the cost clearly before starting.",
    "Fair rates and neat work. Will gladly call again when needed.",
    "Calm, respectful service. Helpful for elders in our building.",
    "Quick response on WhatsApp and transparent about parts needed.",
    "Clean shop and trustworthy quality. Recommended by our neighbours.",
    "Good experience overall, arrived slightly late due to rain but finished well.",
    "Honest advice and did not push unnecessary repairs.",
    "Always consistent quality for our family orders.",
  ];
  const reviews: Review[] = [];
  let revIdx = 1;
  for (let i = 0; i < 30; i++) {
    const biz = businesses[i];
    if (!biz || biz.status !== "live") continue;
    const count = i < 10 ? 3 : 2;
    for (let j = 0; j < count && reviews.length < 60; j++) {
      const rating = (i + j) % 7 === 0 ? 4 : 5;
      reviews.push({
        id: `rev-${String(revIdx++).padStart(3, "0")}`,
        businessId: biz.id,
        userId: `reviewer-demo-${(revIdx % 12) + 1}`,
        userName: `Demo Neighbour ${(revIdx % 12) + 1}`,
        rating,
        body: reviewTexts[(i + j) % reviewTexts.length] ?? reviewTexts[0]!,
        ownerReply:
          j === 0 && i < 6
            ? "JazakAllah khair for your kind feedback. Glad we could help!"
            : undefined,
        ownerReplyAt: j === 0 && i < 6 ? isoDaysAgo(2) : undefined,
        status: "visible",
        reportCount: 0,
        isDemo: true,
        createdAt: isoDaysAgo(j * 4 + (i % 15)),
      });
    }
  }

  // Recompute business ratings from seeded reviews
  for (const biz of businesses) {
    const bizRevs = reviews.filter((r) => r.businessId === biz.id && r.status === "visible");
    biz.reviewCount = bizRevs.length;
    biz.avgRating =
      bizRevs.length > 0
        ? Math.round((bizRevs.reduce((acc, r) => acc + r.rating, 0) / bizRevs.length) * 10) / 10
        : 0;
  }

  const campaigns: Campaign[] = [
    {
      id: "camp-001",
      masjidId: "masjid-001",
      masjidName: "Demo Noor Masjid (Vasai West)",
      masjidVerified: true,
      organizerId: MOCK_USER_IDS.masjidAdmin,
      type: "general",
      charityCategory: "money",
      title: "Talib-e-Ilm Group Campaign",
      description:
        "Supporting deserving students with books, exam fees, and monthly scholarship assistance through the verified Talib-e-Ilm group. Direct to organizer UPI/bank — Taawun never handles money. (Demo contact: +91 90000 00301)",
      locality: "Vasai West",
      goalAmount: 150000,
      confirmedAmount: 84000,
      urgency: "normal",
      deadline: isoDaysFromNow(25),
      status: "live",
      coverUrl: createParcelIllustration("Talib-e-Ilm · Education Fund", "#CFE3F5", "#2B3A67"),
      donationInfoOverride: {
        upiId: "demo-talibeilm@example.upi",
        upiName: "Demo Talib-e-Ilm Group",
        cashContactName: "Demo Talib-e-Ilm Coordinator",
        cashContactPhone: "+91 90000 00301",
        cashContactWhatsapp: "+91 90000 00301",
        cashNote: "Demo collection desk after Jumu’ah and Maghrib.",
      },
      updates: [
        {
          id: "upd-001",
          campaignId: "camp-001",
          authorId: MOCK_USER_IDS.masjidAdmin,
          body: "First batch of 25 student book sets and term fee receipts distributed discreetly.",
          photoPaths: [createParcelIllustration("25 Student Kits Ready", "#CFE3F5", "#2B3A67")],
          createdAt: isoDaysAgo(4),
        },
      ],
      followerCount: 74,
      isDemo: true,
      createdAt: isoDaysAgo(14),
    },
    {
      id: "camp-002",
      masjidId: "masjid-001",
      masjidName: "Demo Noor Masjid (Vasai West)",
      masjidVerified: true,
      organizerId: MOCK_USER_IDS.masjidAdmin,
      type: "seasonal",
      charityCategory: "clothes",
      title: "Demo Person — Clothes Drive",
      description:
        "Collecting clean, wearable modest clothing, kids’ outfits, school uniforms, and light blankets for families across Vasai-Virar. Contact Demo Person (+91 90000 00302) to coordinate drop-off or pickup.",
      locality: "Vasai West",
      confirmedAmount: 18500,
      urgency: "normal",
      deadline: isoDaysFromNow(14),
      status: "live",
      coverUrl: createParcelIllustration("Clean Clothes & Blankets Drive", "#F9E3E6", "#9A4A5C"),
      donationInfoOverride: {
        cashContactName: "Demo Person (Clothes Drive)",
        cashContactPhone: "+91 90000 00302",
        cashContactWhatsapp: "+91 90000 00302",
        cashNote: "Drop-off open Sat–Sun, 10 AM – 6 PM (Demo collection point, Vasai West).",
      },
      updates: [
        {
          id: "upd-clothes-1",
          campaignId: "camp-002",
          authorId: MOCK_USER_IDS.masjidAdmin,
          body: "40 neatly sorted clothing bags prepared for discreet neighbourhood distribution.",
          photoPaths: [createParcelIllustration("40 Sorted Clothing Bags", "#F9E3E6", "#9A4A5C")],
          createdAt: isoDaysAgo(2),
        },
      ],
      followerCount: 41,
      isDemo: true,
      createdAt: isoDaysAgo(7),
    },
    {
      id: "camp-003",
      masjidId: "masjid-003",
      masjidName: "Demo Salaam Masjid (Nalasopara West)",
      masjidVerified: true,
      organizerId: MOCK_USER_IDS.masjidAdmin,
      type: "seasonal",
      charityCategory: "food_supply",
      title: "Demo Person — Food Supply Drive",
      description:
        "Monthly dry ration kits (rice, wheat flour, dal, cooking oil, sugar, and tea) coordinated by Demo Person (+91 90000 00303). Contribute dry goods directly or support kit costs via the masjid.",
      locality: "Nalasopara West",
      goalAmount: 120000,
      confirmedAmount: 78500,
      urgency: "urgent",
      deadline: isoDaysFromNow(10),
      status: "live",
      coverUrl: createParcelIllustration("Monthly Food Supply Packs", "#E4EFE6", "#35603F"),
      donationInfoOverride: {
        upiId: "demo-foodsupply@example.upi",
        upiName: "Demo Person Food Supply",
        cashContactName: "Demo Person (Food Supply)",
        cashContactPhone: "+91 90000 00303",
        cashContactWhatsapp: "+91 90000 00303",
        cashNote: "Accepting sealed dry ration packs daily after Asr.",
      },
      updates: [],
      followerCount: 59,
      isDemo: true,
      createdAt: isoDaysAgo(5),
    },
    {
      id: "camp-004",
      masjidId: "masjid-005",
      masjidName: "Demo Taqwa Masjid (Virar West)",
      masjidVerified: true,
      organizerId: MOCK_USER_IDS.masjidAdmin,
      type: "seasonal",
      charityCategory: "clothes",
      title: "Winter Blankets Drive — Virar",
      description:
        "Warm blankets and basic hygiene kits distributed to families in need and night shelters around Virar West.",
      locality: "Virar West",
      goalAmount: 50000,
      confirmedAmount: 50000,
      urgency: "normal",
      deadline: isoDaysAgo(5),
      status: "completed",
      coverUrl: createParcelIllustration("Drive Completed · JazakAllah", "#DDF1EA", "#1F5545"),
      updates: [
        {
          id: "upd-002",
          campaignId: "camp-004",
          authorId: MOCK_USER_IDS.masjidAdmin,
          body: "Alhamdulillah, all 200 blankets have been distributed. Thank you to every donor.",
          photoPaths: [createParcelIllustration("200 Blankets Delivered", "#DDF1EA", "#1F5545")],
          createdAt: isoDaysAgo(5),
        },
      ],
      followerCount: 52,
      isDemo: true,
      createdAt: isoDaysAgo(35),
    },
    {
      id: "camp-005",
      masjidId: "masjid-001",
      masjidName: "Demo Noor Masjid (Vasai West)",
      masjidVerified: true,
      organizerId: MOCK_USER_IDS.masjidAdmin,
      type: "general",
      charityCategory: "money",
      title: "Masjid General Sadqa Fund",
      description:
        "Ongoing discretionary fund used by the masjid committee for urgent neighbourhood needs, utility bills for elders, and emergency medicine.",
      locality: "Vasai West",
      confirmedAmount: 19400,
      urgency: "normal",
      status: "live",
      coverUrl: createParcelIllustration("General Sadqa Fund", "#F9E3E6", "#9A4A5C"),
      updates: [],
      followerCount: 34,
      isDemo: true,
      createdAt: isoDaysAgo(45),
    },
  ];

  const announcements: Announcement[] = [
    {
      id: "ann-001",
      masjidId: "masjid-001",
      masjidName: "Demo Noor Masjid (Vasai West)",
      authorId: MOCK_USER_IDS.masjidAdmin,
      type: "janaza",
      title: "Janaza Prayer Notice",
      deceasedName: "Demo Elder (Late)",
      body: "Namaz-e-Janaza will be offered after Zuhr prayer. Please keep the family in your duas.",
      placeText: "Demo Noor Masjid courtyard, Vasai West",
      locality: "Vasai West",
      lat: 19.3692,
      lng: 72.8185,
      eventAt: isoHoursFromNow(2),
      expiresAt: isoHoursFromNow(5), // live janaza + 3 hours after event!
      status: "live",
      isDemo: true,
      createdAt: isoHoursAgo(1),
    },
    {
      id: "ann-002",
      masjidId: "masjid-001",
      masjidName: "Demo Noor Masjid (Vasai West)",
      authorId: MOCK_USER_IDS.masjidAdmin,
      type: "event",
      title: "Weekly Tafseer Gathering (After Maghrib)",
      body: "A calm 30-minute reflection on Surah Al-Hujurat every Saturday after Maghrib. Families welcome.",
      placeText: "Main prayer hall",
      locality: "Vasai West",
      lat: 19.3692,
      lng: 72.8185,
      eventAt: isoDaysFromNow(2),
      expiresAt: isoDaysFromNow(3),
      status: "live",
      isDemo: true,
      createdAt: isoDaysAgo(1),
    },
    {
      id: "ann-003",
      masjidId: "masjid-003",
      masjidName: "Demo Salaam Masjid (Nalasopara West)",
      authorId: MOCK_USER_IDS.masjidAdmin,
      type: "general",
      title: "Fajr Jamaat Updated",
      body: "From this week, Fajr jamaat moves to 5:30 AM. Please plan accordingly.",
      locality: "Nalasopara West",
      lat: 19.4192,
      lng: 72.7988,
      expiresAt: isoDaysFromNow(7),
      status: "live",
      isDemo: true,
      createdAt: isoDaysAgo(2),
    },
    {
      id: "ann-004",
      masjidId: "masjid-002",
      masjidName: "Demo Rehmat Masjid (Vasai East)",
      authorId: MOCK_USER_IDS.masjidAdmin,
      type: "urgent",
      title: "Temporary Gate Closure for Wudu Repair",
      body: "Please use the side entrance on Thursday morning while the wudu taps are serviced.",
      locality: "Vasai East",
      lat: 19.386,
      lng: 72.8605,
      expiresAt: isoDaysFromNow(2),
      status: "live",
      isDemo: true,
      createdAt: isoHoursAgo(8),
    },
    {
      id: "ann-005",
      masjidId: "masjid-005",
      masjidName: "Demo Taqwa Masjid (Virar West)",
      authorId: MOCK_USER_IDS.masjidAdmin,
      type: "event",
      title: "Youth Career & Study Mentoring",
      body: "Sunday morning open Q&A with local teachers and professionals for 10th and 12th students.",
      placeText: "First floor classroom",
      locality: "Virar West",
      lat: 19.4578,
      lng: 72.804,
      eventAt: isoDaysFromNow(4),
      expiresAt: isoDaysFromNow(5),
      status: "live",
      isDemo: true,
      createdAt: isoDaysAgo(2),
    },
    {
      id: "ann-006",
      masjidId: "masjid-001",
      masjidName: "Demo Noor Masjid (Vasai West)",
      authorId: MOCK_USER_IDS.masjidAdmin,
      type: "general",
      title: "Volunteer Orientation This Friday",
      body: "New ration-delivery volunteers are invited to stay 15 minutes after Jumu’ah.",
      locality: "Vasai West",
      lat: 19.3692,
      lng: 72.8185,
      expiresAt: isoDaysFromNow(6),
      status: "live",
      isDemo: true,
      createdAt: isoDaysAgo(3),
    },
    {
      id: "ann-007",
      masjidId: "masjid-004",
      masjidName: "Demo Hijrah Masjid (Nalasopara East)",
      authorId: MOCK_USER_IDS.masjidAdmin,
      type: "general",
      title: "Ladies Quran Circle Resumes",
      body: "Weekly afternoon tajweed circle resumes on Tuesday at 3:00 PM.",
      locality: "Nalasopara East",
      lat: 19.422,
      lng: 72.8435,
      expiresAt: isoDaysFromNow(10),
      status: "live",
      isDemo: true,
      createdAt: isoDaysAgo(4),
    },
    {
      id: "ann-008",
      masjidId: "masjid-003",
      masjidName: "Demo Salaam Masjid (Nalasopara West)",
      authorId: MOCK_USER_IDS.masjidAdmin,
      type: "event",
      title: "Free Blood Pressure Checkup Camp",
      body: "Basic BP and sugar screening in cooperation with local volunteers this Sunday 8–11 AM.",
      locality: "Nalasopara West",
      lat: 19.4192,
      lng: 72.7988,
      eventAt: isoDaysFromNow(5),
      expiresAt: isoDaysFromNow(6),
      status: "live",
      isDemo: true,
      createdAt: isoDaysAgo(2),
    },
    {
      id: "ann-009",
      masjidId: "masjid-006",
      masjidName: "Demo Aman Masjid (Virar East)",
      authorId: MOCK_USER_IDS.masjidAdmin,
      type: "general",
      title: "Madrasa New Term Admissions",
      body: "Afternoon maktab enrolment is open for children ages 6 to 12.",
      locality: "Virar East",
      lat: 19.464,
      lng: 72.841,
      expiresAt: isoDaysFromNow(14),
      status: "live",
      isDemo: true,
      createdAt: isoDaysAgo(5),
    },
    {
      id: "ann-010",
      masjidId: "masjid-002",
      masjidName: "Demo Rehmat Masjid (Vasai East)",
      authorId: MOCK_USER_IDS.masjidAdmin,
      type: "general",
      title: "Parking Request During Jumu’ah",
      body: "Kindly park two-wheelers along the marked lane so emergency vehicles can pass freely.",
      locality: "Vasai East",
      lat: 19.386,
      lng: 72.8605,
      expiresAt: isoDaysFromNow(20),
      status: "live",
      isDemo: true,
      createdAt: isoDaysAgo(6),
    },
  ];

  // 8 Help requests spanning every status
  const helpStatuses: HelpRequest["status"][] = [
    "submitted",
    "under_verification",
    "verified",
    "being_helped",
    "fulfilled",
    "closed",
    "submitted",
    "verified",
  ];
  const needCats: HelpRequest["needCategory"][] = [
    "food_ration",
    "medical",
    "education_fees",
    "rent_utilities",
    "food_ration",
    "other",
    "medical",
    "marriage_assistance",
  ];
  const helpRequests: HelpRequest[] = helpStatuses.map((status, idx) => ({
    id: `help-${String(idx + 1).padStart(3, "0")}`,
    requesterId: idx < 2 ? MOCK_USER_IDS.demoUser : `user-help-demo-${idx + 1}`,
    requesterFirstName: `Family${idx + 1}`,
    createdById: idx < 2 ? MOCK_USER_IDS.demoUser : MOCK_USER_IDS.masjidAdmin,
    needCategory: needCats[idx] ?? "food_ration",
    householdSize: 2 + (idx % 5),
    description: `Demo private request #${idx + 1} (${status.replace("_", " ")}). Visible only to requester and assigned masjid.`,
    locality: ["Vasai West", "Vasai East", "Nalasopara West", "Virar West"][idx % 4] ?? "Vasai West",
    contactPhone: `+91 90000 004${String(idx + 1).padStart(2, "0")}`,
    assignedMasjidId: idx % 2 === 0 ? "masjid-001" : "masjid-003",
    assignedMasjidName: idx % 2 === 0 ? "Demo Noor Masjid (Vasai West)" : "Demo Salaam Masjid (Nalasopara West)",
    consentAt: isoDaysAgo(idx + 1),
    status,
    verifiedBy: ["verified", "being_helped", "fulfilled", "closed"].includes(status)
      ? MOCK_USER_IDS.masjidAdmin
      : undefined,
    notes: [
      {
        id: `hnote-${idx + 1}`,
        requestId: `help-${String(idx + 1).padStart(3, "0")}`,
        authorId: MOCK_USER_IDS.masjidAdmin,
        authorRole: "masjid_admin",
        body: "Received with care. Committee will reach out discreetly.",
        createdAt: isoDaysAgo(idx),
      },
    ],
    withdrawnAt: null,
    isDemo: true,
    createdAt: isoDaysAgo(idx + 2),
    updatedAt: isoDaysAgo(idx),
  }));

  const volunteers: Volunteer[] = [
    {
      id: "vol-001",
      userId: MOCK_USER_IDS.volunteer,
      userName: "Demo Volunteer",
      skills: ["deliver_food", "transport"],
      areas: ["Vasai West", "Nalasopara West"],
      availability: { days: ["sat", "sun"], slots: ["morning", "afternoon"] },
      hasVehicle: true,
      phone: "+91 90000 00103",
      status: "verified",
      verifiedByMasjidId: "masjid-001",
      verifiedByMasjidName: "Demo Noor Masjid (Vasai West)",
      paused: false,
      isDemo: true,
      createdAt: isoDaysAgo(25),
    },
    ...Array.from({ length: 5 }, (_, i): Volunteer => ({
      id: `vol-00${i + 2}`,
      userId: `user-vol-seed-${i + 2}`,
      userName: `Demo Helper ${i + 2}`,
      skills: i % 2 === 0 ? ["deliver_food"] : ["teaching", "medical_help"],
      areas: [["Vasai East", "Nalasopara East", "Virar West", "Virar East", "Vasai West"][i] ?? "Vasai West"],
      availability: { days: ["fri", "sat"], slots: ["evening"] },
      hasVehicle: i % 2 === 0,
      phone: `+91 90000 0050${i + 2}`,
      status: i === 4 ? "pending" : "verified",
      verifiedByMasjidId: "masjid-001",
      verifiedByMasjidName: "Demo Noor Masjid (Vasai West)",
      paused: i === 3,
      isDemo: true,
      createdAt: isoDaysAgo(20 - i * 2),
    })),
  ];

  const tasks: VolunteerTask[] = [
    {
      id: "task-001",
      masjidId: "masjid-001",
      masjidName: "Demo Noor Masjid (Vasai West)",
      volunteerId: "vol-001",
      helpRequestId: "help-003",
      campaignId: "camp-001",
      title: "Deliver monthly ration pack",
      recipientFirstName: "Family3",
      locality: "Vasai West",
      needCategory: "food_ration",
      contactMethod: "Call masjid desk (+91 90000 00201)",
      status: "assigned",
      dueAt: isoDaysFromNow(2),
      isDemo: true,
      createdAt: isoDaysAgo(1),
    },
    {
      id: "task-002",
      masjidId: "masjid-001",
      masjidName: "Demo Noor Masjid (Vasai West)",
      volunteerId: "vol-001",
      campaignId: "camp-001",
      title: "Pick up rice sacks from wholesale store",
      locality: "Vasai East",
      contactMethod: "WhatsApp masjid office",
      status: "accepted",
      dueAt: isoDaysFromNow(1),
      isDemo: true,
      createdAt: isoDaysAgo(2),
    },
    {
      id: "task-003",
      masjidId: "masjid-001",
      masjidName: "Demo Noor Masjid (Vasai West)",
      volunteerId: "vol-001",
      title: "Deliver medicine pack (completed)",
      recipientFirstName: "Family5",
      locality: "Nalasopara West",
      needCategory: "medical",
      contactMethod: "Call masjid desk",
      status: "done",
      proofPath: createParcelIllustration("Medicine Pack Delivered", "#E4EFE6", "#35603F"),
      isDemo: true,
      createdAt: isoDaysAgo(6),
    },
  ];

  const pledges: Pledge[] = [
    {
      id: "plg-001",
      campaignId: "camp-001",
      campaignTitle: "Monthly Ration Packs — Vasai West",
      masjidId: "masjid-001",
      masjidName: "Demo Noor Masjid (Vasai West)",
      donorId: MOCK_USER_IDS.demoUser,
      donorName: "Demo Neighbour",
      amount: 2500,
      mode: "upi",
      isAnonymous: false,
      note: "For 2 ration packs",
      status: "reported",
      isDemo: true,
      createdAt: isoHoursAgo(6),
    },
    {
      id: "plg-002",
      campaignId: "camp-001",
      campaignTitle: "Monthly Ration Packs — Vasai West",
      masjidId: "masjid-001",
      masjidName: "Demo Noor Masjid (Vasai West)",
      donorId: "donor-demo-2",
      donorName: "Anonymous",
      amount: 5000,
      mode: "bank",
      isAnonymous: true,
      status: "confirmed",
      confirmedBy: MOCK_USER_IDS.masjidAdmin,
      confirmedAt: isoDaysAgo(2),
      isDemo: true,
      createdAt: isoDaysAgo(3),
    },
  ];

  const masjidClaims: MasjidClaim[] = [
    {
      id: "claim-001",
      masjidId: "masjid-004",
      masjidName: "Demo Hijrah Masjid (Nalasopara East)",
      userId: MOCK_USER_IDS.demoUser,
      userName: "Demo Committee Secretary",
      roleTitle: "Secretary",
      phone: "+91 90000 00601",
      note: "Managing jamaat updates and announcements for our locality.",
      status: "pending",
      createdAt: isoDaysAgo(2),
    },
  ];

  const reports: Report[] = [
    {
      id: "rep-001",
      reporterId: MOCK_USER_IDS.demoUser,
      targetType: "business",
      targetId: "biz-040",
      targetTitle: "Demo Old Corner Repairs (Suspended)",
      reason: "Wrong phone number",
      note: "Number did not connect during testing.",
      status: "open",
      createdAt: isoDaysAgo(1),
    },
  ];

  const notifications: AppNotification[] = [
    {
      id: "notif-001",
      userId: MOCK_USER_IDS.demoUser,
      title: "Janaza Notice · Vasai West",
      body: "Inna lillahi wa inna ilayhi raji’un — Demo Noor Masjid courtyard after Zuhr.",
      type: "janaza",
      href: "/masjid/announcements",
      read: false,
      createdAt: isoHoursAgo(1),
    },
    {
      id: "notif-002",
      userId: MOCK_USER_IDS.demoUser,
      title: "Campaign Update",
      body: "First batch of 35 ration packs delivered in Vasai West.",
      type: "campaign",
      href: "/charity/campaigns/camp-001",
      read: false,
      createdAt: isoDaysAgo(4),
    },
  ];

  return {
    version: 1,
    currentUserId: MOCK_USER_IDS.demoUser,
    currentRole: "user",
    profiles,
    categories: SEED_CATEGORIES,
    businesses,
    reviews,
    favorites: {
      [MOCK_USER_IDS.demoUser]: ["biz-001", "biz-007", "biz-013"],
    },
    follows: [
      {
        userId: MOCK_USER_IDS.demoUser,
        targetType: "masjid",
        targetId: "masjid-001",
        createdAt: isoDaysAgo(20),
      },
      {
        userId: MOCK_USER_IDS.demoUser,
        targetType: "campaign",
        targetId: "camp-001",
        createdAt: isoDaysAgo(10),
      },
    ],
    blocks: [],
    reports,
    masjids,
    masjidClaims,
    announcements,
    campaigns,
    pledges,
    helpRequests,
    volunteers,
    tasks,
    notifications,
    autoApproveSubmissions: false,
  };
}
