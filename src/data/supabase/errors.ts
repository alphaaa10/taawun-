export function translateSupabaseError(err: unknown): string {
  const msg =
    err && typeof err === "object" && "message" in err
      ? String((err as { message?: unknown }).message ?? "")
      : String(err ?? "");

  const lower = msg.toLowerCase();
  if (lower.includes("failed to fetch") || lower.includes("network")) {
    return "You appear to be offline. Showing what we saved.";
  }
  if (lower.includes("row-level security") || lower.includes("permission denied")) {
    return "You don’t have permission for this action.";
  }
  if (lower.includes("duplicate key") || lower.includes("unique constraint")) {
    return "This entry already exists.";
  }
  if (lower.includes("jwt expired") || lower.includes("not authenticated")) {
    return "Please sign in again to continue.";
  }
  if (lower.includes("rate limit") || lower.includes("daily review limit")) {
    return "Please slow down and try again in a moment.";
  }
  if (lower.includes("cannot review your own")) {
    return "You cannot review your own business.";
  }
  if (lower.includes("only a super admin")) {
    return "Only a super admin can change user roles.";
  }
  return msg || "Something didn’t load. Tap to try again.";
}

function isTransientError(err: unknown): boolean {
  const msg =
    err && typeof err === "object" && "message" in err
      ? String((err as { message?: unknown }).message ?? "").toLowerCase()
      : "";
  return (
    msg.includes("failed to fetch") ||
    msg.includes("timeout") ||
    msg.includes("503") ||
    msg.includes("502") ||
    msg.includes("504") ||
    msg.includes("network")
  );
}

export async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (attempt === maxAttempts || !isTransientError(err)) {
        throw new Error(translateSupabaseError(err));
      }
      const backoffMs = 250 * Math.pow(2, attempt - 1);
      await new Promise((r) => setTimeout(r, backoffMs));
    }
  }
  throw new Error(translateSupabaseError(lastErr));
}
