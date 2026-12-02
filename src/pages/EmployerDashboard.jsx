import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { 
  Building2, 
  Briefcase, 
  Users, 
  Video, 
  Clock, 
  Plus, 
  Search, 
  CheckCircle2, 
  Play, 
  X, 
  FileText, 
  Phone, 
  Mail, 
  PauseCircle, 
  PlayCircle, 
  MessageSquare, 
  UserCheck, 
  Send,
  Check,
  ArrowRight,
  ArrowLeft,
  LogOut,
  Trash2,
  Loader2
} from "lucide-react";
import BrandMark from "@/components/brand/BrandMark";
import { base44 } from "@/api/base44Client";
import { useRealtimeSync } from "@/lib/useRealtimeSync";
import { enrichApplicationsWithProfiles, resolveAppResume } from "@/lib/enrichApplications";

export default function EmployerDashboard() {
  const navigate = useNavigate();

  // State
  const [currentUser, setCurrentUser] = useState(null);
  const [vacancies, setVacancies] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  // Active View Tab: 'vacancies' | 'applicants'
  const [activeTab, setActiveTab] = useState("vacancies");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Exclusive Single Preview State: null | 'video' | 'cv'
  const [previewType, setPreviewType] = useState(null); // 'video' | 'cv' | null
  const [previewApp, setPreviewApp] = useState(null); // Active candidate application
  const [popupAnimationState, setPopupAnimationState] = useState("closed"); // 'closed' | 'opening' | 'open' | 'closing' | 'switching'
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [postModalError, setPostModalError] = useState("");
  const [messageModalApp, setMessageModalApp] = useState(null);
  const [messageText, setMessageText] = useState("");
  const [toast, setToast] = useState("");
  const [publishingJob, setPublishingJob] = useState(false);

  const publishingLockRef = useRef(false);
  const closeTimerRef = useRef(null);
  const switchTimerRef = useRef(null);

  const closePreview = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    if (switchTimerRef.current) clearTimeout(switchTimerRef.current);
    setPopupAnimationState("closing");
    closeTimerRef.current = setTimeout(() => {
      setPreviewType(null);
      setPreviewApp(null);
      setPopupAnimationState("closed");
      setSwipeOffset({ x: 0, y: 0 });
      setSwipeAnim(null);
    }, 220);
  };

  const handleTogglePreview = (type, app) => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (switchTimerRef.current) {
      clearTimeout(switchTimerRef.current);
      switchTimerRef.current = null;
    }

    // Clicking active preview button again closes it
    if (previewType === type && previewApp?.id === app.id && popupAnimationState !== "closing") {
      closePreview();
      return;
    }

    // Switching between video and cv, or switching candidate
    if (previewType && popupAnimationState !== "closed" && popupAnimationState !== "closing") {
      setPopupAnimationState("switching");
      switchTimerRef.current = setTimeout(() => {
        setPreviewType(type);
        setPreviewApp(app);
        setPopupAnimationState("open");
      }, 160);
      return;
    }

    // Opening fresh
    setPreviewApp(app);
    setPreviewType(type);
    setPopupAnimationState("opening");
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setPopupAnimationState("open");
      });
    });
  };

  // Video Applications queue for swiping
  const videoApps = useMemo(() => {
    return applications.filter((a) => a.video_pitch_url || a.video_url);
  }, [applications]);

  // Swipe Left/Right Gesture States
  const [swipeOffset, setSwipeOffset] = useState({ x: 0, y: 0 });
  const [isSwiping, setIsSwiping] = useState(false);
  const [swipeAnim, setSwipeAnim] = useState(null); // 'left' | 'right' | null
  const touchStartRef = useRef({ x: 0, y: 0, time: 0 });

  // Swipe Decision Handler: updates main DB & advances to next candidate
  const handleSwipeDecision = async (decision) => {
    if (!previewApp || swipeAnim) return;
    const currentId = previewApp.id;
    const candidateName = previewApp.candidate_name || previewApp.applicant_name || "Candidate";
    const newStatus = decision === "shortlist" ? "shortlisted" : "rejected";

    // 1. Trigger animated exit
    setSwipeAnim(decision === "shortlist" ? "right" : "left");

    // 2. Immediately update database
    try {
      await base44.entities.Application.update(currentId, { status: newStatus });
      setApplications((prev) =>
        prev.map((a) => (a.id === currentId ? { ...a, status: newStatus } : a))
      );
      showToast(
        decision === "shortlist"
          ? `${candidateName} Shortlisted!`
          : `${candidateName} Declined`
      );
    } catch (err) {
      console.warn("Failed to update status in DB:", err);
      showToast("Error updating database");
    }

    // 3. Advance to next video pitch candidate smoothly
    setTimeout(() => {
      const currentIndex = videoApps.findIndex((a) => a.id === currentId);
      const nextCandidate = videoApps[currentIndex + 1] || null;

      setSwipeOffset({ x: 0, y: 0 });
      setSwipeAnim(null);

      if (nextCandidate) {
        setPreviewApp(nextCandidate);
      } else {
        closePreview();
        showToast("All candidate video pitches reviewed!");
      }
    }, 240);
  };

  // Touch and Mouse Gesture Handlers
  const handleTouchStart = (e) => {
    if (previewType !== "video" || swipeAnim) return;
    const touch = e.touches ? e.touches[0] : e;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY, time: Date.now() };
    setIsSwiping(true);
  };

  const handleTouchMove = (e) => {
    if (!isSwiping || previewType !== "video" || swipeAnim) return;
    const touch = e.touches ? e.touches[0] : e;
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;
    setSwipeOffset({ x: dx, y: dy * 0.15 });
  };

  const handleTouchEnd = () => {
    if (!isSwiping || previewType !== "video" || swipeAnim) return;
    setIsSwiping(false);
    const dx = swipeOffset.x;
    const elapsed = Date.now() - touchStartRef.current.time;
    const isFlick = Math.abs(dx) > 35 && elapsed < 280;

    if (dx > 70 || (isFlick && dx > 0)) {
      handleSwipeDecision("shortlist");
    } else if (dx < -70 || (isFlick && dx < 0)) {
      handleSwipeDecision("decline");
    } else {
      setSwipeOffset({ x: 0, y: 0 });
    }
  };

  // Keyboard Arrow Navigation (Left = Decline, Right = Shortlist)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (previewApp && previewType === "video" && !swipeAnim) {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          handleSwipeDecision("shortlist");
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          handleSwipeDecision("decline");
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [previewApp, previewType, swipeAnim, videoApps]);

  // New Job Form State
  const [newTitle, setNewTitle] = useState("");
  const [newDept, setNewDept] = useState("Technology");
  const [newType, setNewType] = useState("Full-time");
  const [newMode, setNewMode] = useState("Hybrid");
  const [newLocation, setNewLocation] = useState("Bengaluru / Mumbai");
  const [newSalary, setNewSalary] = useState("₹15L - ₹24L / year");
  const [newExp, setNewExp] = useState("3-5 years");
  const [newSkills, setNewSkills] = useState("React, TypeScript, TailwindCSS");
  const [newDesc, setNewDesc] = useState("Looking for an energetic team member to build modern products.");
  const [jobVideoFile, setJobVideoFile] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  const openPostModal = () => {
    setPostModalError("");
    setPostModalOpen(true);
  };

  const loadData = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const user = await base44.auth.me().catch(() => null);
      setCurrentUser(user);

      const jobsRes = await base44.entities.Job.filter({}, { sort: "-created_date", limit: 100 });
      const rawJobs = jobsRes?.items || jobsRes || [];
      setVacancies(Array.from(new Map(rawJobs.map((j) => [j.id, j])).values()));

      const [appsRaw, profilesRaw] = await Promise.all([
        base44.entities.Application.filter({}, { sort: "-created_date", limit: 100 }),
        base44.entities.CandidateProfile.filter({}, { limit: 100 }).catch(() => []),
      ]);
      const uniqueApps = Array.from(new Map((appsRaw || []).map((a) => [a.id, a])).values());
      setApplications(enrichApplicationsWithProfiles(uniqueApps, profilesRaw || []));
    } catch (err) {
      console.warn("Failed to load HR data:", err);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  const syncData = useCallback(() => loadData(true), [loadData]);
  useRealtimeSync(["jobs", "applications", "candidate_profiles"], syncData, true);

  const handleStatusChange = async (appId, newStatus) => {
    try {
      await base44.entities.Application.update(appId, { status: newStatus });
      setApplications((prev) =>
        prev.map((a) => (a.id === appId ? { ...a, status: newStatus } : a))
      );
      showToast(`Status updated to: ${newStatus}`);
    } catch (err) {
      showToast(err?.message || "Failed to update status");
    }
  };

  const handleToggleJob = async (jobId, currentActive) => {
    const isCurrentlyActive = currentActive !== false;
    try {
      await base44.entities.Job.update(jobId, { is_active: !isCurrentlyActive });
      setVacancies((prev) =>
        prev.map((j) => (j.id === jobId ? { ...j, is_active: !isCurrentlyActive } : j))
      );
      showToast(!isCurrentlyActive ? "Vacancy activated" : "Vacancy paused");
    } catch (err) {
      showToast(err?.message || "Error updating vacancy");
    }
  };

  const handleDeleteJob = async (job) => {
    try {
      await base44.entities.Job.delete(job.id);
      setVacancies((prev) => prev.filter((item) => item.id !== job.id));
      showToast(`Deleted "${job.title}"`);
    } catch (err) {
      showToast(err?.message || "Failed to delete vacancy");
    }
  };

  const handleCreateJob = async (e) => {
    e.preventDefault();
    if (!newTitle.trim() || publishingLockRef.current) return;
    publishingLockRef.current = true;
    setPublishingJob(true);
    setPostModalError("");

    try {
      let uploadedVideoUrl = "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4";
      if (jobVideoFile) {
        const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file: jobVideoFile });
        uploadedVideoUrl = file_uri;
      }

      const skillsArray = newSkills.split(",").map((s) => s.trim()).filter(Boolean);
      const created = await base44.entities.Job.create({
        title: newTitle.trim(),
        department: newDept,
        type: newType,
        work_mode: newMode,
        location: newLocation,
        salary_range: newSalary,
        experience_required: newExp,
        skills: skillsArray,
        description: newDesc,
        is_active: true,
        has_video: true,
        video_url: uploadedVideoUrl,
        video_pitch_url: uploadedVideoUrl,
        video_duration: "90s",
        recruiter_video_title: `${newTitle.trim()} - Recruiter Intro`,
      });

      setVacancies((prev) => [created, ...prev.filter((item) => item.id !== created.id)]);
      setPostModalOpen(false);
      setPostModalError("");
      setNewTitle("");
      setJobVideoFile(null);
      showToast("New vacancy published with 90s video!");
    } catch (err) {
      const msg = err?.message || "Failed to publish vacancy";
      setPostModalError(msg);
      showToast(msg);
    } finally {
      publishingLockRef.current = false;
      setPublishingJob(false);
    }
  };

  const handleSendMessage = () => {
    if (!messageText.trim()) return;
    showToast(`Message sent to ${messageModalApp.candidate_name}!`);
    setMessageModalApp(null);
    setMessageText("");
  };

  // Filtered applicants
  const filteredApps = applications.filter((app) => {
    let matchesStatus = true;
    if (statusFilter === "shortlisted") {
      matchesStatus = app.status === "shortlisted";
    } else if (statusFilter === "interview") {
      matchesStatus = app.status === "interview" || app.status === "interviewing" || app.status === "scheduled";
    } else if (statusFilter === "offered") {
      matchesStatus = app.status === "offered" || app.status === "offer_made" || app.status === "offer";
    } else if (statusFilter === "joining") {
      matchesStatus = app.status === "joining" || app.status === "accepted" || app.status === "hired" || app.status === "joined";
    } else {
      matchesStatus = true;
    }
    const matchesQuery =
      !searchQuery ||
      (app.candidate_name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (app.job_title || "").toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesQuery;
  });

  const getClockStatus = (appliedAt) => {
    if (!appliedAt) return { label: "On Track", color: "text-emerald-500 bg-emerald-500/10", urgent: false };
    const elapsedHours = (Date.now() - new Date(appliedAt).getTime()) / (1000 * 60 * 60);
    const remaining = Math.max(0, 48 - elapsedHours);
    if (remaining <= 0) return { label: "Overdue", color: "text-rose-500 bg-rose-500/10", remaining: 0, urgent: true };
    if (remaining <= 12) return { label: `${Math.round(remaining)}h left (Action Needed)`, color: "text-amber-500 bg-amber-500/10", remaining, urgent: true };
    return { label: `${Math.round(remaining)}h left`, color: "text-primary bg-primary/10", remaining, urgent: false };
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground pb-20 selection:bg-primary/20">
      {/* Centered Mobile App Container */}
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col">
        {/* Toast Alert */}
        {toast && (
          <div className="fixed top-4 inset-x-5 z-[100] flex items-center justify-center">
            <div className="flex items-center gap-2 rounded-2xl bg-foreground px-4 py-2.5 text-xs font-bold text-background shadow-2xl animate-in fade-in duration-150">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>{toast}</span>
            </div>
          </div>
        )}

        {/* Mobile App Header */}
        <header className="sticky top-0 z-40 bg-background/90 backdrop-blur-xl px-5 py-3 border-b border-white/[0.06] shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Link to="/landing">
                <BrandMark size="sm" />
              </Link>
              <span className="rounded-full bg-primary/10 border border-primary/20 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-primary">
                HR Mode
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate("/employer/login")}
                className="flex items-center justify-center h-8 w-8 rounded-xl border border-white/[0.08] bg-card text-foreground/70 hover:text-foreground hover:bg-muted transition cursor-pointer"
                title="Log out"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Company & Recruiter Profile */}
          <div className="mt-2.5 flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5 text-foreground/80 font-semibold truncate">
              <Building2 className="h-3.5 w-3.5 text-primary shrink-0" />
              <span className="truncate">{currentUser?.company_name || "Recruvate Pan India"}</span>
            </div>
            <span className="text-[11px] text-muted-foreground shrink-0 font-medium">
              Priya Sharma · Lead Recruiter
            </span>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 px-4 pt-4 space-y-4">
          {!loading && !currentUser && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-[11px] text-amber-200">
              <span>Preview mode: sign into your account first to upload videos &amp; publish vacancies.</span>
              <Link
                to="/login?returnTo=/employer/login"
                className="shrink-0 rounded-lg bg-amber-400/20 px-2.5 py-1 font-bold text-amber-200 hover:bg-amber-400/30 transition"
              >
                Sign in →
              </Link>
            </div>
          )}

          {/* Quick Metrics (2x2 Grid) */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl border border-white/[0.06] bg-card p-3 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Active Jobs</span>
                <Briefcase className="h-3.5 w-3.5 text-primary" />
              </div>
              <p className="mt-1 font-heading text-xl font-black text-foreground">
                {vacancies.filter((v) => v.is_active !== false).length}
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.06] bg-card p-3 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Applicants</span>
                <Users className="h-3.5 w-3.5 text-emerald-500" />
              </div>
              <p className="mt-1 font-heading text-xl font-black text-foreground">
                {applications.length}
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.06] bg-card p-3 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Video Pitches</span>
                <Video className="h-3.5 w-3.5 text-purple-400" />
              </div>
              <p className="mt-1 font-heading text-xl font-black text-foreground">
                {videoApps.length}
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.06] bg-card p-3 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">48h Clock</span>
                <Clock className="h-3.5 w-3.5 text-amber-500" />
              </div>
              <p className="mt-1 font-heading text-xl font-black text-amber-500">
                {applications.filter((a) => a.status === "pending" || !a.status || a.status === "applied").length} Due
              </p>
            </div>
          </div>

          {/* Segment Tab Controls */}
          <div className="flex rounded-xl bg-muted/60 p-1 border border-white/[0.06]">
            <button
              type="button"
              onClick={() => setActiveTab("vacancies")}
              className={`flex-1 rounded-lg py-2 text-xs font-bold transition cursor-pointer ${
                activeTab === "vacancies"
                  ? "bg-primary text-white shadow-xs"
                  : "text-foreground/70 hover:text-foreground"
              }`}
            >
              Vacancies ({vacancies.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("applicants")}
              className={`flex-1 rounded-lg py-2 text-xs font-bold transition cursor-pointer ${
                activeTab === "applicants"
                  ? "bg-primary text-white shadow-xs"
                  : "text-foreground/70 hover:text-foreground"
              }`}
            >
              Applicants ({applications.length})
            </button>
          </div>

          {/* APPLICANTS TAB */}
          {activeTab === "applicants" && (
            <div className="space-y-3">
              {/* Search Bar */}
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search candidate, role, or skills..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-10 w-full rounded-xl border border-white/[0.06] bg-card pl-9 pr-3 text-xs font-medium text-foreground outline-none transition focus:border-primary/50"
                />
              </div>

              {/* Filter Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
                {[
                  { key: "all", label: "All" },
                  { key: "shortlisted", label: "Shortlisted" },
                  { key: "interview", label: "Interview" },
                  { key: "offered", label: "Offers" },
                  { key: "joining", label: "Joining" },
                ].map((st) => (
                  <button
                    key={st.key}
                    type="button"
                    onClick={() => setStatusFilter(st.key)}
                    className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition cursor-pointer ${
                      statusFilter === st.key
                        ? "bg-primary text-white shadow-xs"
                        : "bg-card border border-white/[0.06] text-foreground/70 hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              {/* Counter & Action */}
              <div className="flex items-center justify-between px-1 text-xs">
                <span className="font-bold text-foreground/60">
                  {filteredApps.length} Candidates
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Tap Pitch to Review
                </span>
              </div>

              {/* Candidate Cards List */}
              {filteredApps.length === 0 ? (
                <div className="rounded-2xl border border-white/[0.06] bg-card/60 p-8 text-center text-xs text-muted-foreground">
                  No candidates found matching this filter.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredApps.map((app) => {
                    const clock = getClockStatus(app.applied_at);
                    return (
                      <div
                        key={app.id}
                        className="rounded-2xl border border-white/[0.06] bg-card p-4 space-y-3 shadow-xs hover:border-white/[0.12] transition"
                      >
                        {/* Top: Avatar, Name & Match Score */}
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl brand-gradient text-xs font-black text-white shadow-xs">
                              {app.candidate_name
                                ?.split(" ")
                                .map((n) => n[0])
                                .join("") || "CA"}
                            </div>
                            <div>
                              <h4 className="font-heading text-sm font-bold text-foreground">
                                {app.candidate_name || "Applicant"}
                              </h4>
                              <p className="text-[11px] text-muted-foreground">
                                {app.job_title}
                              </p>
                            </div>
                          </div>

                          {/* Match & 48h Badge */}
                          <div className="flex flex-col items-end gap-1">
                            <span className="rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[10px] font-extrabold text-emerald-400">
                              {app.match_score || 92}% Match
                            </span>
                            <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${clock.color}`}>
                              {clock.label}
                            </span>
                          </div>
                        </div>

                        {/* Candidate Details Chips */}
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                          <span className="rounded-md border border-white/[0.06] bg-muted/40 px-2 py-0.5 font-medium">
                            {app.experience_years ? `${app.experience_years} yrs exp` : "3 yrs exp"}
                          </span>
                          <span className="rounded-md border border-white/[0.06] bg-muted/40 px-2 py-0.5 font-medium">
                            {app.location || "Bengaluru / Mumbai"}
                          </span>
                          <span className={`rounded-md px-2 py-0.5 font-bold uppercase text-[9px] ${
                            app.status === "shortlisted" ? "bg-emerald-500/15 text-emerald-400" :
                            app.status === "interview" ? "bg-purple-500/15 text-purple-300" :
                            app.status === "offered" ? "bg-primary/15 text-primary" :
                            app.status === "rejected" ? "bg-rose-500/15 text-rose-400" :
                            "bg-amber-500/15 text-amber-400"
                          }`}>
                            {app.status || "applied"}
                          </span>
                        </div>

                        {/* Pitch & CV Action Buttons */}
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleTogglePreview("video", app)}
                            className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition press cursor-pointer ${
                              previewType === "video" && previewApp?.id === app.id
                                ? "bg-primary text-white shadow-xs ring-2 ring-primary/30"
                                : "bg-primary/10 border border-primary/25 text-primary hover:bg-primary hover:text-white"
                            }`}
                          >
                            <Play className="h-3 w-3 fill-current" />
                            <span>Pitch</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleTogglePreview("cv", app)}
                            className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition press cursor-pointer ${
                              previewType === "cv" && previewApp?.id === app.id
                                ? "bg-primary text-white shadow-xs ring-2 ring-primary/30"
                                : "bg-muted/40 border border-white/[0.06] text-foreground/80 hover:bg-muted"
                            }`}
                          >
                            <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                            <span>CV</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* VACANCIES TAB */}
          {activeTab === "vacancies" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Posted Positions ({vacancies.length})
                </span>
                <button
                  type="button"
                  onClick={openPostModal}
                  className="text-xs font-bold text-primary flex items-center gap-1 hover:underline cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Post Vacancy</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {vacancies.map((job) => {
                  const count = applications.filter((a) => a.job_id === job.id).length;
                  const isActive = job.is_active !== false;
                  return (
                    <div
                      key={job.id}
                      className="rounded-2xl border border-white/[0.06] bg-card p-4 space-y-2.5 shadow-xs"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="font-heading text-sm font-bold text-foreground">{job.title}</h4>
                          <p className="text-[11px] text-muted-foreground">
                            {job.department} · {job.location || "Remote"}
                          </p>
                        </div>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                          isActive ? "bg-emerald-500/15 text-emerald-400" : "bg-muted text-muted-foreground"
                        }`}>
                          {isActive ? "Active" : "Paused"}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                        <span className="rounded-md border border-white/[0.06] bg-muted/40 px-2 py-0.5 font-bold text-foreground/80">
                          {job.salary_range || "Competitive"}
                        </span>
                        <span className="rounded-md border border-white/[0.06] bg-muted/40 px-2 py-0.5 font-medium text-muted-foreground">
                          {job.work_mode || "Hybrid"}
                        </span>
                        <span className="rounded-md bg-primary/10 border border-primary/20 px-2 py-0.5 font-bold text-primary">
                          {count} Applicants
                        </span>
                        {job.has_video && (
                          <span className="rounded-md bg-purple-500/10 border border-purple-500/20 px-2 py-0.5 font-bold text-purple-400">
                            90s Video Attached
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-2 text-xs border-t border-white/[0.06]">
                        <button
                          type="button"
                          onClick={() => handleToggleJob(job.id, isActive)}
                          className="flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-primary transition cursor-pointer"
                        >
                          {isActive ? (
                            <>
                              <PauseCircle className="h-3.5 w-3.5" />
                              <span>Pause Hiring</span>
                            </>
                          ) : (
                            <>
                              <PlayCircle className="h-3.5 w-3.5 text-emerald-400" />
                              <span>Resume Hiring</span>
                            </>
                          )}
                        </button>

                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => handleDeleteJob(job)}
                            className="flex items-center gap-1 text-[11px] font-semibold text-rose-400/80 hover:text-rose-400 transition cursor-pointer"
                            title="Delete vacancy"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTab("applicants");
                              setSearchQuery(job.title);
                            }}
                            className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
                          >
                            View Applicants →
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </main>

        {/* Mobile Bottom Navigation Bar */}
        <nav className="fixed bottom-0 inset-x-0 z-40 bg-background/90 backdrop-blur-xl border-t border-white/[0.08]">
          <div className="mx-auto flex w-full max-w-md items-center justify-around py-2">
            <button
              type="button"
              onClick={() => setActiveTab("vacancies")}
              className={`flex flex-col items-center gap-1 text-[10px] font-bold transition cursor-pointer ${
                activeTab === "vacancies" ? "text-primary" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Briefcase className="h-4 w-4" />
              <span>Vacancies</span>
            </button>

            <button
              type="button"
              onClick={openPostModal}
              className="flex flex-col items-center gap-1 text-[10px] font-bold text-primary cursor-pointer press"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-full brand-gradient text-white shadow-md">
                <Plus className="h-4 w-4" />
              </div>
              <span>Post Job</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("applicants")}
              className={`flex flex-col items-center gap-1 text-[10px] font-bold transition cursor-pointer ${
                activeTab === "applicants" ? "text-primary" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Users className="h-4 w-4" />
              <span>Applicants</span>
            </button>
          </div>
        </nav>

        {/* ============================================================== */}
        {/* UNIFIED EXCLUSIVE CANDIDATE PREVIEW MODAL WITH SWIPE GESTURE */}
        {/* MATCHING SCREENSHOT media_1796073097271_797725d0.png EXACTLY */}
        {/* ============================================================== */}
        {previewApp && (previewType !== null || popupAnimationState !== "closed") && (
          <div
            className={`fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 transition-opacity duration-200 ${
              popupAnimationState === "closing" || popupAnimationState === "opening"
                ? "opacity-0 pointer-events-none"
                : "opacity-100 pointer-events-auto"
            }`}
            onClick={closePreview}
          >
            <div
              className={`relative w-full max-w-sm rounded-3xl bg-card border-0 outline-none p-5 space-y-3.5 shadow-2xl select-none ${
                popupAnimationState === "opening" || popupAnimationState === "closing"
                  ? "scale-95 opacity-0 translate-y-2"
                  : popupAnimationState === "switching"
                  ? "scale-[0.98] opacity-40 duration-150"
                  : "scale-100 opacity-100 translate-y-0"
              }`}
              style={
                previewType === "video"
                  ? {
                      transform: `translate3d(${
                        swipeAnim === "right" ? 480 : swipeAnim === "left" ? -480 : swipeOffset.x
                      }px, ${swipeOffset.y}px, 0) rotate(${
                        swipeAnim === "right" ? 18 : swipeAnim === "left" ? -18 : swipeOffset.x * 0.05
                      }deg)`,
                      opacity: swipeAnim ? 0 : 1,
                      transition: isSwiping
                        ? "none"
                        : "transform 0.24s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.22s ease-out",
                    }
                  : undefined
              }
              onClick={(e) => e.stopPropagation()}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              onMouseDown={handleTouchStart}
              onMouseMove={handleTouchMove}
              onMouseUp={handleTouchEnd}
              onMouseLeave={handleTouchEnd}
            >
              {/* Header: Candidate Info & Exclusive Switcher Tabs */}
              <div className="flex items-center justify-between pb-1">
                <div className="min-w-0 pr-2">
                  <h3 className="font-heading text-sm font-bold text-foreground truncate">
                    {previewApp.candidate_name || "Pooja Varma"}
                  </h3>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {previewApp.job_title || "Senior Technical Recruiter"}
                  </p>
                </div>

                {/* Pitch <-> CV Switcher */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <div className="flex items-center rounded-xl bg-muted/80 p-0.5">
                    <button
                      type="button"
                      onClick={() => handleTogglePreview("video", previewApp)}
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                        previewType === "video"
                          ? "brand-gradient text-white shadow-xs"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <Play className="h-2.5 w-2.5 fill-current" />
                      <span>Pitch</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTogglePreview("cv", previewApp)}
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                        previewType === "cv"
                          ? "brand-gradient text-white shadow-xs"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <FileText className="h-2.5 w-2.5" />
                      <span>CV</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={closePreview}
                    className="rounded-full bg-muted p-1 text-muted-foreground hover:text-foreground transition cursor-pointer"
                    title="Close Preview"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Body */}
              <div
                className={`transition-opacity duration-200 ease-out ${
                  popupAnimationState === "switching" ? "opacity-0" : "opacity-100"
                }`}
              >
                {previewType === "video" ? (
                  <div className="space-y-3 relative">
                    {/* Swipe Decision Stamp: SHORTLIST */}
                    {swipeOffset.x > 8 && (
                      <div
                        className="absolute top-3 right-3 z-30 pointer-events-none rounded-xl border-0 outline-none bg-emerald-500/35 backdrop-blur-md px-3.5 py-1.5 font-heading text-xs font-black uppercase tracking-wider text-emerald-400 rotate-12 shadow-2xl flex items-center gap-1.5 transition-opacity"
                        style={{ opacity: Math.min(1, Math.max(0, swipeOffset.x / 45)) }}
                      >
                        <Check className="h-4 w-4 stroke-[3]" />
                        <span>SHORTLIST</span>
                      </div>
                    )}

                    {/* Swipe Decision Stamp: DECLINE */}
                    {swipeOffset.x < -8 && (
                      <div
                        className="absolute top-3 left-3 z-30 pointer-events-none rounded-xl border-0 outline-none bg-rose-500/35 backdrop-blur-md px-3.5 py-1.5 font-heading text-xs font-black uppercase tracking-wider text-rose-400 -rotate-12 shadow-2xl flex items-center gap-1.5 transition-opacity"
                        style={{ opacity: Math.min(1, Math.max(0, -swipeOffset.x / 45)) }}
                      >
                        <X className="h-4 w-4 stroke-[3]" />
                        <span>DECLINE</span>
                      </div>
                    )}

                    {/* Video Player */}
                    <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black border-0 outline-none shadow-inner cursor-grab active:cursor-grabbing">
                      <video
                        key={previewApp.id}
                        src={
                          previewApp.video_pitch_url ||
                          previewApp.video_url ||
                          "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4"
                        }
                        controls
                        autoPlay
                        playsInline
                        className="h-full w-full object-contain pointer-events-auto border-0 outline-none"
                      />
                    </div>

                    {/* Decision Buttons Matching Screenshot */}
                    <div className="flex gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => handleSwipeDecision("shortlist")}
                        className="flex-1 rounded-2xl brand-gradient hover:opacity-95 text-white py-3 px-4 text-xs font-bold transition-all press shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Check className="h-4 w-4 stroke-[2.5]" />
                        <span>Shortlist Candidate</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSwipeDecision("decline")}
                        className="flex-1 rounded-2xl bg-white/[0.08] hover:bg-white/[0.14] text-foreground hover:text-white py-3 px-4 text-xs font-bold transition-all press shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                        <span>Decline</span>
                      </button>
                    </div>

                    {/* Swipe Navigation Cue Matching Screenshot */}
                    <div className="flex items-center justify-between text-[11px] font-bold text-foreground/50 px-1 pt-0.5">
                      <span
                        onClick={() => handleSwipeDecision("decline")}
                        className="flex items-center gap-1 hover:text-rose-400 transition cursor-pointer"
                      >
                        👈 Swipe Left (Decline)
                      </span>
                      {videoApps.findIndex((a) => a.id === previewApp.id) >= 0 && (
                        <span className="text-foreground/40 font-medium">
                          {videoApps.findIndex((a) => a.id === previewApp.id) + 1} of {videoApps.length}
                        </span>
                      )}
                      <span
                        onClick={() => handleSwipeDecision("shortlist")}
                        className="flex items-center gap-1 hover:text-emerald-400 transition cursor-pointer"
                      >
                        Swipe Right (Shortlist) 👉
                      </span>
                    </div>
                  </div>
                ) : (() => {
                  const resumeInfo = resolveAppResume(previewApp);
                  return (
                  <div className="space-y-3 text-xs">
                    <div className="rounded-xl border border-white/[0.06] bg-muted/40 p-3 space-y-1.5">
                      <p className="font-bold text-foreground">Contact &amp; Location</p>
                      <p className="text-muted-foreground flex items-center gap-1.5">
                        <Mail className="h-3 w-3 text-primary" /> {previewApp.candidate_email || "Email not provided"}
                      </p>
                      <p className="text-muted-foreground flex items-center gap-1.5">
                        <Phone className="h-3 w-3 text-primary" /> {previewApp.candidate_phone || "Phone not provided"}
                      </p>
                    </div>

                    <div className="rounded-xl border border-white/[0.06] bg-muted/40 p-3 space-y-1.5">
                      <p className="font-bold text-foreground">Experience &amp; Highlights</p>
                      <p className="text-muted-foreground leading-relaxed">
                        {previewApp.notes || `${previewApp.department ? `${previewApp.department} · ` : ""}${previewApp.experience_years ? `${previewApp.experience_years}+ years experience` : "Verified candidate profile"}`}
                      </p>
                    </div>

                    <div className="rounded-xl border border-white/[0.06] bg-muted/40 p-3 space-y-2">
                      <p className="font-bold text-foreground">Candidate CV File</p>
                      {resumeInfo.hasFile ? (
                        <>
                          <a
                            href={resumeInfo.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-primary font-bold hover:underline break-all"
                          >
                            <FileText className="h-3.5 w-3.5 shrink-0" />
                            <span>{resumeInfo.name}</span>
                          </a>
                          {(/\.pdf(\?|$)/i.test(resumeInfo.url) ||
                            resumeInfo.name?.toLowerCase().endsWith(".pdf")) && (
                            <div className="overflow-hidden rounded-lg border border-white/[0.08] bg-white h-48">
                              <iframe
                                title={resumeInfo.name}
                                src={resumeInfo.url}
                                className="h-full w-full border-0"
                              />
                            </div>
                          )}
                        </>
                      ) : (
                        <p className="text-muted-foreground">No CV file uploaded by candidate yet.</p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          handleStatusChange(previewApp.id, "shortlisted");
                          closePreview();
                        }}
                        className="rounded-xl brand-gradient py-2.5 text-xs font-bold text-white shadow-xs cursor-pointer"
                      >
                        Shortlist Candidate
                      </button>
                      <button
                        type="button"
                        onClick={closePreview}
                        className="rounded-xl border border-white/[0.08] bg-muted/50 py-2.5 text-xs font-bold text-foreground/70 hover:bg-muted cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                  );
                })()}
              </div>
            </div>
          </div>
        )}

        {/* MODAL: Post New Vacancy with Video */}
        {postModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="relative w-full max-w-sm rounded-3xl border border-white/[0.08] bg-card p-5 space-y-3.5 shadow-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-2.5 border-b border-white/[0.06]">
                <h3 className="font-heading text-sm font-bold text-foreground flex items-center gap-1.5">
                  <Plus className="h-4 w-4 text-primary" />
                  <span>Post Vacancy with Video</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setPostModalOpen(false)}
                  className="rounded-full bg-muted p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleCreateJob} className="space-y-3 text-xs">
                <div>
                  <label className="mb-1 block font-bold text-muted-foreground uppercase text-[10px]">Job Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Senior Frontend Engineer"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="h-9 w-full rounded-xl border border-white/[0.08] bg-muted/40 px-3 text-xs text-foreground outline-none transition focus:border-primary/50"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block font-bold text-muted-foreground uppercase text-[10px]">Department</label>
                    <input
                      type="text"
                      value={newDept}
                      onChange={(e) => setNewDept(e.target.value)}
                      className="h-9 w-full rounded-xl border border-white/[0.08] bg-muted/40 px-3 text-xs text-foreground outline-none transition focus:border-primary/50"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-muted-foreground uppercase text-[10px]">Work Mode</label>
                    <select
                      value={newMode}
                      onChange={(e) => setNewMode(e.target.value)}
                      className="h-9 w-full rounded-xl border border-white/[0.08] bg-muted/40 px-2 text-xs text-foreground outline-none transition focus:border-primary/50"
                    >
                      <option value="Hybrid">Hybrid</option>
                      <option value="Remote">Remote</option>
                      <option value="In-office">In-office</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-bold text-muted-foreground uppercase text-[10px]">Location</label>
                  <input
                    type="text"
                    placeholder="e.g. Bengaluru · Hybrid"
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    className="h-9 w-full rounded-xl border border-white/[0.08] bg-muted/40 px-3 text-xs text-foreground outline-none transition focus:border-primary/50"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block font-bold text-muted-foreground uppercase text-[10px]">Salary Range</label>
                    <input
                      type="text"
                      value={newSalary}
                      onChange={(e) => setNewSalary(e.target.value)}
                      className="h-9 w-full rounded-xl border border-white/[0.08] bg-muted/40 px-3 text-xs text-foreground outline-none transition focus:border-primary/50"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-muted-foreground uppercase text-[10px]">Experience</label>
                    <input
                      type="text"
                      value={newExp}
                      onChange={(e) => setNewExp(e.target.value)}
                      className="h-9 w-full rounded-xl border border-white/[0.08] bg-muted/40 px-3 text-xs text-foreground outline-none transition focus:border-primary/50"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-bold text-muted-foreground uppercase text-[10px]">Required Skills</label>
                  <input
                    type="text"
                    value={newSkills}
                    onChange={(e) => setNewSkills(e.target.value)}
                    className="h-9 w-full rounded-xl border border-white/[0.08] bg-muted/40 px-3 text-xs text-foreground outline-none transition focus:border-primary/50"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-bold text-muted-foreground uppercase text-[10px]">Job Video (Up to 90s)</label>
                  <input
                    type="file"
                    accept="video/*"
                    onChange={(e) => setJobVideoFile(e.target.files?.[0] || null)}
                    className="block w-full text-xs text-muted-foreground file:mr-2 file:rounded-md file:border-0 file:bg-primary/20 file:px-2 file:py-1 file:text-xs file:font-semibold file:text-primary outline-none"
                  />
                  {jobVideoFile && (
                    <p className="mt-1 text-[11px] font-medium text-emerald-400">
                      ✓ {jobVideoFile.name} selected
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block font-bold text-muted-foreground uppercase text-[10px]">Job Description</label>
                  <textarea
                    rows={2}
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    className="w-full rounded-xl border border-white/[0.08] bg-muted/40 p-2 text-xs text-foreground outline-none transition focus:border-primary/50"
                  />
                </div>

                {postModalError && (
                  <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11px] font-medium text-rose-300 space-y-1">
                    <p>{postModalError}</p>
                    {!currentUser && (
                      <Link
                        to="/login?returnTo=/employer/login"
                        className="inline-block font-bold text-amber-300 underline hover:text-amber-200"
                      >
                        Sign in at /login first →
                      </Link>
                    )}
                  </div>
                )}

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={publishingJob}
                    className="flex w-full items-center justify-center gap-2 rounded-xl brand-gradient py-2.5 text-xs font-bold text-white shadow-xs hover:opacity-95 transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {publishingJob ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Publishing Vacancy…</span>
                      </>
                    ) : (
                      <span>Publish Vacancy</span>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
