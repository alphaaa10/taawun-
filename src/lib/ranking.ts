import { APP_CONFIG } from "@/config/app";
import type {
  Business,
  BusinessSearchParams,
  BusinessWithDistance,
  Category,
} from "@/domain/types";
import { haversineDistanceKm } from "./geo";
import { evaluateOpenNow } from "./hours";

export function bayesianRatingScore(avgRating: number, reviewCount: number): number {
  const m = APP_CONFIG.bayesianPriorCount;
  const C = APP_CONFIG.bayesianPriorMean;
  const bayesian = (reviewCount * avgRating + m * C) / (reviewCount + m);
  return Math.max(0, Math.min(1, bayesian / 5));
}

function trigramSet(str: string): Set<string> {
  const padded = `  ${str.toLowerCase().trim()} `;
  const set = new Set<string>();
  for (let i = 0; i <= padded.length - 3; i++) {
    set.add(padded.slice(i, i + 3));
  }
  return set;
}

function trigramSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;
  const setA = trigramSet(a);
  const setB = trigramSet(b);
  let overlap = 0;
  for (const g of setA) {
    if (setB.has(g)) overlap++;
  }
  const denom = Math.max(1, setA.size + setB.size - overlap);
  return overlap / denom;
}

export function computeTextMatchScore(
  business: Business,
  query: string,
  categoriesById: Map<string, Category>,
): number {
  const q = query.trim().toLowerCase();
  if (!q) return 0.5;

  const tokens = q.split(/\s+/).filter(Boolean);
  const nameLower = business.name.toLowerCase();
  const descLower = business.description.toLowerCase();
  const localityLower = business.locality.toLowerCase();
  const tagText = business.tags.join(" ").toLowerCase();

  const catTerms: string[] = [];
  for (const cid of business.categoryIds) {
    const cat = categoriesById.get(cid);
    if (!cat) continue;
    catTerms.push(cat.name.toLowerCase(), cat.slug.toLowerCase());
    catTerms.push(...cat.synonyms.map((s) => s.toLowerCase()));
    catTerms.push(...cat.subcategories.map((s) => s.toLowerCase()));
  }
  const catJoined = catTerms.join(" ");

  if (nameLower === q) return 1;
  if (nameLower.includes(q)) return 0.95;

  let hits = 0;
  for (const token of tokens) {
    if (nameLower.includes(token)) {
      hits += 1;
    } else if (catJoined.includes(token)) {
      hits += 0.9;
    } else if (descLower.includes(token) || localityLower.includes(token) || tagText.includes(token)) {
      hits += 0.6;
    } else {
      // Fuzzy typo tolerance via trigram similarity (mirrors Postgres pg_trgm)
      const bestCatSim = catTerms.reduce((max, term) => Math.max(max, trigramSimilarity(token, term)), 0);
      const nameWords = nameLower.split(/\s+/);
      const bestNameSim = nameWords.reduce((max, w) => Math.max(max, trigramSimilarity(token, w)), 0);
      const bestSim = Math.max(bestCatSim, bestNameSim);
      if (bestSim >= 0.3) {
        hits += 0.75 * bestSim;
      }
    }
  }

  return Math.min(1, hits / Math.max(1, tokens.length));
}

export function computeBusinessRankingScore(
  textMatch: number,
  distanceKm: number,
  maxRadiusKm: number,
  avgRating: number,
  reviewCount: number,
  isVerified: boolean,
): number {
  const w = APP_CONFIG.rankingWeights;
  const radius = Math.max(1, maxRadiusKm);
  const proximity = Math.max(0, 1 - distanceKm / radius);
  const rating = bayesianRatingScore(avgRating, reviewCount);
  const verified = isVerified ? 1 : 0;

  return (
    w.textMatch * textMatch +
    w.proximity * proximity +
    w.rating * rating +
    w.verified * verified
  );
}

export function searchAndRankBusinesses(
  businesses: Business[],
  categories: Category[],
  params: BusinessSearchParams,
  now: Date = new Date(),
): { items: BusinessWithDistance[]; total: number } {
  const categoriesById = new Map(categories.map((c) => [c.id, c]));
  const radiusKm = params.radiusKm ?? 10;
  const query = (params.query ?? "").trim();

  const candidates: BusinessWithDistance[] = [];

  for (const biz of businesses) {
    if (biz.status !== "live" || biz.deletedAt) continue;

    if (params.categoryIds && params.categoryIds.length > 0) {
      const hasMatch = biz.categoryIds.some((id) => params.categoryIds!.includes(id));
      if (!hasMatch) continue;
    }

    if (params.verifiedOnly && !biz.verifiedAt) continue;
    if (params.minRating && biz.avgRating < params.minRating) continue;

    if (params.languages && params.languages.length > 0) {
      const hasLang = params.languages.some((l) => biz.languages.includes(l));
      if (!hasLang) continue;
    }

    if (params.tags && params.tags.length > 0) {
      const hasTag = params.tags.every((t) => biz.tags.includes(t));
      if (!hasTag) continue;
    }

    const distanceKm = haversineDistanceKm(params.lat, params.lng, biz.lat, biz.lng);
    if (radiusKm > 0 && distanceKm > radiusKm) continue;

    const openState = evaluateOpenNow(biz.hours, now);
    if (params.openNow && !openState.isOpen) continue;

    const textMatch = computeTextMatchScore(biz, query, categoriesById);
    if (query.length > 0 && textMatch < 0.25) continue;

    const score = computeBusinessRankingScore(
      textMatch,
      distanceKm,
      radiusKm,
      biz.avgRating,
      biz.reviewCount,
      Boolean(biz.verifiedAt),
    );

    candidates.push({
      ...biz,
      distanceKm,
      isOpenNow: openState.isOpen,
      closesSoon: openState.closesSoon,
      statusLabel: openState.statusLabel,
      score,
    });
  }

  const sort = params.sort ?? (query ? "relevance" : "nearest");
  candidates.sort((a, b) => {
    if (sort === "nearest") return a.distanceKm - b.distanceKm;
    if (sort === "top_rated") {
      return (
        bayesianRatingScore(b.avgRating, b.reviewCount) -
        bayesianRatingScore(a.avgRating, a.reviewCount)
      );
    }
    if (sort === "newest") {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
    return b.score - a.score;
  });

  const total = candidates.length;
  const offset = params.offset ?? 0;
  const limit = params.limit ?? 20;
  return { items: candidates.slice(offset, offset + limit), total };
}
