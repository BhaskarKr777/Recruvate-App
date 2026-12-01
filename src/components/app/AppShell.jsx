import React, { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useParams } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { AppContext } from "@/lib/appContext";
import { buildCandidateSlug } from "@/lib/candidateSlug";
import { pickBestCandidateProfile, isProfileComplete } from "@/lib/candidateProfile";
import BrandMark from "@/components/brand/BrandMark";
import BottomNav from "@/components/app/BottomNav";
import NotificationBell from "@/components/app/NotificationBell";
import OpenJobs from "@/pages/OpenJobs";
import ProcessBar from "@/pages/ProcessBar";
import Profile from "@/pages/Profile";
import PageNotFound from "@/lib/PageNotFound";

const TABS = [
  { key: "jobs", suffix: "", component: OpenJobs },
  { key: "process", suffix: "/process", component: ProcessBar },
  { key: "profile", suffix: "/profile", component: Profile },
];

export default function AppShell() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const location = useLocation();
  const { candidateSlug } = useParams();

  const loadProfile = async () => {
    if (!user) {
      setLoading(false);
      return null;
    }
    try {
      const records = await base44.entities.CandidateProfile.filter({ created_by_id: user.id });
      const best = pickBestCandidateProfile(records);
      if (best && !best.onboarding_complete && isProfileComplete(best)) {
        try {
          const synced = await base44.entities.CandidateProfile.update(best.id, { onboarding_complete: true });
          setProfile(synced);
          return synced;
        } catch {}
      }
      setProfile(best);
      return best;
    } catch (err) {
      console.warn("Error loading profile:", err);
      return null;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, [user?.id]);

  if (typeof candidateSlug !== "string" || !candidateSlug.startsWith("profile-")) {
    return <PageNotFound />;
  }

  if (loading) {
    return (
      <div className="flex h-[100dvh] items-center justify-center bg-background">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-muted border-t-primary" />
      </div>
    );
  }

  if (!isProfileComplete(profile)) {
    return <Navigate to="/onboarding" replace />;
  }

  const canonicalSlug = buildCandidateSlug(user, profile);
  const basePath = `/${canonicalSlug}`;
  const currentSubPath = location.pathname.slice(`/${candidateSlug}`.length) || "";

  if (candidateSlug !== canonicalSlug) {
    return <Navigate to={`${basePath}${currentSubPath}`} replace />;
  }

  return (
    <AppContext.Provider value={{ profile, setProfile, reloadProfile: loadProfile, user, basePath }}>
      <div className="flex h-[100dvh] flex-col bg-background">
        <header
          className="z-30 bg-background/85 backdrop-blur-xl border-b border-white/[0.08] transition-all"
          style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
        >
          <div className="mx-auto flex w-full max-w-md items-center justify-between px-5 py-3">
            <Link to="/landing">
              <BrandMark size="sm" />
            </Link>
            <div className="flex items-center gap-2">
              <NotificationBell user={user} />
            </div>
          </div>
        </header>

        <main className="relative mx-auto w-full max-w-md flex-1 overflow-hidden">
          {TABS.map(({ key, suffix, component: Page }) => {
            const tabPath = `${basePath}${suffix}`;
            const active =
              suffix === ""
                ? location.pathname === basePath || location.pathname === `${basePath}/`
                : location.pathname === tabPath;
            return (
              <div
                key={key}
                className={active ? "absolute inset-0 overflow-y-auto px-5 pb-32 pt-4" : "hidden"}
              >
                <Page />
              </div>
            );
          })}
        </main>

        <BottomNav basePath={basePath} />
      </div>
    </AppContext.Provider>
  );
}
