/**
 * Resolves the best available CV URL and filename for an application,
 * checking `resume_url`, `cv_url`, and any matched candidate profile.
 */
export function resolveAppResume(app) {
  const rawUrl =
    (app?.resume_url && app.resume_url !== "#" && app.resume_url) ||
    (app?.cv_url && app.cv_url !== "#" && app.cv_url) ||
    "";

  const rawName = app?.resume_name || "";
  let derivedName = rawName;

  if (!derivedName && rawUrl) {
    try {
      const cleanPath = rawUrl.split("?")[0];
      const segment = cleanPath.split("/").pop() || "";
      derivedName = decodeURIComponent(segment.replace(/^\d+-/, "")) || "Candidate_CV.pdf";
    } catch {
      derivedName = "Candidate_CV.pdf";
    }
  }

  return {
    url: rawUrl,
    name: derivedName || "No CV uploaded",
    hasFile: Boolean(rawUrl),
  };
}

/**
 * Enriches application records with data from `candidate_profiles` so that
 * real CVs, emails, phones, locations, and intro videos uploaded during onboarding
 * are always visible to HR across Mobile, Web Portal, and Talent Workspace.
 */
export function enrichApplicationsWithProfiles(apps = [], profiles = []) {
  const byOwnerId = new Map();
  const byEmail = new Map();
  const byName = new Map();

  for (const p of profiles || []) {
    if (!p) continue;
    if (p.created_by_id) byOwnerId.set(p.created_by_id, p);
    if (p.email) byEmail.set(String(p.email).trim().toLowerCase(), p);
    if (p.full_name) byName.set(String(p.full_name).trim().toLowerCase(), p);
  }

  return (apps || []).map((app) => {
    if (!app) return app;
    const matchedProfile =
      (app.created_by_id && byOwnerId.get(app.created_by_id)) ||
      (app.candidate_email && byEmail.get(String(app.candidate_email).trim().toLowerCase())) ||
      (app.candidate_name && byName.get(String(app.candidate_name).trim().toLowerCase())) ||
      null;

    const resumeUrl =
      (app.resume_url && app.resume_url !== "#" ? app.resume_url : "") ||
      (app.cv_url && app.cv_url !== "#" ? app.cv_url : "") ||
      matchedProfile?.resume_file_uri ||
      "";

    const resumeName =
      app.resume_name ||
      matchedProfile?.resume_file_name ||
      (resumeUrl ? resolveAppResume({ resume_url: resumeUrl }).name : "");

    const videoUrl =
      app.video_url ||
      app.video_pitch_url ||
      matchedProfile?.intro_video_uri ||
      "";

    return {
      ...app,
      candidate_email: app.candidate_email || matchedProfile?.email || "",
      candidate_phone: app.candidate_phone || matchedProfile?.phone || "",
      department: app.department || matchedProfile?.department || "",
      preferred_location: app.preferred_location || matchedProfile?.location || "",
      location: app.location || matchedProfile?.location || "",
      resume_url: resumeUrl,
      cv_url: resumeUrl || app.cv_url || "",
      resume_name: resumeName,
      video_url: videoUrl,
      video_pitch_url: app.video_pitch_url || videoUrl,
    };
  });
}
