import React, { useCallback, useEffect, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { getCandidateBasePath } from "@/lib/candidateSlug";
import {
  pickBestCandidateProfile,
  isProfileComplete,
  isDetailsStepComplete,
} from "@/lib/candidateProfile";

export default function Onboarding() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const userId = user?.id;

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError("");
    try {
      const records = await base44.entities.CandidateProfile.filter({ created_by_id: userId });
      const existing = pickBestCandidateProfile(records);
      if (isProfileComplete(existing)) {
        if (!existing.onboarding_complete) {
          await base44.entities.CandidateProfile.update(existing.id, { onboarding_complete: true }).catch(() => {});
        }
        navigate(getCandidateBasePath(user, existing), { replace: true });
        return;
      }
      const record =
        existing ||
        (await base44.entities.CandidateProfile.create({
          created_by_id: userId,
          email: user.email,
          phone: localStorage.getItem("hru_signup_phone") || "",
          full_name: user.full_name || "",
        }));
      setProfile(record);

      // If details + CV are already saved and user landed at /onboarding or /onboarding/details, jump cleanly to video step if unfinished
      if (
        (location.pathname === "/onboarding" || location.pathname === "/onboarding/") &&
        isDetailsStepComplete(record) &&
        !record.intro_video_uri
      ) {
        navigate("/onboarding/video", { replace: true });
      }
    } catch (err) {
      console.warn("Error loading onboarding profile:", err);
      setError(err?.message || "Unable to load your profile. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async (patch) => {
    const updated = await base44.entities.CandidateProfile.update(profile.id, patch);
    setProfile(updated);
    return updated;
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-muted border-t-primary" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6 text-center">
        <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 space-y-4">
          <p className="font-heading text-lg font-bold text-foreground">Couldn't load onboarding</p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {error || "Your profile record could not be initialized."}
          </p>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={load}
              className="h-10 w-full rounded-xl brand-gradient text-xs font-bold text-white cursor-pointer"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={() => logout(false)}
              className="h-10 w-full rounded-xl border border-border bg-muted/40 text-xs font-semibold text-foreground/80 cursor-pointer"
            >
              Sign out &amp; switch account
            </button>
            <Link to="/landing" className="text-xs text-muted-foreground hover:text-foreground pt-1">
              Back to home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <Outlet context={{ profile, save, setProfile, user }} />;
}
