export function isProfileComplete(profile) {
  if (!profile) return false;
  if (profile.onboarding_complete) return true;
  return Boolean(
    profile.full_name &&
      profile.department &&
      profile.location &&
      profile.resume_file_uri &&
      profile.intro_video_uri
  );
}

export function isDetailsStepComplete(profile) {
  if (!profile) return false;
  return Boolean(
    profile.full_name &&
      profile.department &&
      profile.location &&
      profile.resume_file_uri
  );
}

/**
 * Selects the most complete CandidateProfile row when multiple rows exist for
 * the same user (e.g. from earlier double-creates), preventing completed users
 * from being bounced back into onboarding.
 */
export function pickBestCandidateProfile(records = []) {
  if (!Array.isArray(records) || records.length === 0) return null;

  const score = (p) => {
    if (!p) return -1;
    let s = 0;
    if (p.onboarding_complete) s += 100;
    if (p.intro_video_uri) s += 30;
    if (p.resume_file_uri) s += 20;
    if (p.department) s += 5;
    if (p.location) s += 5;
    if (p.full_name) s += 5;
    if (p.linkedin || p.instagram || p.facebook || p.threads) s += 2;
    return s;
  };

  return [...records].sort((a, b) => score(b) - score(a))[0] || null;
}
