/**
 * Deterministic 32-bit FNV-1a hash over the full input string
 * to prevent truncation collisions on long names/emails.
 */
function hashString(input) {
  let hash = 0x811c9dc5;
  const str = String(input || "");
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Generates a clean 6-digit numeric ID (100000–999999) tied to the user's unique identity.
 */
export function getCandidateNumericId(user, profile) {
  if (user?.numeric_id && /^\d{4,}$/.test(String(user.numeric_id))) {
    return String(user.numeric_id);
  }
  if (profile?.numeric_id && /^\d{4,}$/.test(String(profile.numeric_id))) {
    return String(profile.numeric_id);
  }

  const seed =
    [user?.id, user?.email?.toLowerCase(), profile?.created_by_id, profile?.id]
      .filter(Boolean)
      .join("|") || "candidate-demo";

  const code = 100000 + (hashString(seed) % 900000);
  return String(code);
}

/**
 * Builds a deterministic, URL-safe candidate workspace slug in the format:
 * `profile-<username>-<idnumber>`
 *
 * Example: `profile-palak-priya-482910`
 */
export function buildCandidateSlug(user, profile) {
  const rawName =
    profile?.full_name ||
    user?.full_name ||
    (user?.email ? user.email.split("@")[0] : "") ||
    "candidate";

  const username =
    rawName
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 28) || "candidate";

  const idNumber = getCandidateNumericId(user, profile);
  return `profile-${username}-${idNumber}`;
}

export function getCandidateBasePath(user, profile) {
  return `/${buildCandidateSlug(user, profile)}`;
}

export function isCandidateWorkspaceSlug(slug) {
  return typeof slug === "string" && /^profile-[a-z0-9-]+-\d{4,}$/i.test(slug);
}
