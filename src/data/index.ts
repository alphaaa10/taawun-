import type { TaawunRepositories } from "./repositories";
import { createMockRepositories } from "./mock/repositories";

let cachedRepos: TaawunRepositories | null = null;

export function getRepositories(): TaawunRepositories {
  if (cachedRepos) return cachedRepos;

  const source = process.env.NEXT_PUBLIC_DATA_SOURCE ?? "mock";
  if (source === "supabase") {
    // Phase 2 will wire Supabase repositories here when the owner replies "Supabase ready".
    throw new Error(
      "Supabase data source is wired in Phase 2. Set NEXT_PUBLIC_DATA_SOURCE=mock for Phase 1.",
    );
  }

  cachedRepos = createMockRepositories();
  return cachedRepos;
}

export const repos = getRepositories();
