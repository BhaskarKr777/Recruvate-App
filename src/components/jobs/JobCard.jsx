import React from "react";
import { ArrowRight, MapPin, Clock, Bookmark, Check, Play, Video } from "lucide-react";

export default function JobCard({
  job,
  match,
  applied,
  saved,
  busy,
  hasCustomPitch,
  onApply,
  onSave,
  onWatchVideo,
  onAttachPitch,
}) {
  const summary =
    job.description && job.description.length > 150
      ? `${job.description.slice(0, 150).trimEnd()}…`
      : job.description;

  return (
    <article className="rounded-2xl border border-white/[0.08] bg-card p-4 text-foreground transition-all hover:border-white/[0.15]">
      {/* Header: Company, Title, Location & Subtle Match Indicator */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
            {job.company || "Recruvate Pan India"}
          </p>
          <h3 className="mt-0.5 text-base font-bold text-foreground tracking-tight leading-snug">
            {job.title}
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3 text-muted-foreground/70" />
              <span>{job.location || "India"}</span>
            </span>
            {(job.employment_type || job.type) && (
              <>
                <span className="text-white/[0.15]">•</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3 text-muted-foreground/70" />
                  <span>{job.employment_type || job.type}</span>
                </span>
              </>
            )}
            {job.work_mode && (
              <>
                <span className="text-white/[0.15]">•</span>
                <span>{job.work_mode}</span>
              </>
            )}
          </div>
        </div>

        {/* Subtle, non-intrusive match badge */}
        {match > 0 && (
          <span className="shrink-0 inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
            {match}% match
          </span>
        )}
      </div>

      {/* Description */}
      {summary && (
        <p className="mt-2 text-xs leading-relaxed text-foreground/70">
          {summary}
        </p>
      )}

      {/* Skills */}
      {job.skills?.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {job.skills.slice(0, 4).map((skill) => (
            <span
              key={skill}
              className="rounded-md border border-white/[0.06] bg-muted/40 px-2 py-0.5 text-[11px] font-normal text-muted-foreground"
            >
              {skill}
            </span>
          ))}
        </div>
      )}

      {/* Salary */}
      {job.salary_range && (
        <p className="mt-2 text-xs font-semibold text-foreground/90">
          {job.salary_range}
        </p>
      )}

      {/* Recruiter Video Pitch Row (Interactive, sleek, natural) */}
      <div
        onClick={() => onWatchVideo && onWatchVideo(job)}
        className="mt-3 flex items-center justify-between rounded-xl border border-white/[0.06] bg-muted/30 hover:bg-muted/60 p-2.5 transition-all cursor-pointer group"
        role="button"
        tabIndex={0}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary border border-primary/25 group-hover:bg-primary group-hover:text-white transition">
            <Play className="h-3 w-3 fill-current ml-0.5" />
          </div>
          <div className="min-w-0 text-left">
            <p className="text-xs font-semibold text-foreground group-hover:text-primary transition truncate">
              Recruiter Video Pitch{" "}
              <span className="text-[10px] text-muted-foreground font-normal">
                ({job.video_duration || "90s"})
              </span>
            </p>
            <p className="text-[10px] text-muted-foreground truncate">
              Watch role overview & expectations
            </p>
          </div>
        </div>
        <span className="shrink-0 text-xs font-medium text-primary group-hover:translate-x-0.5 transition flex items-center gap-1">
          <span>Watch</span>
          <ArrowRight className="h-3 w-3" />
        </span>
      </div>

      {/* Candidate Video Pitch Attachment (Clean single-line status & action) */}
      <div className="mt-2 flex items-center justify-between text-xs px-1 text-muted-foreground">
        <div className="flex items-center gap-1.5 min-w-0">
          <Video
            className={`h-3.5 w-3.5 shrink-0 ${
              hasCustomPitch ? "text-emerald-400" : "text-muted-foreground/70"
            }`}
          />
          <span className="text-[11px] truncate">
            {hasCustomPitch
              ? "✓ 60s video pitch attached"
              : "Attach 60s video pitch (optional)"}
          </span>
        </div>
        <button
          type="button"
          onClick={() => onAttachPitch && onAttachPitch(job)}
          className="shrink-0 text-[11px] font-semibold text-primary hover:underline transition cursor-pointer"
        >
          {hasCustomPitch ? "Change" : "+ Add video"}
        </button>
      </div>

      {/* Primary Actions Row */}
      <div className="mt-3.5 flex gap-2">
        <button
          type="button"
          onClick={onApply}
          disabled={applied || busy}
          className={`flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
            applied
              ? "border border-white/[0.08] bg-muted/40 text-muted-foreground cursor-default"
              : "bg-primary hover:bg-primary/90 text-white shadow-xs"
          }`}
        >
          {applied ? (
            <>
              <Check className="h-4 w-4 text-emerald-400" />
              <span>Applied · 48h SLA</span>
            </>
          ) : hasCustomPitch ? (
            <>
              <span>Apply with Video Pitch</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </>
          ) : (
            <>
              <span>Apply</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onSave}
          disabled={busy}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition cursor-pointer ${
            saved
              ? "border-primary/40 bg-primary/10 text-primary"
              : "border-white/[0.08] bg-muted/20 hover:bg-muted/50 text-muted-foreground hover:text-foreground"
          }`}
          aria-label={saved ? "Remove from saved" : "Save job"}
          title={saved ? "Saved" : "Save job"}
        >
          <Bookmark className="h-4 w-4" fill={saved ? "currentColor" : "none"} />
        </button>
      </div>
    </article>
  );
}
