import React, { useState, useEffect, useMemo, useRef } from "react";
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
  Calendar,
  Play,
  X,
  FileText,
  PauseCircle,
  PlayCircle,
  Sparkles,
  UserCheck,
  Check,
  MapPin,
  TrendingUp,
  Download,
  Star,
  ThumbsUp,
  ThumbsDown,
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  Filter,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  ChevronDown,
  BarChart2,
  RotateCcw
} from "lucide-react";
import BrandMark from "@/components/brand/BrandMark";
import { base44 } from "@/api/base44Client";

export default function RecruiterWebDashboard() {
  const navigate = useNavigate();

  // Primary Data State
  const [currentUser, setCurrentUser] = useState(null);
  const [vacancies, setVacancies] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  // Active View Tab: 'pipeline' | 'vacancies' | 'theater' | 'analytics'
  const [activeTab, setActiveTab] = useState("pipeline");
  const [statusFilter, setStatusFilter] = useState("all");
  const [jobFilter, setJobFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("match"); // 'match' | 'clock' | 'name'

  // Single Exclusive Preview State: null | 'video' | 'cv'
  const [previewType, setPreviewType] = useState(null); // 'video' | 'cv' | null
  const [previewApp, setPreviewApp] = useState(null); // Currently selected candidate application
  const [popupAnimationState, setPopupAnimationState] = useState("closed"); // 'closed' | 'opening' | 'open' | 'closing' | 'switching'
  const [popupMode, setPopupMode] = useState("docked"); // 'docked' | 'centered'
  const [cvZoom, setCvZoom] = useState(100);
  const [postJobModalOpen, setPostJobModalOpen] = useState(false);
  const [interviewModalApp, setInterviewModalApp] = useState(null);
  const [clockReviewModalOpen, setClockReviewModalOpen] = useState(false);
  const [clockSearchQuery, setClockSearchQuery] = useState("");
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const workspaceMenuRef = useRef(null);
  const [toastMessage, setToastMessage] = useState("");
  const [statusMenuId, setStatusMenuId] = useState(null);

  const closeTimerRef = useRef(null);
  const switchTimerRef = useRef(null);

  // Exclusive Preview Handlers with smooth animation
  const closePreview = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    if (switchTimerRef.current) clearTimeout(switchTimerRef.current);
    setPopupAnimationState("closing");
    closeTimerRef.current = setTimeout(() => {
      setPreviewType(null);
      setPreviewApp(null);
      setPopupAnimationState("closed");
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

    // Clicking the active preview button again closes the preview
    if (previewType === type && previewApp?.id === app.id && popupAnimationState !== "closing") {
      closePreview();
      return;
    }

    // If a preview is already open (switching from video to cv, cv to video, or switching candidate)
    if (previewType && popupAnimationState !== "closed" && popupAnimationState !== "closing") {
      setPopupAnimationState("switching");
      switchTimerRef.current = setTimeout(() => {
        setPreviewType(type);
        setPreviewApp(app);
        setPopupAnimationState("open");
      }, 160);
      return;
    }

    // Opening fresh from closed state
    setPreviewApp(app);
    setPreviewType(type);
    setPopupAnimationState("opening");
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setPopupAnimationState("open");
      });
    });
  };

  // Video Applications for Theater and Swipe Queue
  const videoApps = useMemo(() => {
    return applications.filter((a) => a.video_pitch_url || a.video_url);
  }, [applications]);

  // Swipe Left/Right Gesture States for Video Pitch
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

  // Video Theater State
  const [theaterActiveIndex, setTheaterActiveIndex] = useState(0);
  const [theaterNotes, setTheaterNotes] = useState({});
  const [theaterRatings, setTheaterRatings] = useState({});

  // New Job Form State
  const [newTitle, setNewTitle] = useState("");
  const [newDept, setNewDept] = useState("Technology");
  const [newType, setNewType] = useState("Full-time");
  const [newMode, setNewMode] = useState("Hybrid");
  const [newLocation, setNewLocation] = useState("Bengaluru / Mumbai · India");
  const [newSalary, setNewSalary] = useState("₹18,00,000 - ₹28,00,000");
  const [newExp, setNewExp] = useState("3-5 years");
  const [newSkills, setNewSkills] = useState("React, TypeScript, Node.js, System Design");
  const [newDesc, setNewDesc] = useState("We are looking for a strong engineer to scale our core platform, collaborate with product designers, and deliver modern high-performance interfaces.");

  // Interview Form State
  const [interviewDate, setInterviewDate] = useState("2026-11-25");
  const [interviewTime, setInterviewTime] = useState("14:30");
  const [interviewType, setInterviewType] = useState("Technical Round (Google Meet)");
  const [interviewNotes, setInterviewNotes] = useState("Discuss past projects, architecture design, and video pitch highlights.");

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 3500);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const user = await base44.auth.me().catch(() => null);
      setCurrentUser(user);

      const jobsRes = await base44.entities.Job.filter({}, { limit: 50 });
      setVacancies(jobsRes?.items || jobsRes || []);

      let apps = await base44.entities.Application.filter({}, { limit: 100 });
      // Ensure candidates are assigned to the new Joining Update stage if not yet seeded
      const hasJoining = (apps || []).some((a) => a.status === "joining" || a.status === "accepted");
      if (!hasJoining && apps && apps.length > 0) {
        apps = apps.map((a) => {
          if (a.id === "app-112") {
            return {
              ...a,
              status: "joining",
              joining_date: "2026-12-05",
              joining_status: "Offer Accepted · Background Verification In Progress",
            };
          }
          if (a.id === "app-120") {
            return {
              ...a,
              status: "joining",
              joining_date: "2026-12-18",
              joining_status: "Offer Accepted · Pre-boarding documentation complete",
            };
          }
          return a;
        });
        base44.entities.Application.update("app-112", {
          status: "joining",
          joining_date: "2026-12-05",
          joining_status: "Offer Accepted · Background Verification In Progress",
        }).catch(() => {});
        base44.entities.Application.update("app-120", {
          status: "joining",
          joining_date: "2026-12-18",
          joining_status: "Offer Accepted · Pre-boarding documentation complete",
        }).catch(() => {});
      }
      setApplications(apps || []);
    } catch (err) {
      console.warn("Failed to load recruiter data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleStatusChange = async (appId, newStatus) => {
    try {
      await base44.entities.Application.update(appId, { status: newStatus });
      setApplications((prev) =>
        prev.map((a) => (a.id === appId ? { ...a, status: newStatus } : a))
      );
      const stageLabel =
        newStatus === "shortlisted" ? "Shortlisted" :
        newStatus === "interview" ? "Interview Process" :
        newStatus === "offered" ? "Offers" :
        newStatus === "joining" ? "Joining Update" :
        newStatus === "rejected" ? "Rejected" : "Applied (Pending)";
      if (newStatus === "rejected") {
        showToast("Candidate marked as Rejected and removed from active pipeline stages");
      } else {
        showToast(`Candidate moved to ${stageLabel} stage`);
      }
    } catch (err) {
      showToast("Error updating candidate status");
    }
  };

  const handleToggleJob = async (jobId, currentActive) => {
    try {
      await base44.entities.Job.update(jobId, { is_active: !currentActive });
      setVacancies((prev) =>
        prev.map((j) => (j.id === jobId ? { ...j, is_active: !currentActive } : j))
      );
      showToast(!currentActive ? "Vacancy reactivated" : "Vacancy paused");
    } catch (err) {
      showToast("Error updating vacancy");
    }
  };

  const handleCreateJob = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    try {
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
        is_active: true
      });

      setVacancies((prev) => [created, ...prev]);
      setPostJobModalOpen(false);
      setNewTitle("");
      showToast("New vacancy published successfully to job board!");
    } catch (err) {
      showToast("Failed to publish vacancy");
    }
  };

  const handleScheduleInterview = (e) => {
    e.preventDefault();
    if (!interviewModalApp) return;
    handleStatusChange(interviewModalApp.id, "interview");
    showToast(`Interview scheduled with ${interviewModalApp.candidate_name || interviewModalApp.applicant_name} for ${interviewDate} at ${interviewTime}!`);
    setInterviewModalApp(null);
  };

  // 48-Hour Clock Calculation
  const getClockStatus = (appliedAt) => {
    if (!appliedAt) return { label: "On Track", color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20", urgent: false, hoursLeft: 48 };
    const elapsedHours = (Date.now() - new Date(appliedAt).getTime()) / (1000 * 60 * 60);
    const remaining = Math.max(0, 48 - elapsedHours);
    if (remaining <= 0) return { label: "Overdue", color: "text-rose-400 bg-rose-500/10 border-rose-500/20", urgent: true, hoursLeft: 0 };
    if (remaining <= 12) return { label: `${Math.round(remaining)}h left`, color: "text-amber-400 bg-amber-500/10 border-amber-500/20", urgent: true, hoursLeft: remaining };
    return { label: `${Math.round(remaining)}h remaining`, color: "text-primary bg-primary/10 border-primary/20", urgent: false, hoursLeft: remaining };
  };

  // Dynamic Candidate Stage Counts
  const tabCounts = useMemo(() => {
    return {
      all: applications.length,
      shortlisted: applications.filter((a) => a.status === "shortlisted").length,
      interview: applications.filter((a) => a.status === "interview" || a.status === "interviewing" || a.status === "scheduled").length,
      offered: applications.filter((a) => a.status === "offered" || a.status === "offer_made" || a.status === "offer").length,
      joining: applications.filter((a) => a.status === "joining" || a.status === "accepted" || a.status === "hired" || a.status === "joined").length,
    };
  }, [applications]);

  // Filtered & Sorted Applications according to Active Stage Tab
  const filteredApps = useMemo(() => {
    let list = applications.filter((app) => {
      // Stage Filter: map tabs to underlying candidate pipeline statuses
      let matchesStatus = true;
      if (statusFilter === "shortlisted") {
        matchesStatus = app.status === "shortlisted";
      } else if (statusFilter === "interview") {
        matchesStatus = app.status === "interview" || app.status === "interviewing" || app.status === "scheduled";
      } else if (statusFilter === "offered") {
        matchesStatus = app.status === "offered" || app.status === "offer_made" || app.status === "offer";
      } else if (statusFilter === "joining") {
        matchesStatus = app.status === "joining" || app.status === "accepted" || app.status === "hired" || app.status === "joined";
      } else if (statusFilter === "rejected") {
        matchesStatus = app.status === "rejected" || app.status === "declined";
      } else {
        // "all" - displays all candidates in the candidate pool
        matchesStatus = true;
      }

      const matchesJob = jobFilter === "all" || app.job_id === jobFilter;
      const candidateName = app.candidate_name || app.applicant_name || "";
      const matchesQuery = !searchQuery ||
        candidateName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (app.job_title || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (app.skills || []).some((s) => s.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesStatus && matchesJob && matchesQuery;
    });

    const sortList = (items) => {
      return [...items].sort((a, b) => {
        if (sortBy === "clock") {
          const tA = new Date(a.applied_at || 0).getTime();
          const tB = new Date(b.applied_at || 0).getTime();
          return tA - tB;
        } else if (sortBy === "name") {
          return (a.candidate_name || "").localeCompare(b.candidate_name || "");
        }
        // default: sort by match score descending
        return (b.match_score || 0) - (a.match_score || 0);
      });
    };

    if (statusFilter === "all") {
      // Arranged based on pipeline status in exact requested order:
      // 1st: Shortlisted
      // 2nd: Interview Process
      // 3rd: Offers
      // 4th: Joining Update
      // 5th: Applied / Pending Initial Review (if any active)
      // 6th: Rejected Candidates (at the bottom of All Candidates)
      const shortlisted = sortList(list.filter((a) => a.status === "shortlisted"));
      const interview = sortList(list.filter((a) => a.status === "interview" || a.status === "interviewing" || a.status === "scheduled"));
      const offered = sortList(list.filter((a) => a.status === "offered" || a.status === "offer_made" || a.status === "offer"));
      const joining = sortList(list.filter((a) => a.status === "joining" || a.status === "accepted" || a.status === "hired" || a.status === "joined"));
      const applied = sortList(list.filter((a) => !a.status || a.status === "applied" || a.status === "pending"));
      const rejected = sortList(list.filter((a) => a.status === "rejected" || a.status === "declined"));

      const groups = [
        {
          key: "shortlisted",
          label: "Shortlisted",
          stageNum: "1",
          hint: "Stage 1 · Review complete & approved",
          dotColor: "bg-emerald-500",
          badgeColor: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",
          apps: shortlisted,
        },
        {
          key: "interview",
          label: "Interview Process",
          stageNum: "2",
          hint: "Stage 2 · Interviews ongoing or scheduled",
          dotColor: "bg-purple-500",
          badgeColor: "bg-purple-500/10 text-purple-400 border border-purple-500/20",
          apps: interview,
        },
        {
          key: "offered",
          label: "Offers",
          stageNum: "3",
          hint: "Stage 3 · Job offers extended",
          dotColor: "bg-primary",
          badgeColor: "bg-primary/10 text-primary border border-primary/20",
          apps: offered,
        },
        {
          key: "joining",
          label: "Joining Update",
          stageNum: "4",
          hint: "Stage 4 · Pre-boarding & onboarding track",
          dotColor: "bg-teal-500",
          badgeColor: "bg-teal-500/10 text-teal-400 border border-teal-500/20",
          apps: joining,
        },
        ...(applied.length > 0 ? [{
          key: "applied",
          label: "Applied / Pending Initial Review",
          stageNum: "•",
          hint: "Awaiting initial pitch & CV review",
          dotColor: "bg-amber-500",
          badgeColor: "bg-amber-500/10 text-amber-400 border border-amber-500/20",
          apps: applied,
        }] : []),
        {
          key: "rejected",
          label: "Rejected Candidates",
          stageNum: "✕",
          hint: "Declined / archived from active pipeline",
          dotColor: "bg-rose-500",
          badgeColor: "bg-rose-500/10 text-rose-400 border border-rose-500/20",
          isRejected: true,
          apps: rejected,
        },
      ];

      const flat = [...shortlisted, ...interview, ...offered, ...joining, ...applied, ...rejected];
      flat.isGrouped = true;
      flat.groups = groups;
      return flat;
    }

    const sortedFlat = sortList(list);
    sortedFlat.isGrouped = false;
    sortedFlat.groups = [];
    return sortedFlat;
  }, [applications, statusFilter, jobFilter, searchQuery, sortBy]);

  // Click-outside listener for Workspace Dropdown Menu & Candidate Status Dropdowns
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (workspaceMenuRef.current && !workspaceMenuRef.current.contains(e.target)) {
        setWorkspaceMenuOpen(false);
      }
      if (!e.target.closest(".status-menu-container")) {
        setStatusMenuId(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Keyboard listener: Esc closes modals & dropdown, Arrow keys trigger swipe decisions
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        if (workspaceMenuOpen) setWorkspaceMenuOpen(false);
        if (clockReviewModalOpen) setClockReviewModalOpen(false);
        if (statusMenuId) setStatusMenuId(null);
      }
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
  }, [workspaceMenuOpen, clockReviewModalOpen, previewApp, previewType, swipeAnim, videoApps]);

  // 48h Pending Review Candidates
  const pending48hApps = useMemo(() => {
    return applications.filter((a) => a.status === "applied" || a.status === "pending");
  }, [applications]);

  const filtered48hApps = useMemo(() => {
    let list = pending48hApps;
    if (clockSearchQuery.trim()) {
      const q = clockSearchQuery.toLowerCase();
      list = list.filter((app) => {
        const name = (app.candidate_name || app.applicant_name || "").toLowerCase();
        const role = (app.job_title || "").toLowerCase();
        return name.includes(q) || role.includes(q);
      });
    }
    // Sort by SLA urgency: lowest hours remaining (and overdue) first
    return [...list].sort((a, b) => {
      const clockA = getClockStatus(a.applied_at);
      const clockB = getClockStatus(b.applied_at);
      return clockA.hoursLeft - clockB.hoursLeft;
    });
  }, [pending48hApps, clockSearchQuery]);

  const currentTheaterApp = videoApps[theaterActiveIndex] || videoApps[0];
  const availableResumeUrls = [
    "/resumes/Pooja_Varma_CV_2026.pdf",
    "/resumes/Arjun_Mehta_Lead_Frontend_CV.pdf",
    "/resumes/Sneha_Kapoor_Design_Portfolio.pdf",
    "/resumes/Vikram_M_Recruiter_Resume.pdf",
  ];
  const resumeUrl = availableResumeUrls.includes(previewApp?.resume_url)
    ? previewApp.resume_url
    : "/resumes/sample-cv.pdf";

  // Helper to render an aligned candidate row with pipeline actions & dropdown
  const renderCandidateRow = (app, index, totalInList, isRejectedGroup = false) => {
    const clock = getClockStatus(app.applied_at);
    const candidateName = app.candidate_name || app.applicant_name || "Applicant";
    const isAppRejected = app.status === "rejected" || app.status === "declined" || isRejectedGroup;

    return (
      <tr
        key={app.id}
        className={`candidate-row transition-colors border-b border-border/20 ${
          isAppRejected
            ? "bg-rose-500/[0.02] hover:bg-rose-500/[0.05]"
            : "hover:bg-muted/30"
        } ${statusMenuId === app.id ? "relative z-40" : ""}`}
      >
        {/* Candidate Profile */}
        <td className="py-2.5 px-3.5 align-middle">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold ${
                isAppRejected
                  ? "bg-rose-500/10 text-rose-400 border border-rose-500/25"
                  : "bg-muted/70 text-foreground/80 border border-border/40"
              }`}
            >
              {candidateName
                .split(" ")
                .map((n) => n[0])
                .join("") || "CA"}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <p className={`font-semibold text-xs truncate max-w-[145px] ${isAppRejected ? "text-foreground/80" : "text-foreground"}`}>
                  {candidateName}
                </p>
                {isAppRejected && (
                  <span className="rounded px-1.5 py-0.2 text-[9px] font-semibold uppercase tracking-wider bg-rose-500/10 border border-rose-500/20 text-rose-400">
                    Rejected
                  </span>
                )}
              </div>
              <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5 truncate font-normal">
                <MapPin className="h-2.5 w-2.5 shrink-0 text-muted-foreground/70" />
                <span className="truncate">{app.location || "Mumbai, India"}</span>
              </p>
              {(app.status === "joining" || app.status === "accepted" || app.status === "hired") && (
                <div className="mt-0.5 flex items-center gap-1 text-[10px] font-medium text-teal-400 truncate">
                  <Calendar className="h-2.5 w-2.5 shrink-0" />
                  <span className="truncate">Joining: {app.joining_date || "Dec 15"}</span>
                </div>
              )}
            </div>
          </div>
        </td>

        {/* Role */}
        <td className="py-2.5 px-3 align-middle">
          <p className="font-medium text-foreground text-xs leading-snug line-clamp-2">{app.job_title}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5 font-normal">{app.department || "Engineering"}</p>
        </td>

        {/* Match Score */}
        <td className="py-2.5 px-2 align-middle text-center">
          <div className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-xs font-semibold text-emerald-400 whitespace-nowrap">
            <span>{app.match_score || 92}%</span>
            <span className="text-[10px] text-emerald-500/70 font-normal">Match</span>
          </div>
        </td>

        {/* 48h Clock */}
        <td className="py-2.5 px-2 align-middle whitespace-nowrap">
          {isAppRejected ? (
            <span className="inline-flex items-center gap-1 rounded-md border border-border/30 bg-muted/30 px-2 py-0.5 text-xs font-normal text-muted-foreground whitespace-nowrap">
              <Clock className="h-3 w-3 text-muted-foreground/70" />
              <span>Closed</span>
            </span>
          ) : (
            <span
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${clock.color}`}
              title={clock.urgent ? "Action Needed: 48h SLA response due soon" : undefined}
            >
              <Clock className="h-3 w-3 shrink-0" />
              <span>{clock.label}</span>
            </span>
          )}
        </td>

        {/* Pitch Video & Resume Buttons */}
        <td className="py-2.5 px-2 align-middle whitespace-nowrap">
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <button
              type="button"
              onClick={() => handleTogglePreview("video", app)}
              className={`h-7 rounded-md px-2 text-xs font-medium border transition-colors whitespace-nowrap flex items-center gap-1 ${
                previewType === "video" && previewApp?.id === app.id
                  ? "border-primary bg-primary text-white shadow-xs"
                  : "border-border/40 bg-muted/20 text-foreground/80 hover:bg-muted/50 hover:text-foreground"
              }`}
              title={
                previewType === "video" && previewApp?.id === app.id
                  ? "Close Video Pitch"
                  : "Watch 60s Video Pitch"
              }
            >
              <Play className="h-2.5 w-2.5 fill-current" />
              <span>Pitch</span>
            </button>

            <button
              type="button"
              onClick={() => handleTogglePreview("cv", app)}
              className={`h-7 rounded-md px-2 text-xs font-medium border transition-colors whitespace-nowrap flex items-center gap-1 ${
                previewType === "cv" && previewApp?.id === app.id
                  ? "border-primary bg-primary text-white shadow-xs"
                  : "border-border/40 bg-muted/20 text-foreground/80 hover:bg-muted/50 hover:text-foreground"
              }`}
              title={
                previewType === "cv" && previewApp?.id === app.id
                  ? "Close CV Preview"
                  : "View Full CV"
              }
            >
              <FileText className="h-2.5 w-2.5 text-muted-foreground" />
              <span>CV</span>
            </button>
          </div>
        </td>

        {/* Stage Selector */}
        <td className={`py-2.5 px-2 align-middle whitespace-nowrap ${statusMenuId === app.id ? "relative z-50" : ""}`}>
          <div className="relative inline-block status-menu-container">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setStatusMenuId((openId) => openId === app.id ? null : app.id);
              }}
              className={`inline-flex h-7 min-w-[124px] items-center justify-between gap-1.5 rounded-md border px-2 text-left text-xs font-medium transition-colors whitespace-nowrap ${
                app.status === "shortlisted" ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/15" :
                app.status === "interview" ? "border-purple-500/30 bg-purple-500/10 text-purple-400 hover:bg-purple-500/15" :
                app.status === "offered" ? "border-primary/30 bg-primary/10 text-primary hover:bg-primary/15" :
                app.status === "joining" ? "border-teal-500/30 bg-teal-500/10 text-teal-400 hover:bg-teal-500/15" :
                app.status === "rejected" ? "border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/15" :
                "border-amber-500/30 bg-amber-500/10 text-amber-400 hover:bg-amber-500/15"
              }`}
              aria-haspopup="listbox"
              aria-expanded={statusMenuId === app.id}
            >
              <span className="flex items-center gap-1.5 truncate max-w-[95px]">
                <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                  app.status === "shortlisted" ? "bg-emerald-400" :
                  app.status === "interview" ? "bg-purple-400" :
                  app.status === "offered" ? "bg-primary" :
                  app.status === "joining" ? "bg-teal-400" :
                  app.status === "rejected" ? "bg-rose-400" : "bg-amber-400"
                }`} />
                <span className="truncate">{
                  app.status === "shortlisted" ? "Shortlisted" :
                  app.status === "interview" ? "Interview" :
                  app.status === "offered" ? "Offers" :
                  app.status === "joining" ? "Joining" :
                  app.status === "rejected" ? "Rejected" : "Applied"
                }</span>
              </span>
              <ChevronDown className={`h-3 w-3 shrink-0 text-muted-foreground transition-transform duration-150 ${statusMenuId === app.id ? "rotate-180" : ""}`} />
            </button>

            {statusMenuId === app.id && (
              <div
                className={`status-menu absolute left-0 ${
                  index >= totalInList - 2 && totalInList > 3
                    ? "bottom-[calc(100%+6px)] origin-bottom-left"
                    : "top-[calc(100%+6px)] origin-top-left"
                } z-50 w-48 overflow-hidden rounded-lg border border-border/40 bg-card p-1 shadow-xl backdrop-blur-xl`}
                role="listbox"
              >
                {[
                  ["shortlisted", "Shortlisted", "text-emerald-400", "bg-emerald-400"],
                  ["interview", "Interview Process", "text-purple-400", "bg-purple-400"],
                  ["offered", "Offers", "text-primary", "bg-primary"],
                  ["joining", "Joining Update", "text-teal-400", "bg-teal-400"],
                  ["applied", "Applied (Pending)", "text-amber-400", "bg-amber-400"],
                  ["rejected", "Rejected", "text-rose-400", "bg-rose-400"],
                ].map(([value, label, color, dotColor]) => (
                  <button
                    key={value}
                    type="button"
                    role="option"
                    aria-selected={(app.status || "applied") === value}
                    onClick={() => {
                      handleStatusChange(app.id, value);
                      setStatusMenuId(null);
                    }}
                    className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-foreground/80 transition hover:bg-muted hover:text-foreground ${
                      (app.status || "applied") === value ? "bg-muted/70 text-foreground" : ""
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
                      <span>{label}</span>
                    </span>
                    {(app.status || "applied") === value && <span className={`text-[10px] font-semibold ${color}`}>Current</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        </td>

        {/* Action Buttons */}
        <td className="py-2.5 px-3.5 align-middle text-right whitespace-nowrap">
          <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
            <button
              onClick={() => setInterviewModalApp(app)}
              className="h-7 rounded-md border border-border/40 bg-muted/20 px-2.5 text-xs font-medium text-foreground/80 hover:bg-muted/50 hover:text-foreground transition-colors"
              title="Schedule Interview"
            >
              Schedule
            </button>
            <button
              onClick={() => handleStatusChange(app.id, "shortlisted")}
              className="h-7 w-7 rounded-md border border-emerald-500/25 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 flex items-center justify-center transition-colors"
              title={isAppRejected ? "Restore to Shortlisted" : "Quick Move to Shortlisted"}
            >
              <Check className="h-3.5 w-3.5" />
            </button>
            {!isAppRejected ? (
              <button
                onClick={() => handleStatusChange(app.id, "rejected")}
                className="h-7 w-7 rounded-md border border-rose-500/25 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 flex items-center justify-center transition-colors"
                title="Mark as Rejected"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <span
                className="h-7 px-2 rounded-md bg-rose-500/10 border border-rose-500/20 text-xs font-medium text-rose-400/80 flex items-center justify-center cursor-default"
                title="Candidate is currently Rejected"
              >
                Declined
              </span>
            )}
          </div>
        </td>
      </tr>
    );
  };

  return (
    <div className="hru-dashboard min-h-screen bg-background text-foreground flex flex-col font-sans selection:bg-primary/20">
      {/* Toast Banner */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-3 rounded-2xl bg-foreground px-5 py-3 text-xs font-bold text-background shadow-2xl animate-in fade-in slide-in-from-top-3 duration-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Modern Floating Navbar */}
      <header className="sticky top-4 z-40 mx-auto w-[calc(100%-2rem)] sm:w-[calc(100%-3rem)] max-w-7xl rounded-xl bg-card/80 backdrop-blur-xl px-5 py-3 border border-border/30 shadow-xs transition-all">
        <div className="flex items-center justify-between">
          {/* Brand Logo */}
          <Link to="/landing" className="flex items-center gap-2 press" title="Recruvate Home">
            <BrandMark size="sm" />
          </Link>

          {/* Recruiter Profile */}
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted/70 border border-border/40 text-xs font-semibold text-foreground/90">
              PS
            </div>
            <div className="text-left">
              <p className="text-xs font-semibold text-foreground leading-tight">Priya Sharma</p>
              <p className="text-[11px] text-muted-foreground font-normal">Lead Recruiter</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-6 py-8 space-y-7">
        {/* Navigation Tabs Bar */}
        <div className="dashboard-intro relative z-40 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-primary">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              Talent workspace
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Hiring overview</h1>
                <p className="mt-1 text-xs text-muted-foreground font-normal">A focused view of your candidate pipeline and next decisions.</p>
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground lg:hidden">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {filteredApps.length} candidates in view
              </div>
            </div>
          </div>
          {/* SINGLE UNIFIED WORKSPACE MENU BUTTON (Navigation Tabs + Live Metrics combined) */}
          <div className="relative z-50 shrink-0" ref={workspaceMenuRef}>
            <button
              type="button"
              onClick={() => setWorkspaceMenuOpen((prev) => !prev)}
              className="group flex items-center gap-3 rounded-lg border border-border/30 bg-card/80 px-3.5 py-2 text-xs font-medium text-foreground shadow-xs transition-all duration-150 hover:bg-card hover:border-border/60 cursor-pointer"
              aria-expanded={workspaceMenuOpen}
              title="Workspace Views & Metrics"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-muted/60 border border-border/40 text-foreground/80 shrink-0">
                {activeTab === "pipeline" && <Users className="h-4 w-4" />}
                {activeTab === "vacancies" && <Briefcase className="h-4 w-4" />}
                {activeTab === "theater" && <Video className="h-4 w-4" />}
                {activeTab === "analytics" && <TrendingUp className="h-4 w-4" />}
              </div>

              <div className="text-left">
                <span className="block text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  Workspace View & Metrics
                </span>
                <span className="font-heading font-semibold text-xs text-foreground">
                  {activeTab === "pipeline" && `Candidate Pipeline (${applications.length})`}
                  {activeTab === "vacancies" && `Active Vacancies (${vacancies.length})`}
                  {activeTab === "theater" && `Video Pitch Theater (${videoApps.length})`}
                  {activeTab === "analytics" && "Hiring Insights"}
                </span>
              </div>

              <div className="flex items-center gap-2 pl-2">
                <span className="rounded-md bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 text-xs font-semibold text-amber-500">
                  {pending48hApps.length} Due
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-muted-foreground transition-transform duration-150 ${
                    workspaceMenuOpen ? "rotate-180 text-primary" : "group-hover:translate-y-0.5"
                  }`}
                />
              </div>
            </button>

            {/* UNIFIED POPUP DROPDOWN (Views, Metrics, and Reload) */}
            {workspaceMenuOpen && (
              <div className="absolute right-0 top-full mt-2 z-50 w-84 sm:w-96 rounded-xl bg-card border border-border/40 shadow-xl p-3.5 space-y-3.5 animate-in fade-in slide-in-from-top-1 duration-150">
                {/* Section 1: Navigation Tabs */}
                <div>
                  <div className="mb-2 px-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Switch Workspace View
                  </div>
                  <div className="space-y-1">
                    {[
                      {
                        key: "pipeline",
                        label: "Candidate Pipeline",
                        count: applications.length,
                        desc: "Review candidates & recruitment stages",
                        icon: Users,
                      },
                      {
                        key: "vacancies",
                        label: "Active Vacancies",
                        count: vacancies.length,
                        desc: "Manage roles, requisitions & job specs",
                        icon: Briefcase,
                      },
                      {
                        key: "theater",
                        label: "Video Pitch Theater",
                        count: videoApps.length,
                        desc: "Full-screen candidate video intros",
                        icon: Video,
                      },
                      {
                        key: "analytics",
                        label: "Hiring Insights",
                        count: null,
                        desc: "SLA compliance, response times & velocity",
                        icon: TrendingUp,
                      },
                    ].map((tab) => {
                      const Icon = tab.icon;
                      const isActive = activeTab === tab.key;
                      return (
                        <button
                          key={tab.key}
                          type="button"
                          onClick={() => {
                            setActiveTab(tab.key);
                            setWorkspaceMenuOpen(false);
                          }}
                          className={`w-full flex items-center justify-between p-2 rounded-lg transition-colors text-left ${
                            isActive
                              ? "bg-primary text-white shadow-xs font-medium"
                              : "hover:bg-muted/60 text-foreground/80 font-normal"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${
                                isActive ? "bg-white/20 text-white" : "bg-muted text-foreground/70"
                              }`}
                            >
                              <Icon className="h-3.5 w-3.5" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-medium truncate leading-tight">{tab.label}</p>
                              <p
                                className={`text-[11px] truncate ${
                                  isActive ? "text-white/80" : "text-muted-foreground"
                                }`}
                              >
                                {tab.desc}
                              </p>
                            </div>
                          </div>
                          {tab.count !== null && (
                            <span
                              className={`ml-2 shrink-0 rounded px-1.5 py-0.2 text-[10px] font-semibold ${
                                isActive ? "bg-white/20 text-white" : "bg-muted text-muted-foreground"
                              }`}
                            >
                              {tab.count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Section 2: Quick Metrics Summary (Clickable tiles) */}
                <div>
                  <div className="mb-2 px-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Live Metrics & Actions
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {/* Metric 1 */}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab("vacancies");
                        setWorkspaceMenuOpen(false);
                      }}
                      className="flex flex-col p-2.5 rounded-lg bg-muted/30 hover:bg-muted/50 border border-border/20 transition-colors text-left"
                    >
                      <span className="text-[10px] font-medium text-muted-foreground uppercase">Vacancies</span>
                      <span className="font-heading text-lg font-semibold text-foreground mt-0.5">
                        {vacancies.filter((v) => v.is_active).length} Active
                      </span>
                      <span className="text-[10px] text-emerald-400 font-medium mt-0.5">+2 new roles</span>
                    </button>

                    {/* Metric 2 */}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab("pipeline");
                        setStatusFilter("all");
                        setWorkspaceMenuOpen(false);
                      }}
                      className="flex flex-col p-2.5 rounded-lg bg-muted/30 hover:bg-muted/50 border border-border/20 transition-colors text-left"
                    >
                      <span className="text-[10px] font-medium text-muted-foreground uppercase">Applicants</span>
                      <span className="font-heading text-lg font-semibold text-foreground mt-0.5">
                        {applications.length} Total
                      </span>
                      <span className="text-[10px] text-primary font-medium mt-0.5">
                        {applications.filter((a) => a.status === "shortlisted").length} shortlisted
                      </span>
                    </button>

                    {/* Metric 3 */}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab("theater");
                        setWorkspaceMenuOpen(false);
                      }}
                      className="flex flex-col p-2.5 rounded-lg bg-muted/30 hover:bg-muted/50 border border-border/20 transition-colors text-left"
                    >
                      <span className="text-[10px] font-medium text-muted-foreground uppercase">Pitches</span>
                      <span className="font-heading text-lg font-semibold text-foreground mt-0.5">
                        {videoApps.length} Videos
                      </span>
                      <span className="text-[10px] text-purple-400 font-medium mt-0.5">100% verified</span>
                    </button>

                    {/* Metric 4: 48h Clock Due Button */}
                    <button
                      type="button"
                      onClick={() => {
                        setWorkspaceMenuOpen(false);
                        setClockReviewModalOpen(true);
                      }}
                      className="flex flex-col p-2.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/15 border border-amber-500/20 transition-colors text-left"
                    >
                      <span className="text-[10px] font-medium text-amber-500 uppercase flex items-center justify-between">
                        <span>48h SLA</span>
                        <Clock className="h-3 w-3 text-amber-500" />
                      </span>
                      <span className="font-heading text-lg font-semibold text-amber-500 mt-0.5">
                        {pending48hApps.length} Due
                      </span>
                      <span className="text-[10px] text-amber-400 font-medium mt-0.5 flex items-center gap-0.5">
                        Review list
                        <ArrowRight className="h-2.5 w-2.5" />
                      </span>
                    </button>
                  </div>
                </div>

                {/* Section 3: Reset / Reload Demo Candidates */}
                <div className="pt-1 flex items-center justify-between text-xs text-muted-foreground">
                  <span className="text-[11px] text-muted-foreground/70">
                    {filteredApps.length} candidates in view
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      base44.resetDemoData();
                      loadData();
                      showToast("Refreshed all 25 sample candidates!");
                      setWorkspaceMenuOpen(false);
                    }}
                    className="flex items-center gap-1.5 text-[11px] font-medium text-primary hover:underline cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Reload 25 Demo Candidates</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* TAB 1: CANDIDATE PIPELINE */}
        {activeTab === "pipeline" && (
          <div className="space-y-4">
            {/* Filter and Search Toolbar */}
            <div className="pipeline-toolbar rounded-xl border border-border/30 bg-card/60 p-2.5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5">
              {/* Search Bar */}
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search candidate name, role, or skills (e.g. React, ATS, Design)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-9 w-full rounded-lg border border-border/30 bg-muted/30 pl-10 pr-3 text-xs font-normal text-foreground placeholder:text-muted-foreground/60 outline-none transition focus:bg-background focus:border-border/60"
                />
              </div>

              {/* Status & Job Selectors */}
              <div className="flex flex-wrap items-center gap-2">
                {/* Role Filter */}
                <select
                  value={jobFilter}
                  onChange={(e) => setJobFilter(e.target.value)}
                  className="h-9 rounded-lg border border-border/30 bg-muted/30 px-3 text-xs font-normal text-foreground outline-none transition hover:bg-muted/50 focus:border-border/60"
                >
                  <option value="all">All Vacancies</option>
                  {vacancies.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.title}
                    </option>
                  ))}
                </select>

                {/* Sort Filter */}
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="h-9 rounded-lg border border-border/30 bg-muted/30 px-3 text-xs font-normal text-foreground outline-none transition hover:bg-muted/50 focus:border-border/60"
                >
                  <option value="match">Sort: Match Score</option>
                  <option value="clock">Sort: 48h Urgency</option>
                  <option value="name">Sort: Candidate Name</option>
                </select>
              </div>
            </div>

            {/* Stage Filter Chips - 5 New Pipeline Stages */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
              {[
                { key: "all", label: "All Candidates", count: tabCounts.all },
                { key: "shortlisted", label: "Shortlisted", count: tabCounts.shortlisted },
                { key: "interview", label: "Interview Process", count: tabCounts.interview },
                { key: "offered", label: "Offers", count: tabCounts.offered },
                { key: "joining", label: "Joining Update", count: tabCounts.joining },
              ].map((st) => (
                <button
                  key={st.key}
                  onClick={() => setStatusFilter(st.key)}
                  className={`flex items-center gap-1.5 shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    statusFilter === st.key
                      ? "bg-primary text-white shadow-xs font-medium"
                      : "bg-card/60 border border-border/30 text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                  }`}
                >
                  <span>{st.label}</span>
                  <span className={`rounded px-1.5 py-0.2 text-[10px] font-semibold ${
                    statusFilter === st.key ? "bg-white/20 text-white" : "bg-muted text-muted-foreground"
                  }`}>
                    {st.count}
                  </span>
                </button>
              ))}
            </div>

            {/* Desktop Table of Candidates with Smooth Scrolling & Sticky Header */}
            <div className={`candidate-list rounded-xl bg-card shadow-xs border border-border/30 transition-all ${
              statusMenuId ? "overflow-visible" : "overflow-hidden"
            }`}>
              <div className={`transition-all overflow-x-hidden ${
                filteredApps.length > 7
                  ? "max-h-[640px] overflow-y-auto scroll-smooth"
                  : (statusMenuId ? "overflow-visible" : "overflow-hidden")
              }`}>
                <table className="w-full text-left border-collapse table-fixed">
                  <colgroup>
                    <col className="w-[19%]" />
                    <col className="w-[20%]" />
                    <col className="w-[8%]" />
                    <col className="w-[14%]" />
                    <col className="w-[13%]" />
                    <col className="w-[13%]" />
                    <col className="w-[13%]" />
                  </colgroup>
                  <thead className="sticky top-0 z-20 bg-card/95 backdrop-blur-md border-b border-border/30">
                    <tr className="bg-muted/20 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      <th className="py-2.5 px-3.5 font-medium">Candidate</th>
                      <th className="py-2.5 px-3 font-medium">Applied Role</th>
                      <th className="py-2.5 px-2 text-center font-medium">Match</th>
                      <th className="py-2.5 px-2 font-medium">48h Clock</th>
                      <th className="py-2.5 px-2 font-medium">Video & CV</th>
                      <th className="py-2.5 px-2 font-medium">Pipeline Status</th>
                      <th className="py-2.5 px-3.5 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/20 text-xs">
                    {filteredApps.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-muted-foreground font-normal">
                          No applicants match the current search or filters.
                        </td>
                      </tr>
                    ) : filteredApps.isGrouped ? (
                      filteredApps.groups.map((group) => {
                        const hasSearch = searchQuery.trim().length > 0;
                        if (hasSearch && group.apps.length === 0) return null;

                        return (
                          <React.Fragment key={`group-fragment-${group.key}`}>
                            {/* Section Header Row */}
                            <tr className={group.isRejected ? "bg-rose-950/15 border-y border-rose-500/20" : "bg-muted/15 border-y border-border/20"}>
                              <td colSpan={7} className="py-2 px-3.5">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <span className={`h-1.5 w-1.5 rounded-full ${group.dotColor}`} />
                                    <span className={`font-semibold text-xs uppercase tracking-wider ${
                                      group.isRejected ? "text-rose-400" : "text-foreground/90"
                                    }`}>
                                      {group.label}
                                    </span>
                                    <span className={`rounded px-1.5 py-0.2 text-[10px] font-medium ${group.badgeColor}`}>
                                      {group.apps.length}
                                    </span>
                                  </div>
                                  <span className={`text-[11px] font-normal ${
                                    group.isRejected ? "text-rose-400/60" : "text-muted-foreground/60"
                                  }`}>
                                    {group.hint}
                                  </span>
                                </div>
                              </td>
                            </tr>

                            {/* Section Candidates or Empty State */}
                            {group.apps.length > 0 ? (
                              group.apps.map((app, idx) =>
                                renderCandidateRow(app, idx, group.apps.length, group.isRejected)
                              )
                            ) : (
                              <tr className={group.isRejected ? "bg-rose-950/5" : "bg-muted/5"}>
                                <td colSpan={7} className={`py-2.5 px-3.5 text-center text-xs font-normal ${
                                  group.isRejected ? "text-rose-400/60" : "text-muted-foreground/60"
                                }`}>
                                  {group.isRejected
                                    ? "No candidates currently in Rejected status. Rejected candidates will appear here at the bottom."
                                    : `No candidates currently in ${group.label.toLowerCase()} stage.`}
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })
                    ) : (
                      filteredApps.map((app, index) =>
                        renderCandidateRow(app, index, filteredApps.length, false)
                      )
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ACTIVE VACANCIES */}
        {activeTab === "vacancies" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-heading text-lg font-semibold text-foreground">Open Positions</h3>
                <p className="text-xs text-muted-foreground">Manage your active recruitment drives, edit requirements, and pause hiring.</p>
              </div>
              <button
                onClick={() => setPostJobModalOpen(true)}
                className="flex items-center gap-1.5 rounded-lg bg-primary hover:bg-primary/90 px-3.5 py-2 text-xs font-medium text-primary-foreground shadow-xs transition-colors"
              >
                <Plus className="h-4 w-4" />
                <span>Create New Position</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {vacancies.map((job) => {
                const count = applications.filter((a) => a.job_id === job.id).length;
                const pitches = applications.filter((a) => a.job_id === job.id && (a.video_pitch_url || a.video_url)).length;
                return (
                  <div
                    key={job.id}
                    className="rounded-2xl bg-card p-5 space-y-4 shadow-[0_8px_24px_rgba(0,0,0,0.10)] transition hover:-translate-y-1 hover:shadow-[0_14px_32px_rgba(0,0,0,0.16)] flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="font-heading text-base font-bold text-foreground">{job.title}</h4>
                          <p className="text-xs text-foreground/50 mt-0.5">{job.department} · {job.location || "Remote"}</p>
                        </div>
                        <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                          job.is_active ? "bg-emerald-500/15 text-emerald-600" : "bg-muted text-foreground/50"
                        }`}>
                          {job.is_active ? "Active" : "Paused"}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="rounded-md bg-muted px-2.5 py-1 font-bold text-foreground/80">
                          {job.salary_range || "Competitive"}
                        </span>
                        <span className="rounded-md bg-muted px-2.5 py-1 font-medium text-foreground/70">
                          {job.work_mode || "Hybrid"}
                        </span>
                        <span className="rounded-md bg-muted px-2.5 py-1 font-medium text-foreground/70">
                          {job.experience_required || "3+ yrs"}
                        </span>
                      </div>

                      <p className="text-xs text-foreground/70 line-clamp-2 leading-relaxed">
                        {job.description || "Looking for qualified professionals to join our fast-growing teams."}
                      </p>
                    </div>

                    <div className="pt-3 space-y-3">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-foreground/60">{count} Applicants</span>
                        <span className="text-purple-500 flex items-center gap-1">
                          <Video className="h-3 w-3" />
                          <span>{pitches} Pitches</span>
                        </span>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <button
                          onClick={() => handleToggleJob(job.id, job.is_active)}
                          className="flex items-center gap-1.5 rounded-lg bg-muted/70 px-3 py-2 text-xs font-semibold text-foreground/70 hover:bg-primary/10 hover:text-primary transition press"
                        >
                          {job.is_active ? (
                            <>
                              <PauseCircle className="h-4 w-4" />
                              <span>Pause</span>
                            </>
                          ) : (
                            <>
                              <PlayCircle className="h-4 w-4 text-emerald-500" />
                              <span>Activate</span>
                            </>
                          )}
                        </button>

                        <button
                          onClick={() => {
                            setJobFilter(job.id);
                            setActiveTab("pipeline");
                          }}
                          className="flex items-center gap-1 rounded-lg bg-primary/10 px-3 py-2 text-xs font-bold text-primary hover:bg-primary hover:text-white transition press"
                        >
                          <span>Review Pipeline</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: VIDEO PITCH THEATER */}
        {activeTab === "theater" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-heading text-lg font-bold text-foreground">Video Pitch Cinema & Scoring</h3>
                <p className="text-xs text-foreground/60">Watch 60-90 second applicant pitches back-to-back with rubric evaluation.</p>
              </div>
              <span className="rounded-full bg-purple-500/10 px-3 py-1 text-xs font-bold text-purple-500">
                {videoApps.length} Verified Pitches
              </span>
            </div>

            {currentTheaterApp ? (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left 2 Cols: Theater Player */}
                <div className="lg:col-span-2 rounded-3xl bg-card p-6 space-y-4 shadow-[0_10px_28px_rgba(0,0,0,0.12)]">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-heading text-lg font-bold text-foreground">
                        {currentTheaterApp.candidate_name || currentTheaterApp.applicant_name}
                      </h4>
                      <p className="text-xs text-foreground/60">
                        Applying for: <span className="font-bold text-foreground">{currentTheaterApp.job_title}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-extrabold text-emerald-600">
                        {currentTheaterApp.match_score || 94}% AI Match
                      </span>
                    </div>
                  </div>

                  {/* Video Screen */}
                  <div className="relative aspect-video w-full rounded-2xl bg-black overflow-hidden shadow-inner flex items-center justify-center">
                    <video
                      key={currentTheaterApp.id}
                      src={currentTheaterApp.video_pitch_url || currentTheaterApp.video_url}
                      controls
                      autoPlay
                      className="h-full w-full object-contain"
                    />
                  </div>

                  {/* Playback & Quick Decision Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleStatusChange(currentTheaterApp.id, "shortlisted")}
                        className="flex items-center gap-1.5 rounded-xl bg-emerald-500/10 px-4 py-2 text-xs font-bold text-emerald-600 hover:bg-emerald-500 hover:text-white transition press"
                      >
                        <ThumbsUp className="h-3.5 w-3.5" />
                        <span>Shortlist Candidate</span>
                      </button>

                      <button
                        onClick={() => setInterviewModalApp(currentTheaterApp)}
                        className="flex items-center gap-1.5 rounded-lg bg-primary hover:bg-primary/90 px-3.5 py-2 text-xs font-medium text-primary-foreground shadow-xs transition-colors"
                      >
                        <Calendar className="h-3.5 w-3.5" />
                        <span>Schedule Call</span>
                      </button>

                      <button
                        onClick={() => handleStatusChange(currentTheaterApp.id, "rejected")}
                        className="flex items-center gap-1.5 rounded-xl bg-muted/75 px-3 py-2 text-xs font-bold text-foreground/65 hover:bg-destructive/10 hover:text-destructive transition press"
                      >
                        <ThumbsDown className="h-3.5 w-3.5" />
                        <span>Pass</span>
                      </button>
                    </div>

                    {/* Next / Previous Pitch Buttons */}
                    <div className="flex items-center gap-2">
                      <button
                        disabled={theaterActiveIndex === 0}
                        onClick={() => setTheaterActiveIndex((prev) => Math.max(0, prev - 1))}
                        className="rounded-xl bg-muted/75 px-3 py-2 text-xs font-bold text-foreground/75 shadow-sm disabled:opacity-40 hover:bg-muted transition press"
                      >
                        ← Previous
                      </button>
                      <span className="text-xs font-medium text-foreground/50">
                        {theaterActiveIndex + 1} of {videoApps.length}
                      </span>
                      <button
                        disabled={theaterActiveIndex >= videoApps.length - 1}
                        onClick={() => setTheaterActiveIndex((prev) => Math.min(videoApps.length - 1, prev + 1))}
                        className="rounded-xl bg-muted/75 px-3 py-2 text-xs font-bold text-foreground/75 shadow-sm disabled:opacity-40 hover:bg-muted transition press"
                      >
                        Next →
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right Col: Candidate Rubric & Notes */}
                <div className="rounded-3xl bg-card p-6 space-y-4 shadow-[0_10px_28px_rgba(0,0,0,0.12)] flex flex-col justify-between">
                  <div className="space-y-4">
                    <h4 className="font-heading text-sm font-bold uppercase tracking-wider text-foreground/70">
                      Recruiter Evaluation
                    </h4>

                    {/* Star Rating */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-foreground/80">Communication & Presentation</label>
                      <div className="flex items-center gap-1.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            onClick={() => {
                              setTheaterRatings((prev) => ({ ...prev, [currentTheaterApp.id]: star }));
                              showToast(`Rated ${star} stars!`);
                            }}
                            className={`p-1 transition ${
                              (theaterRatings[currentTheaterApp.id] || 4) >= star
                                ? "text-amber-400"
                                : "text-border"
                            }`}
                          >
                            <Star className="h-5 w-5 fill-current" />
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Candidate Background Summary */}
                    <div className="rounded-xl bg-muted/50 p-3 space-y-1 text-xs">
                      <p className="font-bold text-foreground">Candidate Pitch Insights:</p>
                      <p className="text-foreground/70 leading-relaxed">
                        {currentTheaterApp.notes || "Demonstrates strong executive presence, articulate answers, and solid technical alignment for the role."}
                      </p>
                    </div>

                    {/* Private Recruiter Note */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-foreground/80">Private Hiring Team Notes</label>
                      <textarea
                        rows={4}
                        placeholder="Add notes for your hiring panel (e.g. strong communication, good project examples)..."
                        value={theaterNotes[currentTheaterApp.id] || ""}
                        onChange={(e) =>
                          setTheaterNotes((prev) => ({ ...prev, [currentTheaterApp.id]: e.target.value }))
                        }
                        className="w-full rounded-xl border border-white/10 bg-muted/40 text-foreground p-3 text-xs outline-none focus:border-primary/50"
                      />
                    </div>
                  </div>

                  <button
                    onClick={() => showToast("Hiring panel notes saved!")}
                    className="w-full rounded-lg bg-primary hover:bg-primary/90 py-2 text-xs font-medium text-primary-foreground shadow-xs transition-colors"
                  >
                    Save Notes to Candidate Record
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl bg-card/65 p-12 text-center text-foreground/50 shadow-sm">
                No video pitches uploaded yet.
              </div>
            )}
          </div>
        )}

        {/* TAB 4: HIRING INSIGHTS */}
        {activeTab === "analytics" && (
          <div className="space-y-4">
            <div>
              <h3 className="font-heading text-lg font-bold text-foreground">Hiring Velocity & Metrics</h3>
              <p className="text-xs text-foreground/60">Analyze application speeds, 48h response adherence, and funnel metrics.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-xl bg-card p-4 space-y-1.5 border border-border/30 shadow-xs">
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Avg Time to Response</span>
                <p className="font-heading text-2xl font-semibold text-primary">18.4 Hours</p>
                <p className="text-xs text-muted-foreground font-normal">Well ahead of the 48-hour deadline</p>
              </div>

              <div className="rounded-xl bg-card p-4 space-y-1.5 border border-border/30 shadow-xs">
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Candidate Satisfaction</span>
                <p className="font-heading text-2xl font-semibold text-emerald-400">4.9 / 5.0</p>
                <p className="text-xs text-muted-foreground font-normal">Feedback rated for fast recruiter response</p>
              </div>

              <div className="rounded-xl bg-card p-4 space-y-1.5 border border-border/30 shadow-xs">
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Interview Conversion</span>
                <p className="font-heading text-2xl font-semibold text-purple-400">38%</p>
                <p className="text-xs text-muted-foreground font-normal">High signal due to 60s video pitches</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* UNIFIED EXCLUSIVE CANDIDATE PREVIEW POPUP (VIDEO PITCH & CV) WITH SMOOTH TRANSITIONS & BACKGROUND SCROLLING */}
      {previewApp && (previewType !== null || popupAnimationState !== "closed") && (
        <aside
          aria-label={previewType === "video" ? "Candidate Video Pitch Preview" : "Candidate CV Preview"}
          className={`fixed z-[60] transition-all duration-300 ease-out pointer-events-auto ${
            popupMode === "centered"
              ? `top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 ${
                  previewType === "video"
                    ? "w-[540px] max-w-[calc(100vw-32px)]"
                    : "w-[760px] max-w-[calc(100vw-32px)] h-[86vh]"
                }`
              : `bottom-6 right-6 md:right-8 ${
                  previewType === "video"
                    ? "w-[440px] max-w-[calc(100vw-32px)]"
                    : "w-[660px] max-w-[calc(100vw-32px)] h-[84vh] max-h-[780px]"
                }`
          } ${
            popupAnimationState === "opening"
              ? "opacity-0 scale-95 translate-y-3 pointer-events-none"
              : popupAnimationState === "closing"
              ? "opacity-0 scale-95 translate-y-3 pointer-events-none duration-200 ease-in"
              : popupAnimationState === "switching"
              ? "opacity-30 scale-[0.98] duration-150 ease-in"
              : "opacity-100 scale-100 translate-y-0 pointer-events-auto"
          }`}
        >
          <div
            className={`preview-surface flex flex-col h-full rounded-[28px] bg-card/98 border-0 outline-none backdrop-blur-2xl shadow-[0_25px_70px_-15px_rgba(0,0,0,0.62)] overflow-hidden select-none ${
              previewType === "video" ? "p-4 space-y-3" : ""
            }`}
            style={
              previewType === "video"
                ? {
                    transform: `translate3d(${
                      swipeAnim === "right" ? 520 : swipeAnim === "left" ? -520 : swipeOffset.x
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
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onMouseDown={handleTouchStart}
            onMouseMove={handleTouchMove}
            onMouseUp={handleTouchEnd}
            onMouseLeave={handleTouchEnd}
          >
            {/* Header: Candidate Details, Exclusive Switcher Tabs, Zoom & Controls */}
            <div className={`flex flex-wrap items-center justify-between gap-2 shrink-0 ${
              previewType === "video" ? "pb-2.5" : "px-4 py-3 bg-muted/30"
            }`}>
              {/* Candidate Info */}
              <div className="flex items-center gap-2.5 min-w-0 pr-1">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted border border-border/40 text-xs font-semibold text-foreground/80">
                  {(previewApp.candidate_name || previewApp.applicant_name || "CA")
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </div>
                <div className="min-w-0">
                  <h3 className="font-heading text-sm font-semibold text-foreground truncate">
                    {previewApp.candidate_name || previewApp.applicant_name}
                  </h3>
                  <p className="text-[11px] text-muted-foreground truncate flex items-center gap-1 font-normal">
                    <span>{previewApp.job_title}</span>
                    <span>·</span>
                    <span className="text-primary font-medium">
                      {previewType === "video" ? "Video Pitch" : "Curriculum Vitae"}
                    </span>
                  </p>
                </div>
              </div>

              {/* Exclusive Switcher Tabs & Tools */}
              <div className="flex items-center gap-1.5 shrink-0">
                {/* Switcher: Pitch <-> CV */}
                <div className="flex items-center rounded-lg bg-muted/60 border border-border/30 p-0.5">
                  <button
                    type="button"
                    onClick={() => handleTogglePreview("video", previewApp)}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                      previewType === "video"
                        ? "bg-primary text-white shadow-xs"
                        : "text-muted-foreground hover:text-foreground hover:bg-background/60"
                    }`}
                    title="Switch to Video Pitch"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    <span>Pitch</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTogglePreview("cv", previewApp)}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                      previewType === "cv"
                        ? "bg-primary text-white shadow-xs"
                        : "text-muted-foreground hover:text-foreground hover:bg-background/60"
                    }`}
                    title="Switch to CV Preview"
                  >
                    <FileText className="h-3 w-3" />
                    <span>CV</span>
                  </button>
                </div>

                {/* CV-Specific Controls: Zoom & Download */}
                {previewType === "cv" && (
                  <div className="hidden sm:flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setCvZoom((z) => Math.max(70, z - 15))}
                      className="flex items-center justify-center h-7 w-7 rounded-lg bg-muted/80 text-foreground/70 hover:text-foreground hover:bg-muted transition"
                      title="Zoom Out"
                    >
                      <ZoomOut className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCvZoom(100)}
                      className="px-2 py-0.5 text-[11px] font-bold text-foreground/70 rounded-lg bg-muted/80 hover:text-primary transition"
                      title="Reset Zoom (100%)"
                    >
                      {cvZoom}%
                    </button>
                    <button
                      type="button"
                      onClick={() => setCvZoom((z) => Math.min(180, z + 15))}
                      className="flex items-center justify-center h-7 w-7 rounded-lg bg-muted/80 text-foreground/70 hover:text-foreground hover:bg-muted transition"
                      title="Zoom In"
                    >
                      <ZoomIn className="h-3.5 w-3.5" />
                    </button>
                    <a
                      href={resumeUrl}
                      download={previewApp.resume_name || "Candidate_CV.pdf"}
                      className="flex items-center gap-1 h-7 px-2 rounded-lg bg-primary/10 text-primary text-[11px] font-bold hover:bg-primary hover:text-white transition press"
                      title="Download Candidate CV"
                    >
                      <Download className="h-3 w-3" />
                      <span className="hidden md:inline">Download</span>
                    </a>
                  </div>
                )}

                {/* Mode Toggle (Dock / Center) */}
                <button
                  type="button"
                  onClick={() => setPopupMode((prev) => (prev === "docked" ? "centered" : "docked"))}
                  className="rounded-lg p-1.5 text-foreground/50 hover:text-foreground hover:bg-muted transition"
                  title={popupMode === "docked" ? "Center Popup" : "Dock to Corner"}
                >
                  {popupMode === "docked" ? <Maximize2 className="h-3.5 w-3.5" /> : <Minimize2 className="h-3.5 w-3.5" />}
                </button>

                {/* Close Button */}
                <button
                  type="button"
                  onClick={closePreview}
                  className="rounded-lg p-1.5 text-foreground/50 hover:text-foreground hover:bg-muted transition"
                  title="Close Preview"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Preview Body with Smooth Cross-Fade Transition */}
            <div className={`transition-opacity duration-200 ease-out ${
              popupAnimationState === "switching" ? "opacity-0" : "opacity-100"
            } ${previewType === "cv" ? "flex-1 flex flex-col min-h-0" : ""}`}>
              {previewType === "video" ? (
                /* Video Player Container with live swipe decision stamps */
                <div className="space-y-2 relative">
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

                  <div className="relative aspect-video w-full rounded-2xl bg-black border-0 outline-none overflow-hidden shadow-inner">
                    <video
                      key={previewApp.id}
                      src={previewApp.video_pitch_url || previewApp.video_url}
                      controls
                      autoPlay
                      playsInline
                      className="h-full w-full object-contain pointer-events-auto border-0 outline-none"
                    />
                  </div>
                </div>
              ) : (
                /* Embedded CV PDF Viewer Container */
                <div className="flex-1 w-full bg-[#1b1926] overflow-auto relative min-h-[460px]">
                  <div
                    className="w-full h-full transition-transform duration-150 origin-top flex justify-center"
                    style={{ transform: `scale(${cvZoom / 100})`, transformOrigin: "top center" }}
                  >
                    <iframe
                      src={`${resumeUrl}#zoom=${cvZoom}&toolbar=1&navpanes=0`}
                      title={`${previewApp.candidate_name || "Candidate"} CV`}
                      className="w-full h-full border-0 min-h-[540px] bg-white/5"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Footer with Candidate Actions */}
            {previewType === "video" ? (
              <div className="flex items-center justify-between gap-3 px-1 pt-2 pb-0.5 select-none shrink-0">
                {/* Decline Button */}
                <button
                  type="button"
                  onClick={() => handleSwipeDecision("decline")}
                  className="flex-1 max-w-[135px] flex items-center justify-center gap-2 rounded-2xl bg-white/[0.08] hover:bg-white/[0.14] text-foreground/90 hover:text-white py-2.5 px-4 text-xs font-bold transition-all press border-0 outline-none shadow-sm cursor-pointer"
                  title="Decline Candidate (← Left Arrow key)"
                >
                  <ArrowLeft className="h-3.5 w-3.5 stroke-[2.5]" />
                  <span>Decline</span>
                </button>

                {/* Queue Progress Counter */}
                <span className="text-xs font-semibold text-foreground/45 shrink-0 tabular-nums">
                  {videoApps.findIndex((a) => a.id === previewApp.id) >= 0
                    ? `${videoApps.findIndex((a) => a.id === previewApp.id) + 1} of ${videoApps.length}`
                    : "1 of 25"}
                </span>

                {/* Shortlist Button */}
                <button
                  type="button"
                  onClick={() => handleSwipeDecision("shortlist")}
                  className="flex-1 max-w-[135px] flex items-center justify-center gap-2 rounded-2xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 py-2.5 px-4 text-xs font-bold transition-all press border-0 outline-none shadow-sm cursor-pointer"
                  title="Shortlist Candidate (Right Arrow key →)"
                >
                  <span>Shortlist</span>
                  <ArrowRight className="h-3.5 w-3.5 stroke-[2.5]" />
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs shrink-0 px-4 py-2.5 bg-card">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleSwipeDecision("shortlist")}
                    className="rounded-xl bg-emerald-500/15 border border-emerald-500/20 px-3 py-1.5 text-xs font-bold text-emerald-500 hover:bg-emerald-500 hover:text-white transition press flex items-center gap-1"
                  >
                    <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                    <span>Shortlist</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwipeDecision("decline")}
                    className="rounded-xl bg-muted/70 px-3 py-1.5 text-xs font-bold text-foreground/70 hover:bg-rose-500/15 hover:text-rose-500 transition press flex items-center gap-1"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Decline</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setInterviewModalApp(previewApp);
                      closePreview();
                    }}
                    className="rounded-xl brand-gradient px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:opacity-95 transition press border-0 outline-none"
                  >
                    Schedule Interview
                  </button>
                </div>

                <div className="text-[10px] text-foreground/45 flex items-center gap-1.5">
                  <span className="font-semibold text-emerald-500">{previewApp.match_score || 92}% Match</span>
                </div>
              </div>
            )}
          </div>
        </aside>
      )}

      {/* ON-DEMAND MODAL: 48H CLOCK PENDING REVIEWS */}
      {clockReviewModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 sm:p-6 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={(e) => {
            if (e.target === e.currentTarget) setClockReviewModalOpen(false);
          }}
        >
          <div className="relative flex flex-col w-full max-w-4xl max-h-[88vh] rounded-3xl bg-card shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 sm:px-6 bg-muted/20 shrink-0">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-500">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-heading text-lg font-bold text-foreground">
                      48h Clock Due · Pending Reviews
                    </h3>
                    <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-black text-amber-500">
                      {pending48hApps.length} Pending
                    </span>
                  </div>
                  <p className="text-xs text-foreground/60">
                    Review and act on incoming candidates before their 48-hour response window closes.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("pipeline");
                    setStatusFilter("all");
                    setSortBy("clock");
                    setClockReviewModalOpen(false);
                  }}
                  className="flex items-center gap-1.5 rounded-xl bg-muted/60 px-3 py-1.5 text-xs font-bold text-foreground/75 hover:bg-muted hover:text-foreground transition"
                  title="Switch main table filter to Pending"
                >
                  <Filter className="h-3.5 w-3.5" />
                  <span>Filter in Workspace</span>
                </button>
                <button
                  type="button"
                  onClick={() => setClockReviewModalOpen(false)}
                  className="rounded-full bg-muted p-2 text-foreground/60 hover:text-foreground hover:bg-muted/80 transition"
                  title="Close (Esc)"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Quick Filter & Search Bar */}
            <div className="p-4 px-6 bg-card/60 flex items-center justify-between gap-3 shrink-0">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-foreground/40" />
                <input
                  type="text"
                  placeholder="Search in pending reviews..."
                  value={clockSearchQuery}
                  onChange={(e) => setClockSearchQuery(e.target.value)}
                  className="h-9 w-full rounded-xl bg-muted/50 pl-9 pr-3 text-xs font-medium text-foreground outline-none transition focus:bg-background focus:ring-2 focus:ring-amber-500/20"
                />
              </div>

              <div className="flex items-center gap-2 text-xs text-foreground/60">
                <span className="flex items-center gap-1 text-rose-500 font-semibold">
                  <span className="h-2 w-2 rounded-full bg-rose-500" />
                  {pending48hApps.filter((a) => getClockStatus(a.applied_at).urgent).length} Urgently Due
                </span>
              </div>
            </div>

            {/* Candidate List Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3">
              {filtered48hApps.length === 0 ? (
                <div className="py-16 text-center space-y-3">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>
                  <h4 className="font-heading text-base font-bold text-foreground">
                    {clockSearchQuery ? "No matching pending candidates" : "All 48h reviews are up to date!"}
                  </h4>
                  <p className="text-xs text-foreground/50 max-w-sm mx-auto">
                    {clockSearchQuery
                      ? "Try searching for a different candidate name or applied role."
                      : "Zero candidates currently waiting past their SLA. Great job keeping candidate response velocity on track."}
                  </p>
                </div>
              ) : (
                filtered48hApps.map((app) => {
                  const clock = getClockStatus(app.applied_at);
                  const candidateName = app.candidate_name || app.applicant_name || "Applicant";
                  const initials = candidateName
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .substring(0, 2)
                    .toUpperCase();

                  return (
                    <div
                      key={app.id}
                      className="group rounded-2xl bg-muted/30 p-4 transition hover:bg-muted/55 hover:shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      {/* Candidate Identity */}
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted border border-border/40 text-xs font-semibold text-foreground/80">
                          {initials}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-semibold text-foreground text-xs truncate">
                              {candidateName}
                            </h4>
                            <span className="inline-flex items-center rounded-md bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.2 text-[10px] font-semibold text-emerald-400">
                              {app.match_score || 95}% Match
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-medium ${clock.color.replace(/border[^\s]*/g, '')}`}
                            >
                              <Clock className="h-3 w-3" />
                              <span>{clock.label}</span>
                            </span>
                          </div>
                          <p className="text-[11px] text-muted-foreground mt-0.5 truncate flex items-center gap-1.5 font-normal">
                            <span>{app.job_title || "Engineering Role"}</span>
                            <span>·</span>
                            <span className="flex items-center gap-0.5 text-[11px] text-foreground/45">
                              <MapPin className="h-3 w-3" />
                              {app.location || "India"}
                            </span>
                          </p>
                        </div>
                      </div>

                      {/* Video Pitch & CV Preview Buttons (Exclusive Preview Supported) */}
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleTogglePreview("video", app)}
                          className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition press ${
                            previewType === "video" && previewApp?.id === app.id
                              ? "bg-primary text-white shadow-sm ring-2 ring-primary/30"
                              : "bg-primary/10 text-primary hover:bg-primary hover:text-white"
                          }`}
                          title="Watch 60s Video Pitch"
                        >
                          <Play className="h-3 w-3 fill-current" />
                          <span>Pitch</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTogglePreview("cv", app)}
                          className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition press ${
                            previewType === "cv" && previewApp?.id === app.id
                              ? "bg-foreground text-background shadow-sm ring-2 ring-foreground/20"
                              : "bg-muted/70 text-foreground/75 hover:bg-muted hover:text-foreground"
                          }`}
                          title="View Curriculum Vitae"
                        >
                          <FileText className="h-3 w-3" />
                          <span>CV</span>
                        </button>

                        {/* Recruiter Fast Decision Actions */}
                        <div className="h-5 w-px bg-foreground/10 mx-1 hidden sm:block" />

                        <button
                          type="button"
                          onClick={() => handleStatusChange(app.id, "shortlisted")}
                          className="flex items-center gap-1 rounded-xl bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-500 hover:bg-emerald-500 hover:text-white transition press"
                          title="Shortlist for next stage"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Shortlist</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setInterviewModalApp(app)}
                          className="flex items-center gap-1 rounded-xl bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary hover:text-white transition press"
                          title="Schedule Interview"
                        >
                          <Calendar className="h-3.5 w-3.5" />
                          <span>Schedule</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(app.id, "rejected")}
                          className="flex items-center justify-center h-8 w-8 rounded-xl bg-muted/60 text-foreground/40 hover:bg-rose-500/10 hover:text-rose-500 transition press"
                          title="Decline Candidate"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <div className="p-4 px-6 bg-muted/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shrink-0">
              <span className="text-foreground/50">
                Prompt 48h decisions boost candidate conversion by 42%.
              </span>
              <button
                type="button"
                onClick={() => setClockReviewModalOpen(false)}
                className="rounded-xl bg-muted/70 px-4 py-2 font-bold text-foreground/80 hover:bg-muted hover:text-foreground transition self-end sm:self-auto"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: POST NEW VACANCY */}
      {postJobModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="relative w-full max-w-xl rounded-3xl bg-[#161322] border border-white/10 p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Plus className="h-5 w-5 text-primary" />
                <h3 className="font-heading text-base font-bold text-foreground">
                  Post a New Job Vacancy
                </h3>
              </div>
              <button
                onClick={() => setPostJobModalOpen(false)}
                className="rounded-full bg-white/5 p-1.5 text-foreground/60 hover:text-foreground hover:bg-white/10 transition"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateJob} className="space-y-4 text-xs">
              <div>
                <label className="mb-1 block font-bold text-foreground/80 uppercase text-[10px]">
                  Job Position Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Lead Frontend Engineer, Senior Product Designer"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="h-10 w-full rounded-xl border border-white/10 bg-muted/40 px-3.5 text-xs text-foreground font-medium outline-none transition focus:border-primary/50 focus:ring-1 focus:ring-primary/50"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-foreground/80 uppercase text-[10px]">
                    Department
                  </label>
                  <input
                    type="text"
                    value={newDept}
                    onChange={(e) => setNewDept(e.target.value)}
                    className="h-10 w-full rounded-xl border border-white/10 bg-muted/40 px-3 text-xs text-foreground outline-none transition focus:border-primary/50 focus:ring-1 focus:ring-primary/50"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-bold text-foreground/80 uppercase text-[10px]">
                    Work Mode
                  </label>
                  <select
                    value={newMode}
                    onChange={(e) => setNewMode(e.target.value)}
                    className="h-10 w-full rounded-xl border border-white/10 bg-muted/40 px-3 text-xs text-foreground outline-none transition focus:border-primary/50 focus:ring-1 focus:ring-primary/50"
                  >
                    <option value="Hybrid">Hybrid</option>
                    <option value="Remote">Remote</option>
                    <option value="In-office">In-office</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-foreground/80 uppercase text-[10px]">
                    Salary Compensation
                  </label>
                  <input
                    type="text"
                    value={newSalary}
                    onChange={(e) => setNewSalary(e.target.value)}
                    className="h-10 w-full rounded-xl border border-white/10 bg-muted/40 px-3 text-xs text-foreground outline-none transition focus:border-primary/50 focus:ring-1 focus:ring-primary/50"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-bold text-foreground/80 uppercase text-[10px]">
                    Experience Required
                  </label>
                  <input
                    type="text"
                    value={newExp}
                    onChange={(e) => setNewExp(e.target.value)}
                    className="h-10 w-full rounded-xl border border-white/10 bg-muted/40 px-3 text-xs text-foreground outline-none transition focus:border-primary/50 focus:ring-1 focus:ring-primary/50"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-foreground/80 uppercase text-[10px]">
                  Required Skills (comma separated)
                </label>
                <input
                  type="text"
                  value={newSkills}
                  onChange={(e) => setNewSkills(e.target.value)}
                  className="h-10 w-full rounded-xl border border-white/10 bg-muted/40 px-3.5 text-xs text-foreground outline-none transition focus:border-primary/50 focus:ring-1 focus:ring-primary/50"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-foreground/80 uppercase text-[10px]">
                  Job Description & Highlights
                </label>
                <textarea
                  rows={3}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-muted/40 p-3 text-xs text-foreground outline-none transition focus:border-primary/50 focus:ring-1 focus:ring-primary/50"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPostJobModalOpen(false)}
                  className="rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 px-4 py-2 text-xs font-bold text-foreground/70 transition press"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="rounded-lg bg-primary hover:bg-primary/90 px-5 py-2 text-xs font-medium text-primary-foreground shadow-xs transition-colors"
                >
                  Publish Vacancy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: SCHEDULE INTERVIEW */}
      {interviewModalApp && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="relative w-full max-w-md rounded-3xl bg-[#161322] border border-white/10 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="font-heading text-base font-bold text-foreground">
                  Schedule Interview Call
                </h3>
                <p className="text-xs text-foreground/60">
                  Candidate: <span className="font-bold text-foreground">{interviewModalApp.candidate_name || interviewModalApp.applicant_name}</span>
                </p>
              </div>
              <button
                onClick={() => setInterviewModalApp(null)}
                className="rounded-full bg-white/5 p-1.5 text-foreground/60 hover:text-foreground hover:bg-white/10 transition"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleScheduleInterview} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-foreground/80 uppercase text-[10px]">Date</label>
                  <input
                    type="date"
                    required
                    value={interviewDate}
                    onChange={(e) => setInterviewDate(e.target.value)}
                    className="h-10 w-full rounded-xl border border-white/10 bg-muted/40 px-3 text-xs text-foreground outline-none transition focus:border-primary/50 focus:ring-1 focus:ring-primary/50"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-foreground/80 uppercase text-[10px]">Time</label>
                  <input
                    type="time"
                    required
                    value={interviewTime}
                    onChange={(e) => setInterviewTime(e.target.value)}
                    className="h-10 w-full rounded-xl border border-white/10 bg-muted/40 px-3 text-xs text-foreground outline-none transition focus:border-primary/50 focus:ring-1 focus:ring-primary/50"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-foreground/80 uppercase text-[10px]">Meeting Type</label>
                <select
                  value={interviewType}
                  onChange={(e) => setInterviewType(e.target.value)}
                  className="h-10 w-full rounded-xl border border-white/10 bg-muted/40 px-3 text-xs text-foreground outline-none transition focus:border-primary/50 focus:ring-1 focus:ring-primary/50"
                >
                  <option value="Technical Round (Google Meet)">Technical Round (Google Meet)</option>
                  <option value="HR Culture Fit (Video Call)">HR Culture Fit (Video Call)</option>
                  <option value="Executive / Leadership Interview">Executive / Leadership Interview</option>
                  <option value="In-Person Office Discussion">In-Person Office Discussion</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block font-bold text-foreground/80 uppercase text-[10px]">Agenda & Note to Candidate</label>
                <textarea
                  rows={2}
                  value={interviewNotes}
                  onChange={(e) => setInterviewNotes(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-muted/40 p-3 text-xs text-foreground outline-none transition focus:border-primary/50 focus:ring-1 focus:ring-primary/50"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setInterviewModalApp(null)}
                  className="rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 px-4 py-2 text-xs font-bold text-foreground/70 transition press"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="rounded-lg bg-primary hover:bg-primary/90 px-5 py-2 text-xs font-medium text-primary-foreground shadow-xs transition-colors"
                >
                  Send Invitation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
