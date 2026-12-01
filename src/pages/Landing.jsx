import React, { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { 
  Briefcase, 
  Building2, 
  Clock, 
  Sparkles, 
  Video, 
  ShieldCheck, 
  ChevronRight,
  Zap
} from "lucide-react";
import BrandMark from "@/components/brand/BrandMark";
import { useAuth } from "@/lib/AuthContext";
import { getCandidateBasePath } from "@/lib/candidateSlug";

export default function Landing() {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated || !user) return;
    let pendingTarget = null;
    try {
      pendingTarget = sessionStorage.getItem("recruvate_oauth_return");
    } catch {}

    const hasOAuthCallback =
      Boolean(pendingTarget) ||
      window.location.hash.includes("access_token") ||
      window.location.search.includes("code=");

    if (hasOAuthCallback) {
      try {
        sessionStorage.removeItem("recruvate_oauth_return");
      } catch {}
      const dest =
        pendingTarget && pendingTarget !== "/"
          ? pendingTarget
          : user.role === "employer"
          ? "/employer/dashboard"
          : getCandidateBasePath(user);
      navigate(dest, { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const candidateTarget =
    isAuthenticated && user && user.role !== "employer"
      ? getCandidateBasePath(user)
      : "/login";
  return (
    <div className="relative flex min-h-screen flex-col bg-background text-foreground pb-12 selection:bg-primary/20 overflow-hidden">
      {/* Soft Ambient Radial Background Glow (App Aura) */}
      <div 
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-72 w-72 rounded-full bg-primary/12 blur-3xl -z-10" 
        aria-hidden="true" 
      />

      {/* Frosted App Header with Modern Hairline Border */}
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-xl border-b border-white/[0.08] px-5 py-3.5 transition-all">
        <div className="flex items-center justify-between">
          <BrandMark size="sm" />
          <div className="flex items-center gap-1.5 rounded-full bg-primary/15 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-primary shadow-xs">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
            </span>
            <span>48h Clock</span>
          </div>
        </div>
      </header>

      {/* Main Mobile App Body */}
      <main className="flex-1 px-5 pt-6 space-y-6">
        {/* App Hero with Staggered Entrance */}
        <section className="space-y-3 animate-in fade-in slide-in-from-bottom-3 duration-300">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-[11px] font-semibold text-primary">
            <Zap className="h-3 w-3 fill-primary text-primary" />
            <span>A Recruvate Spotlight Series</span>
          </div>

          <h1 className="font-heading text-3xl font-black leading-tight tracking-tight text-foreground">
            Careers with <br />
            <span className="text-primary">a human voice.</span>
          </h1>

          <p className="text-sm font-normal leading-relaxed text-foreground/75">
            Skip the silent rejections. Match with top companies using a 1-minute video pitch and a guaranteed 48-hour response clock.
          </p>
        </section>

        {/* Persona Selectors (Candidate vs Employer) - Borderless App Cards */}
        <section className="space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-400">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80 px-0.5">
            Choose Your Experience
          </p>

          {/* Job Seeker Card */}
          <Link
            to={candidateTarget}
            className="group block rounded-2xl bg-card/85 hover:bg-card p-4 transition-all duration-200 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.35)] active:scale-[0.98] select-none"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary transition-transform duration-200 group-hover:scale-105">
                  <Briefcase className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-heading text-base font-semibold text-foreground group-hover:text-primary transition-colors">
                    I'm Looking for a Job
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5 font-normal">
                    Browse roles &amp; submit 60s video pitch
                  </p>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-muted-foreground/60 group-hover:text-primary group-hover:translate-x-1 transition-all duration-200" />
            </div>
          </Link>

          {/* Employer / HR Card */}
          <Link
            to="/employer/login"
            className="group block rounded-2xl bg-card/85 hover:bg-card p-4 transition-all duration-200 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.35)] active:scale-[0.98] select-none"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary transition-transform duration-200 group-hover:scale-105">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-heading text-base font-semibold text-foreground group-hover:text-primary transition-colors">
                      I'm Hiring Talent
                    </h3>
                    <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-primary">
                      HR Mode
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5 font-normal">
                    Post vacancies &amp; review applicant pitches
                  </p>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-muted-foreground/60 group-hover:text-primary group-hover:translate-x-1 transition-all duration-200" />
            </div>
          </Link>
        </section>

        {/* Mobile Feature Highlights - Borderless Soft Elevation */}
        <section className="space-y-3 animate-in fade-in slide-in-from-bottom-5 duration-500">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80 px-0.5">
            Why Recruvate Works
          </p>

          <div className="space-y-2.5">
            <div className="flex items-start gap-3 rounded-2xl bg-card/60 hover:bg-card/80 p-3.5 shadow-[0_2px_14px_-2px_rgba(0,0,0,0.25)] transition-all duration-200">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-500/12 text-rose-400">
                <Video className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-foreground">60-Second Video Pitch</h4>
                <p className="text-[11px] text-muted-foreground leading-relaxed mt-0.5 font-normal">
                  Introduce yourself with personality before the resume even gets scanned.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl bg-card/60 hover:bg-card/80 p-3.5 shadow-[0_2px_14px_-2px_rgba(0,0,0,0.25)] transition-all duration-200">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-400">
                <Clock className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-foreground">Guaranteed 48h Clock</h4>
                <p className="text-[11px] text-muted-foreground leading-relaxed mt-0.5 font-normal">
                  Employers respond within 48 hours or candidates receive automated feedback.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl bg-card/60 hover:bg-card/80 p-3.5 shadow-[0_2px_14px_-2px_rgba(0,0,0,0.25)] transition-all duration-200">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-500/12 text-purple-400">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-foreground">Verified Employers</h4>
                <p className="text-[11px] text-muted-foreground leading-relaxed mt-0.5 font-normal">
                  Every company and hiring manager is verified for safety and fast hiring.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 2x2 Platform Metrics - Borderless Soft App Tiles */}
        <section className="rounded-2xl bg-card/75 p-4 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.3)] animate-in fade-in slide-in-from-bottom-6 duration-600">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/75 text-center mb-3">
            Platform Metrics
          </p>
          <div className="grid grid-cols-2 gap-2.5 text-center">
            <div className="rounded-xl bg-background/60 p-3 transition-colors hover:bg-background/80">
              <p className="font-heading text-lg font-bold text-primary">15,000+</p>
              <p className="text-[10px] font-normal text-muted-foreground mt-0.5">Candidates Placed</p>
            </div>
            <div className="rounded-xl bg-background/60 p-3 transition-colors hover:bg-background/80">
              <p className="font-heading text-lg font-bold text-foreground">500+</p>
              <p className="text-[10px] font-normal text-muted-foreground mt-0.5">Partner Companies</p>
            </div>
            <div className="rounded-xl bg-background/60 p-3 transition-colors hover:bg-background/80">
              <p className="font-heading text-lg font-bold text-emerald-400">48h</p>
              <p className="text-[10px] font-normal text-muted-foreground mt-0.5">Response Clock</p>
            </div>
            <div className="rounded-xl bg-background/60 p-3 transition-colors hover:bg-background/80">
              <p className="font-heading text-lg font-bold text-foreground">95%</p>
              <p className="text-[10px] font-normal text-muted-foreground mt-0.5">Matching Rate</p>
            </div>
          </div>
        </section>

        {/* App Footer with Modern Hairline Border */}
        <footer className="text-center pt-4 pb-4 space-y-1 border-t border-white/[0.08]">
          <p className="font-script text-xl text-primary font-medium tracking-wide">
            Let's talk careers
          </p>
          <p className="text-[11px] text-muted-foreground/60 font-normal">
            Pan India · Serving clients since 2017
          </p>
        </footer>
      </main>
    </div>
  );
}
