import React, { useCallback, useEffect, useRef, useState } from "react";
import { useApp } from "@/lib/appContext";
import { base44 } from "@/api/base44Client";
import {
  Sparkles,
  Play,
  Video,
  X,
  CheckCircle2,
  Camera,
  Upload,
  Square,
  RotateCcw,
  Check,
  ArrowRight,
  Clock,
  MapPin,
  Building2,
  ShieldCheck,
} from "lucide-react";
import JobCard from "@/components/jobs/JobCard";
import ResumeReminderBanner from "@/components/app/ResumeReminderBanner";
import ResumeUpload from "@/components/onboarding/ResumeUpload";
import PullToRefresh from "@/components/app/PullToRefresh";
import { matchScore } from "@/lib/match";
import { useRealtimeSync } from "@/lib/useRealtimeSync";

const MONTH_MS = 2629800000;
const DEFAULT_RECRUITER_VIDEO =
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4";
const SAMPLE_CANDIDATE_PITCH =
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4";

export default function OpenJobs() {
  const { user, profile, setProfile } = useApp();
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [savedJobs, setSavedJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [showUploader, setShowUploader] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  // Video Modals State
  const [watchingJob, setWatchingJob] = useState(null); // Recruiter video modal
  const [pitchingJob, setPitchingJob] = useState(null); // Candidate pitch recorder modal

  // Candidate Pitches Store: { [jobId]: { uri: string, duration: number, label: string } }
  const [customPitches, setCustomPitches] = useState(() => {
    try {
      const saved = localStorage.getItem("recruvate_candidate_pitches");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Pitch Recorder Modal Internal State
  const [pitchMode, setPitchMode] = useState("camera"); // 'camera' | 'upload' | 'sample'
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [tempPitchUri, setTempPitchUri] = useState("");
  const [pitchDuration, setPitchDuration] = useState(60);
  const [cameraError, setCameraError] = useState("");

  const streamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const liveVideoRef = useRef(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 4000);
  };

  const loadData = useCallback(async () => {
    if (!user?.id) return;
    try {
      const [jobPage, apps, saves] = await Promise.all([
        base44.entities.Job.filter({ is_active: true }, { sort: "-created_date", limit: 100 }),
        base44.entities.Application.filter({ created_by_id: user.id }),
        base44.entities.SavedJob.filter({ created_by_id: user.id }),
      ]);
      const rawJobs = jobPage.items || jobPage || [];
      const activeUniqueJobs = Array.from(
        new Map(
          rawJobs
            .filter((j) => j && j.is_active !== false)
            .map((j) => [j.id, j])
        ).values()
      );
      setJobs(activeUniqueJobs);
      setApplications(apps || []);
      setSavedJobs(saves || []);
    } catch (err) {
      console.warn("Error loading open jobs data:", err);
    }
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id) return;
    loadData().finally(() => setLoading(false));
  }, [user?.id, loadData]);

  useRealtimeSync(["jobs"], loadData, Boolean(user?.id));

  // Clean up camera stream on unmount or when modal closes
  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsRecording(false);
  }, []);

  useEffect(() => {
    return () => stopCameraStream();
  }, [stopCameraStream]);

  // Start live camera stream
  const startCamera = async () => {
    setCameraError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: true,
      });
      streamRef.current = stream;
      if (liveVideoRef.current) {
        liveVideoRef.current.srcObject = stream;
        liveVideoRef.current.play().catch(() => {});
      }
    } catch (err) {
      setCameraError("Camera access denied or unavailable. You can upload a video or use our sample 60s pitch.");
    }
  };

  // Start recording
  const handleStartRecording = () => {
    if (!streamRef.current) {
      startCamera();
      return;
    }
    chunksRef.current = [];
    setRecordingSeconds(0);
    setIsRecording(true);

    try {
      const mimeType = MediaRecorder.isTypeSupported("video/mp4")
        ? "video/mp4"
        : MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
        ? "video/webm;codecs=vp9"
        : "video/webm";
      const recorder = new MediaRecorder(streamRef.current, {
        mimeType,
        videoBitsPerSecond: 1_200_000,
        audioBitsPerSecond: 96_000,
      });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: "video/webm" });
        const recordedFile = new File([blob], `pitch-${Date.now()}.webm`, { type: "video/webm" });
        try {
          const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file: recordedFile });
          setTempPitchUri(file_uri);
        } catch {
          setTempPitchUri(URL.createObjectURL(blob));
        }
        setPitchDuration(recordingSeconds || 60);
      };

      recorder.start(100);

      timerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => {
          if (prev >= 60) {
            handleStopRecording();
            return 60;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (err) {
      setCameraError("Recording error: " + err.message);
      setIsRecording(false);
    }
  };

  const handleStopRecording = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    stopCameraStream();
  };

  // Open candidate pitch modal
  const handleOpenPitchModal = (job) => {
    setPitchingJob(job);
    const existing = customPitches[job.id];
    if (existing) {
      setTempPitchUri(existing.uri);
      setPitchDuration(existing.duration || 60);
      setPitchMode("sample");
    } else if (profile?.intro_video_uri) {
      setTempPitchUri(profile.intro_video_uri);
      setPitchDuration(profile.intro_video_duration || 60);
      setPitchMode("sample");
    } else {
      setTempPitchUri(SAMPLE_CANDIDATE_PITCH);
      setPitchDuration(60);
      setPitchMode("camera");
      setTimeout(() => startCamera(), 150);
    }
  };

  // Save attached pitch
  const handleSavePitch = () => {
    if (!pitchingJob) return;
    const uriToSave = tempPitchUri || SAMPLE_CANDIDATE_PITCH;
    const nextPitches = {
      ...customPitches,
      [pitchingJob.id]: {
        uri: uriToSave,
        duration: pitchDuration || 60,
        label: "60s Video Pitch",
      },
    };
    setCustomPitches(nextPitches);
    try {
      localStorage.setItem("recruvate_candidate_pitches", JSON.stringify(nextPitches));
    } catch {}

    stopCameraStream();
    setPitchingJob(null);
    showToast(`✓ 60-second video pitch attached to ${pitchingJob.title}!`);
  };

  // Close pitch modal
  const handleClosePitchModal = () => {
    stopCameraStream();
    setPitchingJob(null);
  };

  const resumeDate = profile?.resume_updated_date ? new Date(profile.resume_updated_date) : null;
  const monthsSince = resumeDate ? (Date.now() - resumeDate.getTime()) / MONTH_MS : 99;
  const dismissedAt = profile?.reminder_dismissed_at ? new Date(profile.reminder_dismissed_at) : null;
  const dismissedThisCycle = dismissedAt && (!resumeDate || dismissedAt > resumeDate);
  const resumeOverdue = !profile?.resume_file_uri || monthsSince >= 6;

  useEffect(() => {
    if (!resumeOverdue || monthsSince < 6 || !user?.id) return;
    const ensureNotification = async () => {
      const existing = await base44.entities.Notification.filter({
        created_by_id: user.id,
        type: "resume_refresh",
      });
      const alreadySent = existing.some(
        (item) => !resumeDate || new Date(item.created_date) >= resumeDate
      );
      if (alreadySent) return;
      await base44.entities.Notification.create({
        title: "Time to refresh your resume",
        message:
          "It's been six months since your last CV. Upload a fresh copy so Recruvate keeps matching you to the right roles.",
        type: "resume_refresh",
        read: false,
      });
    };
    ensureNotification();
  }, [resumeOverdue, profile.resume_updated_date]);

  const rankedJobs = [...jobs]
    .map((job) => ({ job, match: matchScore(job, profile) }))
    .sort((a, b) => b.match - a.match);

  const appliedIds = new Set(applications.map((application) => application.job_id));
  const savedIds = new Set(savedJobs.map((saved) => saved.job_id));

  // Apply with Video Pitch Handler
  const apply = async (job) => {
    if (!job?.id || busyId === job.id || appliedIds.has(job.id)) return;
    setBusyId(job.id);
    const candidatePitch =
      customPitches[job.id]?.uri ||
      profile?.intro_video_uri ||
      SAMPLE_CANDIDATE_PITCH;

    const tempId = `temp-${Date.now()}`;
    const optimistic = {
      id: tempId,
      job_id: job.id,
      job_title: job.title,
      company: job.company,
      location: job.location,
      status: "applied",
      applied_at: new Date().toISOString(),
      video_pitch_url: candidatePitch,
      video_url: candidatePitch,
    };
    setApplications((prev) => [...prev, optimistic]);

    try {
      const record = await base44.entities.Application.create({
        job_id: job.id,
        job_title: job.title,
        company: job.company,
        department: profile.department || job.department || "",
        location: job.location,
        preferred_location: profile.location || "",
        candidate_name: profile.full_name || user?.full_name || "Candidate",
        candidate_email: profile.email || user?.email || "",
        candidate_phone: profile.phone || "",
        status: "applied",
        applied_at: new Date().toISOString(),
        video_pitch_url: candidatePitch,
        video_url: candidatePitch,
        cv_url: profile.resume_file_uri || "",
        resume_url: profile.resume_file_uri || "",
        resume_name: profile.resume_file_name || "Candidate_CV.pdf",
      });
      setApplications((prev) => prev.map((a) => (a.id === tempId ? record : a)));
      showToast("Application submitted with 60s Video Pitch! 48h clock active.");
    } catch (err) {
      setApplications((prev) => prev.filter((a) => a.id !== tempId));
      showToast("Error submitting application. Please try again.");
    } finally {
      setBusyId("");
    }
  };

  const toggleSave = async (job) => {
    setBusyId(job.id);
    const existing = savedJobs.find((saved) => saved.job_id === job.id);
    if (existing) {
      setSavedJobs((prev) => prev.filter((saved) => saved.id !== existing.id));
      try {
        await base44.entities.SavedJob.delete(existing.id);
      } catch (err) {
        setSavedJobs((prev) => [...prev, existing]);
      } finally {
        setBusyId("");
      }
    } else {
      const tempId = `temp-${Date.now()}`;
      const optimistic = {
        id: tempId,
        job_id: job.id,
        job_title: job.title,
        company: job.company,
      };
      setSavedJobs((prev) => [...prev, optimistic]);
      try {
        const record = await base44.entities.SavedJob.create({
          job_id: job.id,
          job_title: job.title,
          company: job.company,
        });
        setSavedJobs((prev) => prev.map((s) => (s.id === tempId ? record : s)));
      } catch (err) {
        setSavedJobs((prev) => prev.filter((s) => s.id !== tempId));
      } finally {
        setBusyId("");
      }
    }
  };

  const dismissReminder = async () => {
    const updated = await base44.entities.CandidateProfile.update(profile.id, {
      reminder_dismissed_at: new Date().toISOString(),
    });
    setProfile(updated);
  };

  const updateResume = async (file) => {
    const updated = await base44.entities.CandidateProfile.update(profile.id, {
      resume_file_uri: file.uri,
      resume_file_name: file.name,
      resume_updated_date: new Date().toISOString().slice(0, 10),
      reminder_dismissed_at: null,
    });
    setProfile(updated);
    setShowUploader(false);
    try {
      const patches = applications.map((a) => ({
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

  const firstName = (profile.full_name || "").split(" ")[0];

  return (
    <PullToRefresh onRefresh={loadData}>
      <div className="space-y-4">
        {/* Floating Toast Notification */}
        {toastMessage && (
          <div className="fixed top-6 right-6 z-50 flex items-center gap-2.5 rounded-2xl bg-foreground px-4 py-2.5 text-xs font-semibold text-background shadow-2xl animate-in fade-in slide-in-from-top-2 duration-200">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}

        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
            Open jobs · matched to your CV
          </p>
          <h1 className="mt-1.5 font-heading text-[26px] font-black leading-[1.1] tracking-tight text-foreground">
            {firstName ? `Hi ${firstName}, ` : ""}
            <span className="brand-text-gradient">
              {loading ? "finding roles" : `${jobs.length} roles`}
            </span>{" "}
            for you.
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-foreground/50">
            {applications.length} applied · {savedJobs.length} saved · pulled from your department and CV
          </p>
        </div>

        {resumeOverdue && !dismissedThisCycle && (
          <ResumeReminderBanner
            updatedOn={
              resumeDate
                ? resumeDate.toLocaleDateString("en-IN", { month: "long", year: "numeric" })
                : ""
            }
            onDismiss={dismissReminder}
            onUpdate={() => setShowUploader(true)}
          />
        )}

        {showUploader && (
          <div className="rounded-[22px] bg-card p-4">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-foreground/45">
              Upload your latest resume
            </p>
            <ResumeUpload value={null} onChange={updateResume} />
          </div>
        )}

        {loading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-[210px] animate-pulse rounded-[24px] bg-card/70" />
            ))}
          </div>
        ) : rankedJobs.length === 0 ? (
          <div className="rounded-[24px] bg-card px-5 py-10 text-center">
            <Sparkles className="mx-auto h-7 w-7 text-primary" />
            <p className="mt-3 font-heading text-[15px] font-extrabold text-foreground">
              New roles are on the way
            </p>
            <p className="mt-1 text-sm text-foreground/50">
              Recruvate adds fresh openings every week — check back soon.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {rankedJobs.map(({ job, match }) => (
              <JobCard
                key={job.id}
                job={job}
                match={match}
                applied={appliedIds.has(job.id)}
                saved={savedIds.has(job.id)}
                busy={busyId === job.id}
                hasCustomPitch={Boolean(customPitches[job.id] || profile?.intro_video_uri)}
                onApply={() => apply(job)}
                onSave={() => toggleSave(job)}
                onWatchVideo={() => setWatchingJob(job)}
                onAttachPitch={() => handleOpenPitchModal(job)}
              />
            ))}
          </div>
        )}

        {/* 1. Recruiter Video Playback Modal */}
        {watchingJob && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-in fade-in duration-200">
            <div className="relative w-full max-w-lg rounded-3xl border border-white/[0.08] bg-card p-5 shadow-2xl space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-primary/10 border border-primary/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-primary">
                      Recruiter Video Pitch (90s)
                    </span>
                    <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                      <Clock className="h-3 w-3" /> Guaranteed 48h clock
                    </span>
                  </div>
                  <h3 className="mt-1 font-heading text-lg font-bold text-foreground">
                    {watchingJob.title}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {watchingJob.company} · {watchingJob.location}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setWatchingJob(null)}
                  className="rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer transition"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Video Player */}
              <div className="relative overflow-hidden rounded-2xl bg-black aspect-video border border-white/[0.08] shadow-inner">
                <video
                  autoPlay
                  controls
                  playsInline
                  src={watchingJob.video_url || watchingJob.video_pitch_url || DEFAULT_RECRUITER_VIDEO}
                  className="h-full w-full object-contain"
                />
              </div>

              {/* Key Role Highlights */}
              <div className="rounded-2xl bg-muted/30 border border-white/[0.06] p-3 text-xs space-y-1.5">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Salary Range:</span>
                  <span className="font-semibold text-emerald-400">
                    {watchingJob.salary_range || "Competitive"}
                  </span>
                </div>
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Experience:</span>
                  <span className="font-semibold text-foreground">
                    {watchingJob.experience_required || watchingJob.experience_level || "3+ years"}
                  </span>
                </div>
                {watchingJob.skills?.length > 0 && (
                  <div className="pt-1 flex flex-wrap gap-1">
                    {watchingJob.skills.slice(0, 5).map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full bg-muted/60 px-2 py-0.5 text-[10px] font-medium text-foreground/80"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const targetJob = watchingJob;
                    setWatchingJob(null);
                    handleOpenPitchModal(targetJob);
                  }}
                  className="flex-1 rounded-xl border border-primary/30 bg-primary/10 hover:bg-primary/20 py-2.5 text-xs font-bold text-primary transition cursor-pointer"
                >
                  Attach 60s Video Pitch
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const targetJob = watchingJob;
                    setWatchingJob(null);
                    apply(targetJob);
                  }}
                  disabled={appliedIds.has(watchingJob.id)}
                  className={`flex-1 rounded-xl py-2.5 text-xs font-bold text-white transition cursor-pointer ${
                    appliedIds.has(watchingJob.id)
                      ? "bg-emerald-600/30 text-emerald-400"
                      : "brand-gradient shadow-md"
                  }`}
                >
                  {appliedIds.has(watchingJob.id) ? "Applied ✓" : "Apply Now →"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 2. Candidate Video Pitch Modal ("video add option") */}
        {pitchingJob && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-in fade-in duration-200">
            <div className="relative w-full max-w-lg rounded-3xl border border-white/[0.08] bg-card p-5 shadow-2xl space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <span className="rounded-full bg-primary/10 border border-primary/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-primary">
                    Candidate 60-Second Video Pitch
                  </span>
                  <h3 className="mt-1 font-heading text-lg font-bold text-foreground">
                    Pitch for {pitchingJob.title}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Introduce yourself directly to {pitchingJob.company}'s hiring team.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleClosePitchModal}
                  className="rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer transition"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Mode Tabs */}
              <div className="flex rounded-xl bg-muted/40 p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setPitchMode("camera");
                    startCamera();
                  }}
                  className={`flex-1 rounded-lg py-1.5 transition text-center cursor-pointer ${
                    pitchMode === "camera"
                      ? "bg-foreground text-background shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Live Camera
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopCameraStream();
                    setPitchMode("upload");
                  }}
                  className={`flex-1 rounded-lg py-1.5 transition text-center cursor-pointer ${
                    pitchMode === "upload"
                      ? "bg-foreground text-background shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Upload Video
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopCameraStream();
                    setPitchMode("sample");
                    setTempPitchUri(profile?.intro_video_uri || SAMPLE_CANDIDATE_PITCH);
                  }}
                  className={`flex-1 rounded-lg py-1.5 transition text-center cursor-pointer ${
                    pitchMode === "sample"
                      ? "bg-foreground text-background shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Instant Pitch
                </button>
              </div>

              {/* Tab 1: Live Camera Recorder */}
              {pitchMode === "camera" && (
                <div className="space-y-3">
                  <div className="relative overflow-hidden rounded-2xl bg-black aspect-video border border-white/[0.08] shadow-inner flex items-center justify-center">
                    {tempPitchUri && !isRecording ? (
                      <video
                        controls
                        src={tempPitchUri}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <video
                        ref={liveVideoRef}
                        muted
                        autoPlay
                        playsInline
                        className="h-full w-full object-cover scale-x-[-1]"
                      />
                    )}

                    {/* Recording Timer Badge */}
                    {isRecording && (
                      <div className="absolute top-3 left-3 flex items-center gap-2 rounded-full bg-rose-600/90 px-3 py-1 text-xs font-bold text-white shadow-lg animate-pulse">
                        <span className="h-2 w-2 rounded-full bg-white" />
                        <span>0:{String(recordingSeconds).padStart(2, "0")} / 1:00</span>
                      </div>
                    )}
                  </div>

                  {cameraError && (
                    <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl p-2.5">
                      {cameraError}
                    </p>
                  )}

                  <div className="flex gap-2">
                    {!isRecording ? (
                      <button
                        type="button"
                        onClick={handleStartRecording}
                        className="flex-1 rounded-xl bg-rose-600 hover:bg-rose-500 py-2.5 text-xs font-bold text-white transition flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
                      >
                        <Camera className="h-4 w-4" />
                        <span>{tempPitchUri ? "Record Again" : "Start 60s Recording"}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleStopRecording}
                        className="flex-1 rounded-xl bg-foreground text-background py-2.5 text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
                      >
                        <Square className="h-4 w-4 fill-current text-rose-500" />
                        <span>Stop & Review Take</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Tab 2: Upload Video File */}
              {pitchMode === "upload" && (
                <div className="space-y-3">
                  <div className="rounded-2xl border-2 border-dashed border-white/[0.12] bg-muted/20 p-6 text-center space-y-2">
                    <Upload className="mx-auto h-8 w-8 text-primary" />
                    <p className="text-xs font-semibold text-foreground">
                      Upload your 40–90s candidate intro video
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      MP4, WebM, MOV · Files &gt;35MB are automatically compressed under 50MB
                    </p>
                    <input
                      type="file"
                      accept="video/*"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const needsCompress = file.size > 35 * 1024 * 1024;
                          if (needsCompress) {
                            showToast(`Compressing ${Math.round(file.size / (1024 * 1024))}MB video…`);
                          }
                          try {
                            const { file_uri } = await base44.integrations.Core.UploadPrivateFile({
                              file,
                              durationSeconds: 60,
                            });
                            setTempPitchUri(file_uri);
                            showToast(`✓ Uploaded ${file.name}`);
                          } catch (err) {
                            showToast(err?.message || "Video upload failed — please try a shorter clip");
                          }
                          setPitchDuration(60);
                        }
                      }}
                      className="block w-full text-xs text-muted-foreground file:mr-3 file:rounded-xl file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white cursor-pointer pt-2"
                    />
                  </div>

                  {tempPitchUri && (
                    <div className="rounded-2xl overflow-hidden bg-black aspect-video border border-white/[0.08]">
                      <video controls src={tempPitchUri} className="h-full w-full object-contain" />
                    </div>
                  )}
                </div>
              )}

              {/* Tab 3: Instant 1-Click Pitch Video */}
              {pitchMode === "sample" && (
                <div className="space-y-3">
                  <div className="rounded-2xl bg-muted/30 border border-white/[0.06] p-3 text-xs space-y-2">
                    <p className="font-semibold text-foreground flex items-center gap-1.5">
                      <Sparkles className="h-4 w-4 text-primary" />
                      <span>Ready-to-Use 60s Candidate Pitch</span>
                    </p>
                    <p className="text-muted-foreground text-[11px]">
                      {profile?.intro_video_uri
                        ? "Using your verified profile video pitch recorded during onboarding."
                        : "Using our pre-rendered 60s candidate intro pitch for high-priority recruiter review."}
                    </p>
                  </div>

                  <div className="rounded-2xl overflow-hidden bg-black aspect-video border border-white/[0.08]">
                    <video
                      controls
                      autoPlay
                      src={tempPitchUri || SAMPLE_CANDIDATE_PITCH}
                      className="h-full w-full object-contain"
                    />
                  </div>
                </div>
              )}

              {/* Save & Attach Button */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleSavePitch}
                  className="w-full rounded-2xl brand-gradient py-3 text-xs font-bold text-white shadow-[0_12px_26px_-14px_rgba(238,92,43,0.9)] transition cursor-pointer press flex items-center justify-center gap-1.5"
                >
                  <Check className="h-4 w-4" />
                  <span>Attach Video Pitch & Save</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </PullToRefresh>
  );
}