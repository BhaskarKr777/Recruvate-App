import React, { useState } from "react";
import { useApp } from "@/lib/appContext";
import { base44 } from "@/api/base44Client";
import { LogOut, Play, RefreshCw, Trash2, Loader2, Video } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import ProfileHeader from "@/components/profile/ProfileHeader";
import CompletionCard from "@/components/profile/CompletionCard";
import SocialLinksCard from "@/components/profile/SocialLinksCard";
import FounderCard from "@/components/profile/FounderCard";
import ResumeUpload from "@/components/onboarding/ResumeUpload";
import VideoRecorder from "@/components/onboarding/VideoRecorder";
import { qualityOf } from "@/lib/match";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/components/ui/use-toast";

export default function Profile() {
  const { profile, setProfile } = useApp();
  const { logout } = useAuth();
  const { toast } = useToast();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [replaceVideoMode, setReplaceVideoMode] = useState(false);
  const [videoError, setVideoError] = useState(false);

  const confirmDelete = async (event) => {
    event.preventDefault();
    if (!profile?.id) return;
    setDeleting(true);
    try {
      await base44.entities.CandidateProfile.delete(profile.id);
      toast({
        title: "Account deleted",
        description: "Your account has been removed. Signing you out.",
      });
      setDeleteOpen(false);
      logout(false);
    } catch (err) {
      toast({
        title: "Couldn't delete account",
        description: err.message || "Please try again.",
      });
    } finally {
      setDeleting(false);
    }
  };

  if (!profile) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-muted border-t-primary" />
      </div>
    );
  }

  const items = [
    { label: "Account created", done: true },
    {
      label: "Personal details",
      done: Boolean(profile.full_name && profile.department && profile.location),
    },
    { label: "Resume / CV uploaded", done: Boolean(profile.resume_file_uri) },
    {
      label: "Social links added",
      done: Boolean(profile.linkedin || profile.instagram || profile.facebook || profile.threads),
    },
    { label: "Intro video recorded", done: Boolean(profile.intro_video_uri) },
  ];

  const updateResume = async (file) => {
    const updated = await base44.entities.CandidateProfile.update(profile.id, {
      resume_file_uri: file.uri,
      resume_file_name: file.name,
      resume_updated_date: new Date().toISOString().slice(0, 10),
      reminder_dismissed_at: null,
    });
    setProfile(updated);
    try {
      const userApps = await base44.entities.Application.filter({ created_by_id: profile.created_by_id });
      const patches = (userApps || []).map((a) => ({
        id: a.id,
        resume_url: file.uri,
        cv_url: file.uri,
        resume_name: file.name,
      }));
      if (patches.length > 0) {
        await base44.entities.Application.bulkUpdate(patches);
      }
    } catch {}
  };

  const updateIntroVideo = async (video) => {
    if (!video?.uri) return;
    const updated = await base44.entities.CandidateProfile.update(profile.id, {
      intro_video_uri: video.uri,
      intro_video_duration: video.duration,
      intro_video_quality: video.quality,
    });
    setProfile(updated);
    setVideoError(false);
    setReplaceVideoMode(false);
    toast({
      title: "Intro video updated",
      description: `${Math.round(video.duration)}s intro saved to your profile.`,
    });
  };

  const openVideoReview = (startInReplace = false) => {
    setVideoError(false);
    setReplaceVideoMode(startInReplace);
    setVideoModalOpen(true);
  };

  const quality = profile.intro_video_uri ? qualityOf(profile.intro_video_duration) : null;
  const resumeUpdated = profile.resume_updated_date
    ? new Date(profile.resume_updated_date).toLocaleDateString("en-IN", {
        month: "short",
        year: "numeric",
      })
    : "Not uploaded";

  return (
    <div className="space-y-4">
      <ProfileHeader profile={profile} />

      <CompletionCard items={items} />

      <div className="rounded-[24px] bg-card p-4 shadow-[0_18px_44px_-34px_rgba(23,21,34,0.75)]">
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-foreground/40">
            Resume / CV
          </p>
          <span className="text-[10.5px] font-semibold text-foreground/35">
            Updated {resumeUpdated}
          </span>
        </div>
        <div className="mt-2.5">
          <ResumeUpload
            value={
              profile.resume_file_uri
                ? { uri: profile.resume_file_uri, name: profile.resume_file_name }
                : null
            }
            onChange={updateResume}
          />
        </div>
      </div>

      {profile.intro_video_uri ? (
        <div className="rounded-[24px] bg-card p-4 shadow-[0_18px_44px_-34px_rgba(23,21,34,0.75)]">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-foreground/40">
              Intro video
            </p>
            <span
              className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold ${quality.badge}`}
            >
              {profile.intro_video_quality || quality.label}
            </span>
          </div>

          <div className="mt-2.5 flex items-center gap-3">
            <button
              type="button"
              onClick={() => openVideoReview(false)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-foreground hover:bg-primary transition-colors press cursor-pointer"
              aria-label="Play intro video"
            >
              <Play className="h-4 w-4 fill-background text-background" />
            </button>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-foreground">
                {Math.round(profile.intro_video_duration)}s intro
              </p>
              <p className="text-sm text-foreground/40">Stored privately for Recruvate review</p>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2 border-t border-white/[0.06] pt-3">
            <button
              type="button"
              onClick={() => openVideoReview(false)}
              className="flex flex-1 h-9 items-center justify-center gap-1.5 rounded-xl bg-muted hover:bg-muted/80 text-xs font-bold text-foreground transition-colors press cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 text-primary" />
              <span>Review Video</span>
            </button>
            <button
              type="button"
              onClick={() => openVideoReview(true)}
              className="flex h-9 items-center justify-center gap-1.5 rounded-xl border border-border bg-background/40 hover:bg-muted px-3 text-xs font-semibold text-foreground/75 transition-colors press cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Replace</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 rounded-[24px] bg-card p-4">
          <div className="flex items-center gap-2.5">
            <Video className="h-4 w-4 text-primary shrink-0" />
            <p className="text-sm text-foreground/55">No intro video yet.</p>
          </div>
          <button
            type="button"
            onClick={() => openVideoReview(true)}
            className="rounded-xl bg-primary/15 px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary hover:text-white transition-colors press cursor-pointer"
          >
            Add Video
          </button>
        </div>
      )}

      <Dialog open={videoModalOpen} onOpenChange={setVideoModalOpen}>
        <DialogContent className="max-w-md rounded-2xl border-white/[0.08] bg-card p-5">
          <DialogHeader>
            <DialogTitle className="font-heading text-base font-bold text-foreground flex items-center justify-between pr-6">
              <span>{replaceVideoMode ? "Update Intro Video" : "Your Intro Video"}</span>
              {!replaceVideoMode && profile.intro_video_uri && (
                <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${quality?.badge}`}>
                  {Math.round(profile.intro_video_duration)}s · {profile.intro_video_quality || quality?.label}
                </span>
              )}
            </DialogTitle>
          </DialogHeader>

          {replaceVideoMode || !profile.intro_video_uri ? (
            <div className="space-y-3 pt-1">
              <VideoRecorder onChange={updateIntroVideo} />
              {profile.intro_video_uri && (
                <button
                  type="button"
                  onClick={() => setReplaceVideoMode(false)}
                  className="w-full h-10 rounded-xl border border-border text-xs font-semibold text-foreground/70 hover:bg-muted transition-colors cursor-pointer"
                >
                  Back to current video
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3 pt-1">
              {videoError ? (
                <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-center space-y-2">
                  <p className="text-xs font-medium text-amber-200">
                    Local video preview expired after page reload.
                  </p>
                  <p className="text-[11px] text-foreground/60">
                    Record or upload a fresh intro video below to preview it here.
                  </p>
                </div>
              ) : (
                <div className="overflow-hidden rounded-xl bg-black aspect-video border border-white/[0.08]">
                  <video
                    src={profile.intro_video_uri}
                    controls
                    autoPlay
                    playsInline
                    onError={() => setVideoError(true)}
                    className="h-full w-full object-contain"
                  />
                </div>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setReplaceVideoMode(true)}
                  className="flex flex-1 h-10 items-center justify-center gap-1.5 rounded-xl border border-border bg-muted/50 hover:bg-muted text-xs font-bold text-foreground transition-colors cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Record / Upload New</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVideoModalOpen(false)}
                  className="flex h-10 items-center justify-center rounded-xl brand-gradient px-5 text-xs font-bold text-white transition-opacity hover:opacity-90 cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <SocialLinksCard profile={profile} onChange={setProfile} />

      <FounderCard />

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogTrigger asChild>
          <button
            type="button"
            className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-destructive/30 bg-destructive/5 text-sm font-bold text-destructive press"
          >
            <Trash2 className="h-4 w-4" /> Delete account
          </button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-heading">Delete your account?</AlertDialogTitle>
            <AlertDialogDescription>
              This is permanent. Your profile, resume, intro video and all application history will be
              removed and cannot be recovered. Are you sure?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={deleting}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deleting ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" /> Deleting…
                </span>
              ) : (
                "Yes, delete forever"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <button
        type="button"
        onClick={() => logout(false)}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-border bg-card text-sm font-bold text-foreground/60 press"
      >
        <LogOut className="h-4 w-4" /> Sign out
      </button>
    </div>
  );
}
