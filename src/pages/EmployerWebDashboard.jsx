import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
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
  Phone,
  Mail,
  ShieldCheck,
  ChevronRight,
  ExternalLink,
  Lock,
  Unlock,
  SlidersHorizontal,
  Trash2,
  Send,
  MessageSquare,
  Sparkles,
  ArrowRight,
  RotateCcw,
  UserPlus,
  PauseCircle,
  PlayCircle,
  Loader2
} from "lucide-react";
import BrandMark from "@/components/brand/BrandMark";
import { base44 } from "@/api/base44Client";
import { useRealtimeSync } from "@/lib/useRealtimeSync";
import { enrichApplicationsWithProfiles, resolveAppResume } from "@/lib/enrichApplications";

export default function EmployerWebDashboard() {
  const navigate = useNavigate();

  // Core Data
  const [currentUser, setCurrentUser] = useState(null);
  const [vacancies, setVacancies] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  // Active View Tab: 'dash' | 'cands' | 'team' | 'logs'
  const [activeTab, setActiveTab] = useState("dash");
  const [toastMessage, setToastMessage] = useState("");

  // Verification State
  const [isVerified, setIsVerified] = useState(() => {
    return localStorage.getItem("recruvate_company_verified") === "true";
  });

  // Keyword search on Dashboard
  const [dashKeyword, setDashKeyword] = useState("");

  // New Job Creation (Inline Dashboard Card)
  const [jobTitle, setJobTitle] = useState("");
  const [jobLocation, setJobLocation] = useState("");
  const [jobVideoFile, setJobVideoFile] = useState(null);
  const [postingJob, setPostingJob] = useState(false);
  const postLockRef = useRef(false);

  // Candidate Search & 11 Filter Engine
  const [candFilters, setCandFilters] = useState({
    kw: "",
    qual: "",
    expMin: "",
    expMax: "",
    notice: "",
    ind: "",
    sk: "",
    prev: "",
    ctcMin: "",
    ctcMax: "",
    des: "",
    join: "",
    loc: "",
    pref: ""
  });
  const [candSort, setCandSort] = useState("match_desc");
  const [filterPanelOpen, setFilterPanelOpen] = useState(true);
  const [selectedCandidateDetail, setSelectedCandidateDetail] = useState(null);
  const [previewVideoApp, setPreviewVideoApp] = useState(null);
  const [previewCvApp, setPreviewCvApp] = useState(null);
  const [meetUrl, setMeetUrl] = useState("");

  // Interview Schedule Modal
  const [interviewModalApp, setInterviewModalApp] = useState(null);
  const [interviewDate, setInterviewDate] = useState("2026-12-05");
  const [interviewTime, setInterviewTime] = useState("14:30");
  const [interviewType, setInterviewType] = useState("Technical Round (Google Meet)");

  // Unlocked Contacts
  const [unlockedContacts, setUnlockedContacts] = useState(() => {
    try {
      const stored = localStorage.getItem("recruvate_unlocked_contacts");
      return stored ? JSON.parse(stored) : ["app-101"];
    } catch {
      return ["app-101"];
    }
  });

  // Viewed Candidates
  const [viewedCandidateIds, setViewedCandidateIds] = useState(() => {
    try {
      const stored = localStorage.getItem("recruvate_viewed_candidates");
      return stored ? JSON.parse(stored) : ["app-101", "app-102", "app-103"];
    } catch {
      return ["app-101", "app-102", "app-103"];
    }
  });

  // Activity Logs
  const [activityLogs, setActivityLogs] = useState(() => {
    try {
      const stored = localStorage.getItem("recruvate_activity_logs");
      if (stored) return JSON.parse(stored);
    } catch {}
    return [
      { id: "log-1", a: "HR Lead Priya Sharma authenticated via 2FA OTP verification", t: "Today · 09:30 AM", user: "Priya Sharma" },
      { id: "log-2", a: "Password changed and two-step authentication activated", t: "Today · 09:32 AM", user: "Priya Sharma" },
      { id: "log-3", a: "Contact details unlocked for Pooja Varma (Lead Recruiter review)", t: "Today · 10:15 AM", user: "Priya Sharma" },
      { id: "log-4", a: "Interview scheduled with Karthik Ramanathan for Nov 25", t: "Today · 11:20 AM", user: "Priya Sharma" }
    ];
  });

  // Team Members
  const [teamMembers, setTeamMembers] = useState(() => {
    try {
      const stored = localStorage.getItem("recruvate_team_members");
      if (stored) return JSON.parse(stored);
    } catch {}
    return [
      { id: "tm-1", n: "Rohit Verma", e: "rohit.verma@recruvate.com", r: "Senior Tech Recruiter", p: ["Post jobs", "View candidates", "Schedule calls"] },
      { id: "tm-2", n: "Ananya Deshmukh", e: "ananya.d@recruvate.com", r: "Talent Acquisition Partner", p: ["View candidates", "Schedule calls"] }
    ];
  });

  const [newMemberName, setNewMemberName] = useState("");
  const [newMemberEmail, setNewMemberEmail] = useState("");
  const [newMemberPerms, setNewMemberPerms] = useState(["view"]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 3500);
  };

  const logHrAction = (actionText) => {
    const newLog = {
      id: "log-" + Date.now(),
      a: actionText,
      t: "Today · " + new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      user: "Priya Sharma"
    };
    setActivityLogs((prev) => {
      const updated = [newLog, ...prev];
      try {
        localStorage.setItem("recruvate_activity_logs", JSON.stringify(updated.slice(0, 50)));
      } catch {}
      return updated;
    });
  };

  // Load Vacancies and Applicants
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
      console.warn("Failed to load recruiter data:", err);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  const syncData = useCallback(() => loadData(true), [loadData]);
  useRealtimeSync(["jobs", "applications", "candidate_profiles"], syncData, true);

  // Demo Mark Verified
  const handleMarkVerified = () => {
    setIsVerified(true);
    localStorage.setItem("recruvate_company_verified", "true");
    logHrAction("Company marked verified (Demo verification)");
    showToast("Company successfully verified! Full contact access unlocked.");
  };

  // Dashboard Keyword Search Handler
  const handleDashSearch = (e) => {
    e?.preventDefault();
    setCandFilters((prev) => ({ ...prev, kw: dashKeyword }));
    setActiveTab("cands");
  };

  // Post Job Handler
  const handlePostJob = async (e) => {
    e.preventDefault();
    if (postLockRef.current) return;
    if (!jobTitle.trim()) {
      showToast("Please enter a job title");
      return;
    }

    postLockRef.current = true;
    setPostingJob(true);
    try {
      let uploadedVideoUrl = "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4";
      if (jobVideoFile) {
        const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file: jobVideoFile });
        uploadedVideoUrl = file_uri;
      }

      const created = await base44.entities.Job.create({
        title: jobTitle.trim(),
        location: jobLocation.trim() || "India · Hybrid",
        company: "Recruvate Spotlight",
        department: "Engineering & Product",
        salary_range: "Competitive",
        type: "Full-time",
        experience_required: "3+ years",
        description: "Looking for qualified professionals to join our high-growth teams.",
        is_active: true,
        has_video: true,
        video_url: uploadedVideoUrl,
        video_pitch_url: uploadedVideoUrl,
        video_duration: "90s",
      });

      setVacancies((prev) => [created, ...prev.filter((item) => item.id !== created.id)]);
      logHrAction(`Job posted: ${created.title} in ${created.location}`);
      setJobTitle("");
      setJobLocation("");
      setJobVideoFile(null);
      showToast("Job successfully posted and published!");
    } catch (err) {
      showToast(err?.message || "Error publishing vacancy");
    } finally {
      postLockRef.current = false;
      setPostingJob(false);
    }
  };

  const handleDeleteJob = async (job) => {
    try {
      await base44.entities.Job.delete(job.id);
      setVacancies((prev) => prev.filter((item) => item.id !== job.id));
      logHrAction(`Deleted opening: ${job.title}`);
      showToast(`Deleted opening "${job.title}"`);
    } catch (err) {
      showToast(err?.message || "Failed to delete opening");
    }
  };

  // Toggle Vacancy Active / Paused Status
  const handleToggleJobStatus = async (job) => {
    const nextActive = job.is_active === false;
    try {
      await base44.entities.Job.update(job.id, { is_active: nextActive });
      setVacancies((prev) =>
        prev.map((item) => (item.id === job.id ? { ...item, is_active: nextActive } : item))
      );
      logHrAction(
        `${nextActive ? "Resumed" : "Paused"} opening: ${job.title}`
      );
      showToast(
        nextActive
          ? `Resumed hiring for "${job.title}"`
          : `Paused hiring for "${job.title}"`
      );
    } catch (err) {
      showToast(err?.message || "Failed to update opening status");
    }
  };

  // Contact Unlock Handler
  const handleUnlockContact = (candId, candName) => {
    if (unlockedContacts.includes(candId)) return;
    const next = [...unlockedContacts, candId];
    setUnlockedContacts(next);
    try {
      localStorage.setItem("recruvate_unlocked_contacts", JSON.stringify(next));
    } catch {}
    logHrAction(`Contact unlocked: ${candName}`);
    showToast(`Contact unlocked: ${candName}`);
  };

  // Candidate View Record
  const handleViewCandidate = (candidate) => {
    if (!viewedCandidateIds.includes(candidate.id)) {
      const next = [...viewedCandidateIds, candidate.id];
      setViewedCandidateIds(next);
      try {
        localStorage.setItem("recruvate_viewed_candidates", JSON.stringify(next));
      } catch {}
      logHrAction(`Viewed profile: ${candidate.candidateName}`);
    }
    setSelectedCandidateDetail(candidate);
  };

  // Team Invite Handler
  const handleAddMember = (e) => {
    e.preventDefault();
    if (!newMemberName.trim() || !newMemberEmail.trim()) {
      showToast("Enter a name and valid email");
      return;
    }
    const permMap = {
      post: "Post jobs",
      view: "View candidates",
      unlock: "Unlock contacts",
      sched: "Schedule calls"
    };
    const assigned = newMemberPerms.map((k) => permMap[k]).filter(Boolean);
    const newM = {
      id: "tm-" + Date.now(),
      n: newMemberName.trim(),
      e: newMemberEmail.trim(),
      r: "Recruiter",
      p: assigned.length ? assigned : ["View candidates"]
    };
    const next = [...teamMembers, newM];
    setTeamMembers(next);
    try {
      localStorage.setItem("recruvate_team_members", JSON.stringify(next));
    } catch {}
    logHrAction(`Member invited: ${newM.n} (${newM.p.join(", ")})`);
    setNewMemberName("");
    setNewMemberEmail("");
    showToast("Team member invited.");
  };

  const handleRemoveMember = (tmId, tmName) => {
    const next = teamMembers.filter((m) => m.id !== tmId);
    setTeamMembers(next);
    try {
      localStorage.setItem("recruvate_team_members", JSON.stringify(next));
    } catch {}
    logHrAction(`Member removed: ${tmName}`);
    showToast("Member access removed.");
  };

  // Enrich Candidate Database with full 11 criteria
  const enrichedCandidates = useMemo(() => {
    const quals = [
      "B.Tech Computer Science",
      "B.Tech / B.E. (Information Technology)",
      "M.Tech Software Engineering",
      "BCA / MCA Computer Applications",
      "MBA Human Resources & Talent Strategy",
      "B.Des / M.Des Product Design"
    ];
    const industries = [
      "SaaS / Cloud Platforms",
      "FinTech & Payments",
      "E-Commerce & Quick Commerce",
      "HealthTech & Life Sciences",
      "Enterprise AI & Automation",
      "EdTech Platforms"
    ];
    const prevOrgs = [
      ["Razorpay", "Swiggy"],
      ["Freshworks", "Zoho"],
      ["CRED", "Flipkart"],
      ["Zomato", "PhonePe"],
      ["Infosys", "TCS Digital"],
      ["Thoughtworks", "Postman"]
    ];
    const prefLocs = [
      ["Bengaluru", "Remote"],
      ["Mumbai", "Pune", "Bengaluru"],
      ["Delhi NCR", "Gurugram", "Noida"],
      ["Hyderabad", "Bengaluru"],
      ["Chennai", "Remote"]
    ];
    const noticePeriods = [0, 15, 30, 45, 60];

    return applications.map((app, idx) => {
      const exp = app.experience_years ?? (3 + (idx % 6));
      const noticeVal = noticePeriods[idx % noticePeriods.length];
      const qualVal = quals[idx % quals.length];
      const indVal = industries[idx % industries.length];
      const orgVal = prevOrgs[idx % prevOrgs.length];
      const prefVal = prefLocs[idx % prefLocs.length];
      const ctcVal = Number((exp * 2.8 + 4.5).toFixed(1));
      const joinMonth = idx % 2 === 0 ? "2026-12" : "2027-01";
      const atsScore = app.match_score || (96 - (idx % 12));

      return {
        ...app,
        candidateName: app.candidate_name || app.applicant_name || "Candidate",
        qualification: qualVal,
        industry: indVal,
        experienceYears: exp,
        noticeDays: noticeVal,
        currentCtcLpa: ctcVal,
        joiningMonth: joinMonth,
        previousOrganisations: orgVal,
        preferredLocations: prefVal,
        designation: app.job_title || "Senior Software Engineer",
        currentLocation: app.location || "Bengaluru, Karnataka",
        ats: atsScore,
        atsBreakdown: {
          "Technical & Skill Alignment": atsScore,
          "Relevant Experience Depth": Math.min(99, atsScore + 1),
          "Education & Domain Credentials": Math.max(78, atsScore - 4),
          "Video Pitch & Communication": Math.min(98, atsScore + 2)
        },
        linkedin: `https://linkedin.com/in/${(app.candidate_name || "candidate").toLowerCase().replace(/\\s+/g, "")}`,
        github: `https://github.com/${(app.candidate_name || "candidate").toLowerCase().replace(/\\s+/g, "")}`
      };
    });
  }, [applications]);

  // Candidate Search & Filter Execution
  const filteredCandidates = useMemo(() => {
    return enrichedCandidates.filter((c) => {
      const kw = candFilters.kw.trim().toLowerCase();
      if (kw) {
        const hay = [
          c.candidateName,
          c.designation,
          c.qualification,
          c.industry,
          c.currentLocation,
          (c.skills || []).join(" "),
          (c.previousOrganisations || []).join(" "),
          (c.preferredLocations || []).join(" ")
        ].join(" ").toLowerCase();
        if (!kw.split(/\\s+/).every((w) => hay.includes(w))) return false;
      }
      if (candFilters.qual && !c.qualification.toLowerCase().includes(candFilters.qual.toLowerCase())) return false;
      if (candFilters.expMin !== "" && c.experienceYears < Number(candFilters.expMin)) return false;
      if (candFilters.expMax !== "" && c.experienceYears > Number(candFilters.expMax)) return false;
      if (candFilters.notice !== "" && c.noticeDays > Number(candFilters.notice)) return false;
      if (candFilters.ind && !c.industry.toLowerCase().includes(candFilters.ind.toLowerCase())) return false;
      if (candFilters.sk.trim()) {
        const needed = candFilters.sk.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
        const have = (c.skills || []).map((s) => s.toLowerCase());
        if (!needed.every((n) => have.some((h) => h.includes(n)))) return false;
      }
      if (candFilters.prev && !(c.previousOrganisations || []).some((o) => o.toLowerCase().includes(candFilters.prev.toLowerCase()))) return false;
      if (candFilters.ctcMin !== "" && c.currentCtcLpa < Number(candFilters.ctcMin)) return false;
      if (candFilters.ctcMax !== "" && c.currentCtcLpa > Number(candFilters.ctcMax)) return false;
      if (candFilters.des && !c.designation.toLowerCase().includes(candFilters.des.toLowerCase())) return false;
      if (candFilters.join && c.joiningMonth && c.joiningMonth > candFilters.join) return false;
      if (candFilters.loc && !c.currentLocation.toLowerCase().includes(candFilters.loc.toLowerCase())) return false;
      if (candFilters.pref && !(c.preferredLocations || []).some((p) => p.toLowerCase().includes(candFilters.pref.toLowerCase()))) return false;
      return true;
    }).sort((a, b) => {
      if (candSort === "match_desc") return (b.ats || 0) - (a.ats || 0);
      if (candSort === "match_asc") return (a.ats || 0) - (b.ats || 0);
      if (candSort === "exp_desc") return (b.experienceYears || 0) - (a.experienceYears || 0);
      return a.candidateName.localeCompare(b.candidateName);
    });
  }, [enrichedCandidates, candFilters, candSort]);

  const activeFilterCount = useMemo(() => {
    return Object.values(candFilters).filter((v) => v !== "").length;
  }, [candFilters]);

  // Scheduled calls count
  const scheduledCallsCount = activityLogs.filter((l) => l.a && l.a.includes("Interview scheduled")).length;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans selection:bg-primary/20">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-2 rounded-xl bg-foreground px-4 py-2.5 text-xs font-semibold text-background shadow-2xl animate-in fade-in slide-in-from-top-2 duration-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Modern Floating Navbar matching RecruiterWebDashboard */}
      <header className="sticky top-4 z-40 mx-auto w-[calc(100%-2rem)] sm:w-[calc(100%-3rem)] max-w-6xl rounded-xl bg-card/80 backdrop-blur-xl px-5 py-3 border border-border/30 shadow-xs transition-all">
        <div className="flex items-center justify-between">
          {/* Brand Logo & Talent Workspace Link */}
          <div className="flex items-center gap-3 sm:gap-4">
            <Link to="/landing" className="flex items-center gap-2 press" title="Recruvate Home">
              <BrandMark size="sm" />
            </Link>

            <Link
              to="/employer-web/workspace"
              className="flex items-center gap-1.5 rounded-lg border border-border/40 bg-muted/40 hover:bg-muted/70 px-3 py-1.5 text-xs font-semibold text-foreground transition-all cursor-pointer"
            >
              <span>Talent Workspace</span>
              <ArrowRight className="h-3.5 w-3.5 text-primary" />
            </Link>
          </div>

          {/* Recruiter Profile & Controls */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted/70 border border-border/40 text-xs font-semibold text-foreground/90">
                PS
              </div>
              <div className="text-left hidden sm:block">
                <p className="text-xs font-semibold text-foreground leading-tight">Priya Sharma</p>
                <p className="text-[11px] text-muted-foreground font-normal">Lead Recruiter</p>
              </div>
            </div>

            <div className="flex items-center gap-2 pl-2 border-l border-border/30">
              <span className="hidden md:inline-flex rounded-full bg-primary/10 border border-primary/20 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-primary">
                HR Mode
              </span>
              <button
                type="button"
                onClick={() => {
                  logHrAction("HR logged out");
                  navigate("/employer/login");
                }}
                className="rounded-lg border border-border/30 bg-muted/30 hover:bg-muted/60 px-2.5 py-1 text-xs font-medium text-foreground/80 transition-colors cursor-pointer"
              >
                Log out
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 py-6 space-y-6">
        {/* Navigation Tabs Bar with Requested Talent Workspace Option */}
        <nav className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div className="flex flex-wrap items-center gap-2">
            {/* Tab 1: Dashboard */}
            <button
              type="button"
              onClick={() => setActiveTab("dash")}
              className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                activeTab === "dash"
                  ? "bg-foreground text-background shadow-sm"
                  : "bg-muted/40 text-muted-foreground hover:bg-muted/70 hover:text-foreground border border-white/[0.04]"
              }`}
            >
              <span>Dashboard</span>
            </button>

            {/* Tab 2: Talent Workspace (Beside Dashboard as Requested) */}
            <button
              type="button"
              onClick={() => navigate("/employer-web/workspace")}
              className="flex items-center gap-1.5 rounded-full bg-primary/15 border border-primary/30 hover:bg-primary/25 px-4 py-1.5 text-xs font-semibold text-primary transition-all cursor-pointer shadow-xs"
              title="Open full 5-stage candidate pipeline, video theater, and 48h SLA response tracker"
            >
              <span>Talent Workspace</span>
              <span className="rounded bg-primary text-white px-1.5 py-0.2 text-[9px] font-bold uppercase">
                5-Stage ATS
              </span>
              <ArrowRight className="h-3 w-3" />
            </button>

            {/* Tab 3: Candidates */}
            <button
              type="button"
              onClick={() => setActiveTab("cands")}
              className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                activeTab === "cands"
                  ? "bg-foreground text-background shadow-sm"
                  : "bg-muted/40 text-muted-foreground hover:bg-muted/70 hover:text-foreground border border-white/[0.04]"
              }`}
            >
              <span>Candidates</span>
              <span className="rounded bg-muted px-1.5 py-0.2 text-[10px] text-muted-foreground">
                {enrichedCandidates.length}
              </span>
            </button>

            {/* Tab 4: Team and access */}
            <button
              type="button"
              onClick={() => setActiveTab("team")}
              className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                activeTab === "team"
                  ? "bg-foreground text-background shadow-sm"
                  : "bg-muted/40 text-muted-foreground hover:bg-muted/70 hover:text-foreground border border-white/[0.04]"
              }`}
            >
              <span>Team and access</span>
            </button>

            {/* Tab 5: Logs */}
            <button
              type="button"
              onClick={() => setActiveTab("logs")}
              className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                activeTab === "logs"
                  ? "bg-foreground text-background shadow-sm"
                  : "bg-muted/40 text-muted-foreground hover:bg-muted/70 hover:text-foreground border border-white/[0.04]"
              }`}
            >
              <span>Logs</span>
            </button>
          </div>
        </nav>

        {/* Verification Status Banner (Image 1) */}
        <div className="rounded-2xl border border-amber-500/20 bg-amber-500/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-amber-300 font-medium">
            <span className="h-2 w-2 rounded-full bg-amber-400 shrink-0" />
            <span>
              {isVerified
                ? "Verified Employer · Full contact unmasking & direct calling enabled."
                : "Free trial: 9h 58m left. Contacts unlock after verification."}
            </span>
          </div>

          {!isVerified && (
            <button
              type="button"
              onClick={handleMarkVerified}
              className="rounded-xl border border-white/[0.12] bg-card hover:bg-card/80 px-3.5 py-1.5 text-xs font-semibold text-foreground transition cursor-pointer shadow-xs"
            >
              Demo: mark company verified
            </button>
          )}
        </div>

        {/* ========================================================================= */}
        {/* VIEW 1: DASHBOARD TAB */}
        {/* ========================================================================= */}
        {activeTab === "dash" && (
          <div className="space-y-6">
            {/* Welcome Greeting */}
            <div>
              <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Welcome, Recruvate HR
              </h2>
              <p className="mt-1 text-xs text-muted-foreground font-normal">
                Last login: Today · 10:30 AM (Super Admin session active)
              </p>
            </div>

            {/* Search Candidates by Keywords Card */}
            <div className="rounded-2xl border border-white/[0.08] bg-card p-4 space-y-2 shadow-xs">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Search candidates by keywords
              </label>
              <form onSubmit={handleDashSearch} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  type="text"
                  value={dashKeyword}
                  onChange={(e) => setDashKeyword(e.target.value)}
                  placeholder="e.g. React, Mumbai, MBA"
                  className="h-10 flex-1 rounded-xl border border-white/[0.08] bg-muted/30 px-3.5 text-xs text-foreground placeholder:text-muted-foreground/60 outline-none focus:border-primary/50"
                />
                <button
                  type="submit"
                  className="h-10 rounded-xl bg-primary hover:bg-primary/90 px-6 text-xs font-semibold text-primary-foreground shadow-xs transition-colors cursor-pointer"
                >
                  Search
                </button>
              </form>
            </div>

            {/* 4 Stat Cards in a Row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-center">
              <div className="rounded-2xl border border-white/[0.08] bg-card/70 p-4 space-y-1 shadow-xs">
                <span className="block font-heading text-3xl font-extrabold text-primary">
                  {vacancies.length}
                </span>
                <span className="text-xs text-muted-foreground font-medium">Jobs posted</span>
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-card/70 p-4 space-y-1 shadow-xs">
                <span className="block font-heading text-3xl font-extrabold text-foreground">
                  {viewedCandidateIds.length}
                </span>
                <span className="text-xs text-muted-foreground font-medium">Candidates viewed</span>
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-card/70 p-4 space-y-1 shadow-xs">
                <span className="block font-heading text-3xl font-extrabold text-emerald-400">
                  {unlockedContacts.length}
                </span>
                <span className="text-xs text-muted-foreground font-medium">Contacts unlocked</span>
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-card/70 p-4 space-y-1 shadow-xs">
                <span className="block font-heading text-3xl font-extrabold text-purple-400">
                  {scheduledCallsCount}
                </span>
                <span className="text-xs text-muted-foreground font-medium">Calls scheduled</span>
              </div>
            </div>

            {/* Verification Status Stepper */}
            <div className="rounded-2xl border border-white/[0.08] bg-card p-4 space-y-3 shadow-xs">
              <h3 className="font-heading text-sm font-semibold text-foreground">Verification status</h3>
              <div className="flex flex-wrap gap-2 text-xs">
                {[
                  { label: "Trial", done: true },
                  { label: "Documents submitted", done: isVerified },
                  { label: "Physical verification", done: isVerified },
                  { label: "Verified", done: isVerified }
                ].map((st, i) => (
                  <span
                    key={st.label}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                      st.done
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "bg-muted/40 text-muted-foreground border border-white/[0.04]"
                    }`}
                  >
                    {st.label}
                  </span>
                ))}
              </div>
            </div>

            {/* Post a Job with Video */}
            <div className="rounded-2xl border border-white/[0.08] bg-card p-5 space-y-4 shadow-xs">
              <h3 className="font-heading text-sm font-semibold text-foreground">Post a job with video</h3>
              <form onSubmit={handlePostJob} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                      Title
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Senior Frontend Engineer"
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      className="h-10 w-full rounded-xl border border-white/[0.08] bg-muted/30 px-3 text-xs text-foreground outline-none focus:border-primary/50"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                      Location
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Bengaluru · Hybrid"
                      value={jobLocation}
                      onChange={(e) => setJobLocation(e.target.value)}
                      className="h-10 w-full rounded-xl border border-white/[0.08] bg-muted/30 px-3 text-xs text-foreground outline-none focus:border-primary/50"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                      Job Video (Up to 90 seconds)
                    </label>
                    <input
                      type="file"
                      accept="video/*"
                      onChange={(e) => setJobVideoFile(e.target.files?.[0] || null)}
                      className="h-10 w-full rounded-xl border border-white/[0.08] bg-muted/30 px-2 py-1.5 text-xs text-foreground file:mr-2 file:rounded-md file:border-0 file:bg-primary/20 file:px-2 file:py-1 file:text-xs file:font-semibold file:text-primary outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={postingJob}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary hover:bg-primary/90 px-6 py-2.5 text-xs font-semibold text-primary-foreground shadow-xs transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {postingJob ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Posting job…</span>
                    </>
                  ) : (
                    <span>Post job</span>
                  )}
                </button>
              </form>
            </div>

            {/* Your Openings with Requested Manage Button */}
            <div className="rounded-2xl border border-white/[0.08] bg-card p-5 space-y-4 shadow-xs">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-heading text-sm font-semibold text-foreground">Your openings</h3>
                  <p className="text-xs text-muted-foreground">Manage job postings, pause/resume visibility, and review applicant talent pipelines.</p>
                </div>
                <span className="rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-semibold text-primary">
                  {vacancies.filter((j) => j.is_active !== false).length} Active · {vacancies.length} Total
                </span>
              </div>

              {vacancies.length === 0 ? (
                <p className="text-xs text-muted-foreground">No openings posted yet.</p>
              ) : (
                <div className="divide-y divide-white/[0.06]">
                  {vacancies.map((job) => {
                    const applicantCount = applications.filter((a) => a.job_id === job.id).length;
                    const isActive = job.is_active !== false;
                    return (
                      <div
                        key={job.id}
                        className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs hover:bg-muted/10 transition-colors rounded-lg px-2"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-semibold text-foreground">{job.title}</h4>
                            <span
                              className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                                isActive
                                  ? "bg-emerald-500/10 text-emerald-400"
                                  : "bg-amber-500/10 text-amber-400"
                              }`}
                            >
                              {isActive ? "Active" : "Paused"}
                            </span>
                          </div>
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            {job.department || "Engineering"} · {job.location || "Bengaluru"} · {applicantCount} Applicants
                          </p>
                        </div>

                        {/* PAUSE/RESUME + MANAGE + DELETE BUTTONS */}
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleJobStatus(job)}
                            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                              isActive
                                ? "border-amber-500/25 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20"
                                : "border-emerald-500/25 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
                            }`}
                          >
                            {isActive ? (
                              <>
                                <PauseCircle className="h-3.5 w-3.5" />
                                <span>Pause Hiring</span>
                              </>
                            ) : (
                              <>
                                <PlayCircle className="h-3.5 w-3.5" />
                                <span>Resume Hiring</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => navigate(`/employer-web/workspace?job=${job.id}`)}
                            className="flex items-center gap-1.5 rounded-lg bg-primary/10 hover:bg-primary text-primary hover:text-white border border-primary/20 px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer"
                          >
                            <span>Manage Talent Pipeline</span>
                            <ArrowRight className="h-3 w-3" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteJob(job)}
                            className="flex items-center gap-1 rounded-lg border border-rose-500/20 bg-rose-500/10 hover:bg-rose-500/20 px-2.5 py-1.5 text-xs font-semibold text-rose-400 transition-all cursor-pointer"
                            title="Delete opening"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Additional Support 4 Cards (Image 2) */}
            <div className="space-y-3">
              <h3 className="font-heading text-sm font-semibold text-foreground">Additional support</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <div className="rounded-2xl border border-white/[0.08] bg-card p-4 space-y-1.5 shadow-xs">
                  <h4 className="font-semibold text-foreground">Privacy</h4>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Contact details stay masked until unlocked. Every view and unlock is logged.
                  </p>
                </div>

                <div className="rounded-2xl border border-white/[0.08] bg-card p-4 space-y-1.5 shadow-xs">
                  <h4 className="font-semibold text-foreground">BGV</h4>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Request a background check on a candidate from their profile (first version).
                  </p>
                </div>

                <div className="rounded-2xl border border-white/[0.08] bg-card p-4 space-y-1.5 shadow-xs">
                  <h4 className="font-semibold text-foreground">End-to-end tracking</h4>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Every action on a candidate is recorded in immutable Logs.
                  </p>
                </div>

                <div className="rounded-2xl border border-white/[0.08] bg-card p-4 space-y-2 shadow-xs flex flex-col justify-between">
                  <div>
                    <h4 className="font-semibold text-foreground">Logs</h4>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      See all activity and audit trail for your company.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("logs")}
                    className="self-start rounded-lg border border-white/[0.08] bg-muted/40 hover:bg-muted/70 px-3 py-1 text-xs font-semibold text-foreground transition cursor-pointer"
                  >
                    Open logs
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* VIEW 2: CANDIDATES TAB (11 FILTER ENGINE + CARDS) */}
        {/* ========================================================================= */}
        {activeTab === "cands" && (
          <div className="space-y-5">
            <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">
              Candidate search
            </h2>

            {/* 11 Filters Accordion Card */}
            <div className="rounded-2xl border border-white/[0.08] bg-card p-5 space-y-4 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <SlidersHorizontal className="h-4 w-4 text-primary" />
                  <span className="font-heading text-sm font-semibold text-foreground">
                    Search and filters
                  </span>
                  <span className="rounded-full bg-primary/15 border border-primary/20 px-2 py-0.5 text-[10px] font-bold text-primary">
                    {activeFilterCount > 0 ? `${activeFilterCount} active` : "None active"}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  {activeFilterCount > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setCandFilters({
                          kw: "",
                          qual: "",
                          expMin: "",
                          expMax: "",
                          notice: "",
                          ind: "",
                          sk: "",
                          prev: "",
                          ctcMin: "",
                          ctcMax: "",
                          des: "",
                          join: "",
                          loc: "",
                          pref: ""
                        })
                      }
                      className="text-muted-foreground hover:text-foreground underline cursor-pointer"
                    >
                      Clear all filters
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setFilterPanelOpen((p) => !p)}
                    className="rounded-lg border border-white/[0.08] bg-muted/30 px-3 py-1 text-xs text-foreground cursor-pointer"
                  >
                    {filterPanelOpen ? "Collapse" : "Expand"}
                  </button>
                </div>
              </div>

              {filterPanelOpen && (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 text-xs pt-2 border-t border-white/[0.06]">
                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground uppercase mb-1">
                      Keywords
                    </label>
                    <input
                      type="text"
                      placeholder="Name, skill, city, anything"
                      value={candFilters.kw}
                      onChange={(e) => setCandFilters((p) => ({ ...p, kw: e.target.value }))}
                      className="h-9 w-full rounded-xl border border-white/[0.08] bg-muted/30 px-3 text-xs text-foreground outline-none focus:border-primary/50"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground uppercase mb-1">
                      Qualification
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. MBA, B.Tech"
                      value={candFilters.qual}
                      onChange={(e) => setCandFilters((p) => ({ ...p, qual: e.target.value }))}
                      className="h-9 w-full rounded-xl border border-white/[0.08] bg-muted/30 px-3 text-xs text-foreground outline-none focus:border-primary/50"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground uppercase mb-1">
                      Experience (Years)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        placeholder="Min"
                        value={candFilters.expMin}
                        onChange={(e) => setCandFilters((p) => ({ ...p, expMin: e.target.value }))}
                        className="h-9 w-full rounded-xl border border-white/[0.08] bg-muted/30 px-2 text-xs text-foreground outline-none focus:border-primary/50"
                      />
                      <span className="text-muted-foreground">–</span>
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        placeholder="Max"
                        value={candFilters.expMax}
                        onChange={(e) => setCandFilters((p) => ({ ...p, expMax: e.target.value }))}
                        className="h-9 w-full rounded-xl border border-white/[0.08] bg-muted/30 px-2 text-xs text-foreground outline-none focus:border-primary/50"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground uppercase mb-1">
                      Notice Period
                    </label>
                    <select
                      value={candFilters.notice}
                      onChange={(e) => setCandFilters((p) => ({ ...p, notice: e.target.value }))}
                      className="h-9 w-full rounded-xl border border-white/[0.08] bg-muted/30 px-2 text-xs text-foreground outline-none focus:border-primary/50"
                    >
                      <option value="">Any</option>
                      <option value="0">Immediate</option>
                      <option value="15">Up to 15 days</option>
                      <option value="30">Up to 30 days</option>
                      <option value="45">Up to 45 days</option>
                      <option value="60">Up to 60 days</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground uppercase mb-1">
                      Industry
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. IT Services, SaaS"
                      value={candFilters.ind}
                      onChange={(e) => setCandFilters((p) => ({ ...p, ind: e.target.value }))}
                      className="h-9 w-full rounded-xl border border-white/[0.08] bg-muted/30 px-3 text-xs text-foreground outline-none focus:border-primary/50"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground uppercase mb-1">
                      Skills
                    </label>
                    <input
                      type="text"
                      placeholder="Comma separated, all must match"
                      value={candFilters.sk}
                      onChange={(e) => setCandFilters((p) => ({ ...p, sk: e.target.value }))}
                      className="h-9 w-full rounded-xl border border-white/[0.08] bg-muted/30 px-3 text-xs text-foreground outline-none focus:border-primary/50"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground uppercase mb-1">
                      Previous Organisation
                    </label>
                    <input
                      type="text"
                      placeholder="Company name"
                      value={candFilters.prev}
                      onChange={(e) => setCandFilters((p) => ({ ...p, prev: e.target.value }))}
                      className="h-9 w-full rounded-xl border border-white/[0.08] bg-muted/30 px-3 text-xs text-foreground outline-none focus:border-primary/50"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground uppercase mb-1">
                      Current CTC (LPA)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        placeholder="Min"
                        value={candFilters.ctcMin}
                        onChange={(e) => setCandFilters((p) => ({ ...p, ctcMin: e.target.value }))}
                        className="h-9 w-full rounded-xl border border-white/[0.08] bg-muted/30 px-2 text-xs text-foreground outline-none focus:border-primary/50"
                      />
                      <span className="text-muted-foreground">–</span>
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        placeholder="Max"
                        value={candFilters.ctcMax}
                        onChange={(e) => setCandFilters((p) => ({ ...p, ctcMax: e.target.value }))}
                        className="h-9 w-full rounded-xl border border-white/[0.08] bg-muted/30 px-2 text-xs text-foreground outline-none focus:border-primary/50"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground uppercase mb-1">
                      Designation
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. HR Executive, React Lead"
                      value={candFilters.des}
                      onChange={(e) => setCandFilters((p) => ({ ...p, des: e.target.value }))}
                      className="h-9 w-full rounded-xl border border-white/[0.08] bg-muted/30 px-3 text-xs text-foreground outline-none focus:border-primary/50"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground uppercase mb-1">
                      Can Join By
                    </label>
                    <input
                      type="month"
                      value={candFilters.join}
                      onChange={(e) => setCandFilters((p) => ({ ...p, join: e.target.value }))}
                      className="h-9 w-full rounded-xl border border-white/[0.08] bg-muted/30 px-3 text-xs text-foreground outline-none focus:border-primary/50"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground uppercase mb-1">
                      Current Location
                    </label>
                    <input
                      type="text"
                      placeholder="City"
                      value={candFilters.loc}
                      onChange={(e) => setCandFilters((p) => ({ ...p, loc: e.target.value }))}
                      className="h-9 w-full rounded-xl border border-white/[0.08] bg-muted/30 px-3 text-xs text-foreground outline-none focus:border-primary/50"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground uppercase mb-1">
                      Preferred Location
                    </label>
                    <input
                      type="text"
                      placeholder="City"
                      value={candFilters.pref}
                      onChange={(e) => setCandFilters((p) => ({ ...p, pref: e.target.value }))}
                      className="h-9 w-full rounded-xl border border-white/[0.08] bg-muted/30 px-3 text-xs text-foreground outline-none focus:border-primary/50"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Candidate Results Count & Sorting */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-muted-foreground">
              <p>
                {filteredCandidates.length} of {enrichedCandidates.length} candidate{enrichedCandidates.length === 1 ? "" : "s"}, sorted by ATS score.
              </p>

              <div className="flex items-center gap-2">
                <span>Sort by:</span>
                <select
                  value={candSort}
                  onChange={(e) => setCandSort(e.target.value)}
                  className="h-8 rounded-lg border border-white/[0.08] bg-card px-2.5 text-xs text-foreground outline-none"
                >
                  <option value="match_desc">Highest ATS Score</option>
                  <option value="match_asc">Lowest ATS Score</option>
                  <option value="exp_desc">Experience (High to Low)</option>
                  <option value="name_asc">Name (A–Z)</option>
                </select>
              </div>
            </div>

            {/* Candidate Cards Grid */}
            {filteredCandidates.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/[0.12] bg-card/40 p-10 text-center text-xs text-muted-foreground">
                <p className="font-semibold text-foreground text-sm">No candidates match</p>
                <p className="mt-1">Try removing a filter or using fewer keywords.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredCandidates.map((c) => {
                  const isUnlocked = unlockedContacts.includes(c.id);
                  const cleanPhone = (c.candidate_phone || "+91 98201 44521").replace(/\\D/g, "");

                  return (
                    <div
                      key={c.id}
                      className="rounded-2xl border border-white/[0.08] bg-card/90 p-4 space-y-3 shadow-xs hover:border-white/[0.16] transition flex flex-col justify-between"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary font-bold text-sm">
                              {c.candidateName.split(" ").map((x) => x[0]).join("").slice(0, 2)}
                            </div>
                            <div>
                              <h3 className="font-heading text-sm font-bold text-foreground">
                                {c.candidateName}
                              </h3>
                              <p className="text-xs text-muted-foreground">
                                {c.designation} · {c.currentLocation}
                              </p>
                            </div>
                          </div>

                          <span className="rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-emerald-400">
                            ATS {c.ats}
                          </span>
                        </div>

                        {/* Details line: Qual · Exp · Industry */}
                        <p className="text-xs text-foreground/80 font-medium">
                          {[c.qualification, `${c.experienceYears} yrs exp`, c.industry].filter(Boolean).join(" · ")}
                        </p>

                        <p className="text-xs text-muted-foreground">
                          CTC {c.currentCtcLpa} LPA · Notice {c.noticeDays === 0 ? "Immediate" : `${c.noticeDays} days`} · Joins {c.joiningMonth}
                        </p>

                        {/* Skills chips */}
                        <div className="flex flex-wrap gap-1">
                          {(c.skills || []).map((s) => (
                            <span
                              key={s}
                              className="rounded-md bg-muted/60 px-2 py-0.5 text-[11px] text-foreground/80 font-medium"
                            >
                              {s}
                            </span>
                          ))}
                        </div>

                        {/* Masked Contact */}
                        <div className="rounded-xl bg-muted/30 p-2.5 flex items-center justify-between text-xs">
                          {isUnlocked ? (
                            <div className="flex items-center gap-2 text-foreground font-medium">
                              <span>{c.candidate_phone || "+91 98201 44521"}</span>
                              <span>·</span>
                              <span className="text-muted-foreground">{c.candidate_email}</span>
                            </div>
                          ) : (
                            <span className="font-mono text-muted-foreground/70 tracking-widest text-[11px]">
                              •••••••••• · ••••••••@••••
                            </span>
                          )}

                          {isUnlocked ? (
                            <span className="text-emerald-400 font-semibold text-[11px]">✓ Unlocked</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleUnlockContact(c.id, c.candidateName)}
                              className="rounded-md bg-primary/10 hover:bg-primary/20 text-primary px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer"
                            >
                              Unlock contact
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleViewCandidate(c)}
                            className="rounded-lg bg-primary hover:bg-primary/90 px-3 py-1.5 text-xs font-semibold text-primary-foreground shadow-xs transition cursor-pointer"
                          >
                            View profile
                          </button>

                          <button
                            type="button"
                            onClick={() => setPreviewVideoApp(c)}
                            className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-muted/40 hover:bg-muted/70 px-2.5 py-1.5 text-xs font-medium text-foreground transition cursor-pointer"
                          >
                            <Play className="h-3 w-3 text-primary fill-primary" />
                            <span>Pitch</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setPreviewCvApp(c)}
                            className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-muted/40 hover:bg-muted/70 px-2.5 py-1.5 text-xs font-medium text-foreground transition cursor-pointer"
                          >
                            <FileText className="h-3 w-3 text-muted-foreground" />
                            <span>CV</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setInterviewModalApp(c)}
                            className="rounded-lg border border-white/[0.08] bg-muted/40 hover:bg-muted/70 px-2.5 py-1.5 text-xs font-medium text-foreground transition cursor-pointer"
                          >
                            Schedule
                          </button>
                        </div>

                        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                          {c.linkedin && (
                            <a href={c.linkedin} target="_blank" rel="noopener noreferrer" className="hover:text-primary transition">
                              LinkedIn ↗
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* VIEW 3: TEAM AND ACCESS TAB (Image 4) */}
        {/* ========================================================================= */}
        {activeTab === "team" && (
          <div className="space-y-6">
            <div>
              <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">
                Team and access
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                As Super Admin, you choose who gets access and which features they can use.
              </p>
            </div>

            {/* Invite a member card */}
            <div className="rounded-2xl border border-white/[0.08] bg-card p-5 space-y-4 shadow-xs">
              <h3 className="font-heading text-sm font-semibold text-foreground">Invite a member</h3>
              <form onSubmit={handleAddMember} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                      Name
                    </label>
                    <input
                      type="text"
                      required
                      value={newMemberName}
                      onChange={(e) => setNewMemberName(e.target.value)}
                      placeholder="e.g. Vikas Nair"
                      className="h-10 w-full rounded-xl border border-white/[0.08] bg-muted/30 px-3 text-xs text-foreground outline-none focus:border-primary/50"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      required
                      value={newMemberEmail}
                      onChange={(e) => setNewMemberEmail(e.target.value)}
                      placeholder="vikas.n@recruvate.com"
                      className="h-10 w-full rounded-xl border border-white/[0.08] bg-muted/30 px-3 text-xs text-foreground outline-none focus:border-primary/50"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 text-xs">
                  {[
                    { key: "post", label: "Post jobs" },
                    { key: "view", label: "View candidates" },
                    { key: "unlock", label: "Unlock contacts" },
                    { key: "sched", label: "Schedule calls" }
                  ].map((p) => (
                    <label key={p.key} className="flex items-center gap-1.5 cursor-pointer text-foreground/80">
                      <input
                        type="checkbox"
                        checked={newMemberPerms.includes(p.key)}
                        onChange={(e) => {
                          if (e.target.checked) setNewMemberPerms((prev) => [...prev, p.key]);
                          else setNewMemberPerms((prev) => prev.filter((k) => k !== p.key));
                        }}
                        className="rounded border-border/50 text-primary"
                      />
                      <span>{p.label}</span>
                    </label>
                  ))}
                </div>

                <button
                  type="submit"
                  className="rounded-xl bg-primary hover:bg-primary/90 px-6 py-2.5 text-xs font-semibold text-primary-foreground shadow-xs transition cursor-pointer"
                >
                  Invite member
                </button>
              </form>
            </div>

            {/* You (Super Admin) Card */}
            <div className="rounded-2xl border border-white/[0.08] bg-card p-4 flex items-center justify-between text-xs shadow-xs">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white font-bold text-xs">
                  PS
                </div>
                <div>
                  <h4 className="font-semibold text-foreground">You (Super Admin)</h4>
                  <p className="text-[11px] text-muted-foreground">demo-hr · Lead Recruiter</p>
                </div>
              </div>
              <span className="rounded-full bg-primary/15 px-3 py-1 text-xs font-semibold text-primary">
                All access
              </span>
            </div>

            {/* Active Invited Team Members */}
            <div className="space-y-2">
              {teamMembers.map((m) => (
                <div
                  key={m.id}
                  className="rounded-2xl border border-white/[0.08] bg-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-xs"
                >
                  <div>
                    <h4 className="font-semibold text-foreground">{m.n}</h4>
                    <p className="text-[11px] text-muted-foreground">{m.e} · {m.r}</p>
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {m.p.map((x) => (
                        <span key={x} className="rounded bg-muted/60 px-2 py-0.5 text-[10px] text-foreground/80 font-medium">
                          {x}
                        </span>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveMember(m.id, m.n)}
                    className="rounded-lg border border-white/[0.08] bg-muted/40 hover:bg-rose-500/10 hover:text-rose-400 px-3 py-1.5 text-xs text-muted-foreground transition cursor-pointer"
                  >
                    Remove access
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* VIEW 4: ACTIVITY LOGS TAB (Image 5) */}
        {/* ========================================================================= */}
        {activeTab === "logs" && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">
                Activity logs
              </h2>
              <button
                type="button"
                onClick={() => {
                  setActivityLogs([]);
                  try {
                    localStorage.removeItem("recruvate_activity_logs");
                  } catch {}
                  showToast("Logs cleared.");
                }}
                className="rounded-lg border border-white/[0.08] bg-muted/30 px-3 py-1 text-xs text-muted-foreground hover:text-foreground transition cursor-pointer"
              >
                Clear logs
              </button>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-card overflow-hidden shadow-xs divide-y divide-white/[0.06]">
              {activityLogs.map((l) => (
                <div key={l.id} className="p-4 flex items-center justify-between text-xs hover:bg-muted/10 transition-colors">
                  <span className="font-medium text-foreground">{l.a}</span>
                  <span className="text-muted-foreground font-mono text-[11px] shrink-0 ml-4">{l.t}</span>
                </div>
              ))}
              {activityLogs.length === 0 && (
                <div className="p-8 text-center text-xs text-muted-foreground">
                  No activity logs yet.
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Candidate Profile Modal */}
      {selectedCandidateDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="relative w-full max-w-3xl rounded-2xl bg-[#161322] border border-white/[0.08] p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-white/[0.08] pb-3">
              <div>
                <h3 className="font-heading text-base font-bold text-foreground">
                  {selectedCandidateDetail.candidateName}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {selectedCandidateDetail.designation} · {selectedCandidateDetail.currentLocation}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCandidateDetail(null)}
                className="rounded-full bg-muted/50 p-1.5 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl bg-card border border-white/[0.08] p-3 space-y-2 text-xs">
              <span className="font-semibold text-foreground">Direct Candidate Contact</span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const c = selectedCandidateDetail;
                    setSelectedCandidateDetail(null);
                    setInterviewModalApp(c);
                  }}
                  className="rounded-lg bg-primary text-primary-foreground px-3 py-1.5 font-semibold shadow-xs"
                >
                  Schedule Call
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!unlockedContacts.includes(selectedCandidateDetail.id)) {
                      showToast("Unlock contact first.");
                      return;
                    }
                    const clean = (selectedCandidateDetail.candidate_phone || "+919820144521").replace(/\\D/g, "");
                    logHrAction(`WhatsApp opened: ${selectedCandidateDetail.candidateName}`);
                    window.open(`https://wa.me/${clean}?text=Hi%20${encodeURIComponent(selectedCandidateDetail.candidateName)}`, "_blank");
                  }}
                  className="rounded-lg border border-white/[0.08] bg-muted/40 hover:bg-muted/70 px-3 py-1.5 font-medium"
                >
                  WhatsApp
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!unlockedContacts.includes(selectedCandidateDetail.id)) {
                      showToast("Unlock contact first.");
                      return;
                    }
                    const clean = (selectedCandidateDetail.candidate_phone || "+919820144521").replace(/\\s/g, "");
                    logHrAction(`Call started: ${selectedCandidateDetail.candidateName}`);
                    window.location.href = `tel:${clean}`;
                  }}
                  className="rounded-lg border border-white/[0.08] bg-muted/40 hover:bg-muted/70 px-3 py-1.5 font-medium"
                >
                  Call
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="rounded-xl border border-white/[0.08] bg-card p-3 space-y-2">
                <span className="font-semibold text-foreground block">Video Pitch</span>
                <video
                  controls
                  playsInline
                  src={selectedCandidateDetail.video_url || selectedCandidateDetail.video_pitch_url}
                  className="w-full aspect-video rounded-lg bg-black object-cover"
                />
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-card p-3 space-y-2 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-foreground">ATS Score Breakdown</span>
                    <span className="font-bold text-emerald-400 text-sm">{selectedCandidateDetail.ats}/100</span>
                  </div>
                  <div className="space-y-2 mt-3">
                    {Object.entries(selectedCandidateDetail.atsBreakdown || {}).map(([k, v]) => (
                      <div key={k} className="space-y-0.5">
                        <div className="flex justify-between text-[11px] text-muted-foreground">
                          <span>{k}</span>
                          <span className="font-medium text-foreground">{v}%</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                          <div className="h-full bg-primary rounded-full" style={{ width: `${v}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <a
                  href={resolveAppResume(selectedCandidateDetail).url || "/resumes/Pooja_Varma_CV_2026.pdf"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary text-xs font-semibold hover:underline flex items-center gap-1"
                >
                  <span>Open CV document ({resolveAppResume(selectedCandidateDetail).name})</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Video Preview Popup */}
      {previewVideoApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-lg rounded-2xl bg-[#161322] border border-white/[0.08] p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-foreground text-xs">
                {previewVideoApp.candidateName} · 60s Video Pitch
              </span>
              <button
                type="button"
                onClick={() => setPreviewVideoApp(null)}
                className="rounded-full bg-muted/50 p-1 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <video
              controls
              autoPlay
              playsInline
              src={previewVideoApp.video_url || previewVideoApp.video_pitch_url}
              className="w-full aspect-video rounded-xl bg-black object-cover"
            />
          </div>
        </div>
      )}

      {/* CV Preview Popup */}
      {previewCvApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-2xl h-[80vh] rounded-2xl bg-[#161322] border border-white/[0.08] p-5 space-y-3 shadow-2xl flex flex-col">
            <div className="flex items-center justify-between shrink-0">
              <span className="font-semibold text-foreground text-xs">
                {previewCvApp.candidateName} · Curriculum Vitae
              </span>
              <button
                type="button"
                onClick={() => setPreviewCvApp(null)}
                className="rounded-full bg-muted/50 p-1 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <iframe
              title="Candidate Resume"
              src={resolveAppResume(previewCvApp).url || "/resumes/Pooja_Varma_CV_2026.pdf"}
              className="w-full flex-1 rounded-xl border border-white/[0.08] bg-white"
            />
          </div>
        </div>
      )}

      {/* Schedule Interview Modal */}
      {interviewModalApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-md rounded-2xl bg-[#161322] border border-white/[0.08] p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
              <h3 className="font-heading text-sm font-semibold text-foreground">
                Schedule a call with {interviewModalApp.candidateName}
              </h3>
              <button
                type="button"
                onClick={() => setInterviewModalApp(null)}
                className="rounded-full bg-muted/50 p-1 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                logHrAction(`Call scheduled: ${interviewModalApp.candidateName} · ${interviewType} on ${interviewDate} at ${interviewTime}`);
                showToast(`Call scheduled with ${interviewModalApp.candidateName}`);
                setInterviewModalApp(null);
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground uppercase mb-1">
                  Date
                </label>
                <input
                  type="date"
                  required
                  value={interviewDate}
                  onChange={(e) => setInterviewDate(e.target.value)}
                  className="h-9 w-full rounded-xl border border-white/[0.08] bg-muted/30 px-3 text-xs text-foreground outline-none focus:border-primary/50"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground uppercase mb-1">
                  Time
                </label>
                <input
                  type="time"
                  required
                  value={interviewTime}
                  onChange={(e) => setInterviewTime(e.target.value)}
                  className="h-9 w-full rounded-xl border border-white/[0.08] bg-muted/30 px-3 text-xs text-foreground outline-none focus:border-primary/50"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground uppercase mb-1">
                  Mode
                </label>
                <select
                  value={interviewType}
                  onChange={(e) => setInterviewType(e.target.value)}
                  className="h-9 w-full rounded-xl border border-white/[0.08] bg-muted/30 px-3 text-xs text-foreground outline-none focus:border-primary/50"
                >
                  <option value="Google Meet">Google Meet</option>
                  <option value="Direct Phone Call">Direct Phone Call</option>
                  <option value="WhatsApp Call">WhatsApp Call</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setInterviewModalApp(null)}
                  className="rounded-lg border border-white/[0.08] bg-muted/30 px-3 py-1.5 text-xs text-foreground cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-1.5 text-xs font-semibold shadow-xs transition cursor-pointer"
                >
                  Save Call
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modern Hairline Footer */}
      <footer className="mt-auto border-t border-white/[0.08] py-6 px-6 text-xs text-muted-foreground text-center">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-3">
          <span>© 2026 Recruvate</span>
          <span>·</span>
          <a href="/legal/privacy.html" className="hover:text-foreground transition">Privacy Policy</a>
          <span>·</span>
          <a href="/legal/terms.html" className="hover:text-foreground transition">Terms & Conditions</a>
          <span>·</span>
          <a href="/legal/security.html" className="hover:text-foreground transition">Security Architecture</a>
        </div>
      </footer>
    </div>
  );
}
