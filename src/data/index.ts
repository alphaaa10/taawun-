import type { TaawunRepositories } from "./repositories";
import { createMockRepositories } from "./mock/repositories";
import { hasSupabaseEnv } from "./supabase/client";
import { createSupabaseRepositories } from "./supabase/repositories";

let cachedRepos: TaawunRepositories | null = null;

export function getActiveDataSource(): "mock" | "supabase" {
  const explicit = process.env.NEXT_PUBLIC_DATA_SOURCE;
  if (explicit === "mock") return "mock";
  if (explicit === "supabase" && hasSupabaseEnv()) return "supabase";
  if (hasSupabaseEnv()) return "supabase";
  return "mock";
}

export function getRepositories(): TaawunRepositories {
  if (cachedRepos) return cachedRepos;

  const source = getActiveDataSource();
  cachedRepos =
    source === "supabase" ? createSupabaseRepositories() : createMockRepositories();
  return cachedRepos;
}

export const repos = getRepositories();
