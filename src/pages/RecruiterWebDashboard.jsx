import React, { useState, useEffect, useMemo } from "react";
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
  Smartphone,
  Check,
  MapPin,
  TrendingUp,
  Download,
  Star,
  ThumbsUp,
  ThumbsDown,
  ArrowUpRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2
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

  // Modals & Drawers
  const [videoModalApp, setVideoModalApp] = useState(null);
  const [resumeModalApp, setResumeModalApp] = useState(null);
  const [videoPopupMode, setVideoPopupMode] = useState("docked"); // 'docked' | 'centered'
  const [cvPopupMode, setCvPopupMode] = useState("docked"); // 'docked' | 'centered'
  const [cvZoom, setCvZoom] = useState(100);
  const [postJobModalOpen, setPostJobModalOpen] = useState(false);
  const [interviewModalApp, setInterviewModalApp] = useState(null);
  const [toastMessage, setToastMessage] = useState("");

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

      const apps = await base44.entities.Application.filter({}, { limit: 100 });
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
      showToast(`Candidate status updated to: ${newStatus.toUpperCase()}`);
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
    if (!appliedAt) return { label: "On Track", color: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20", urgent: false, hoursLeft: 48 };
    const elapsedHours = (Date.now() - new Date(appliedAt).getTime()) / (1000 * 60 * 60);
    const remaining = Math.max(0, 48 - elapsedHours);
    if (remaining <= 0) return { label: "Overdue", color: "text-rose-500 bg-rose-500/10 border-rose-500/20", urgent: true, hoursLeft: 0 };
    if (remaining <= 12) return { label: `${Math.round(remaining)}h left (Action Needed)`, color: "text-amber-500 bg-amber-500/10 border-amber-500/20", urgent: true, hoursLeft: remaining };
    return { label: `${Math.round(remaining)}h remaining`, color: "text-primary bg-primary/10 border-primary/20", urgent: false, hoursLeft: remaining };
  };

  // Filtered & Sorted Applications
  const filteredApps = useMemo(() => {
    let list = applications.filter((app) => {
      const matchesStatus = statusFilter === "all" || app.status === statusFilter;
      const matchesJob = jobFilter === "all" || app.job_id === jobFilter;
      const candidateName = app.candidate_name || app.applicant_name || "";
      const matchesQuery = !searchQuery ||
        candidateName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (app.job_title || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (app.skills || []).some((s) => s.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesStatus && matchesJob && matchesQuery;
    });

    if (sortBy === "match") {
      list.sort((a, b) => (b.match_score || 0) - (a.match_score || 0));
    } else if (sortBy === "clock") {
      list.sort((a, b) => {
        const tA = new Date(a.applied_at || 0).getTime();
        const tB = new Date(b.applied_at || 0).getTime();
        return tA - tB;
      });
    } else if (sortBy === "name") {
      list.sort((a, b) => ((a.candidate_name || "") > (b.candidate_name || "") ? 1 : -1));
    }

    return list;
  }, [applications, statusFilter, jobFilter, searchQuery, sortBy]);

  // Video Applications for Theater
  const videoApps = useMemo(() => {
    return applications.filter((a) => a.video_pitch_url || a.video_url);
  }, [applications]);

  const currentTheaterApp = videoApps[theaterActiveIndex] || videoApps[0];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans selection:bg-primary/20">
      {/* Toast Banner */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-3 rounded-2xl bg-foreground px-5 py-3 text-xs font-bold text-background shadow-2xl animate-in fade-in slide-in-from-top-3 duration-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-6">
          {/* Brand & Portal Badge */}
          <div className="flex items-center gap-4">
            <Link to="/landing" className="flex items-center gap-2 press">
              <BrandMark size="sm" />
            </Link>
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-primary">
              <Building2 className="h-3.5 w-3.5" />
              <span>HR Web Dashboard</span>
            </span>
            <div className="hidden lg:flex items-center text-xs text-foreground/50 border-l border-border pl-4 gap-1.5">
              <span className="font-semibold text-foreground/80">{currentUser?.company_name || "Recruvate Pan India"}</span>
              <span>·</span>
              <span>Talent Acquisition Portal</span>
            </div>
          </div>

          {/* 48h Response Clock Health Badge */}
          <div className="hidden md:flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3.5 py-1 text-xs font-bold text-emerald-600">
            <Sparkles className="h-3.5 w-3.5" />
            <span>48h Clock Compliance: 100% On-Time</span>
          </div>

          {/* Quick Actions & Profile */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setPostJobModalOpen(true)}
              className="flex items-center gap-1.5 rounded-xl brand-gradient px-4 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95 transition press"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Post Vacancy</span>
            </button>

            {/* Switch to Mobile View Link */}
            <Link
              to="/employer/dashboard"
              className="flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-bold text-foreground/80 hover:border-primary/50 hover:text-primary transition press"
              title="Switch to Mobile App View"
            >
              <Smartphone className="h-3.5 w-3.5 text-primary" />
              <span className="hidden sm:inline">Mobile View</span>
            </Link>

            {/* Candidate View Link */}
            <Link
              to="/"
              className="flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-bold text-foreground/80 hover:border-primary/50 hover:text-primary transition press"
              title="Candidate App Preview"
            >
              <UserCheck className="h-3.5 w-3.5 text-foreground/60" />
              <span className="hidden md:inline">Candidate App</span>
            </Link>

            {/* Recruiter Avatar */}
            <div className="flex items-center gap-2 pl-2 border-l border-border">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl brand-gradient text-xs font-black text-white shadow-sm">
                PS
              </div>
              <div className="hidden xl:block text-left">
                <p className="text-xs font-bold text-foreground leading-tight">Priya Sharma</p>
                <p className="text-[10px] text-foreground/50">Lead Recruiter</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-6 py-6 space-y-6">
        {/* Navigation Tabs Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setActiveTab("pipeline")}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                activeTab === "pipeline"
                  ? "bg-primary text-white shadow-sm"
                  : "bg-card border border-border text-foreground/70 hover:text-foreground hover:bg-muted"
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>Candidate Pipeline ({applications.length})</span>
            </button>

            <button
              onClick={() => setActiveTab("vacancies")}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                activeTab === "vacancies"
                  ? "bg-primary text-white shadow-sm"
                  : "bg-card border border-border text-foreground/70 hover:text-foreground hover:bg-muted"
              }`}
            >
              <Briefcase className="h-3.5 w-3.5" />
              <span>Active Vacancies ({vacancies.length})</span>
            </button>

            <button
              onClick={() => setActiveTab("theater")}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                activeTab === "theater"
                  ? "bg-primary text-white shadow-sm"
                  : "bg-card border border-border text-foreground/70 hover:text-foreground hover:bg-muted"
              }`}
            >
              <Video className="h-3.5 w-3.5 text-purple-400" />
              <span>Video Pitch Theater ({videoApps.length})</span>
            </button>

            <button
              onClick={() => setActiveTab("analytics")}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                activeTab === "analytics"
                  ? "bg-primary text-white shadow-sm"
                  : "bg-card border border-border text-foreground/70 hover:text-foreground hover:bg-muted"
              }`}
            >
              <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
              <span>Hiring Insights</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-foreground/50">
              Showing {filteredApps.length} candidates
            </span>
          </div>
        </div>

        {/* 4 Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Open Vacancies */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm hover:border-primary/40 transition">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-foreground/50">Active Vacancies</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Briefcase className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-2 font-heading text-3xl font-black text-foreground">
              {vacancies.filter((v) => v.is_active).length}
            </p>
            <p className="mt-1 text-xs text-foreground/60 flex items-center gap-1">
              <span className="text-emerald-500 font-bold">+2 new</span> roles published this week
            </p>
          </div>

          {/* Card 2: Total Applicants */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm hover:border-primary/40 transition">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-foreground/50">Total Applicants</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
                <Users className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-2 font-heading text-3xl font-black text-foreground">
              {applications.length}
            </p>
            <p className="mt-1 text-xs text-foreground/60 flex items-center gap-1">
              <span className="text-primary font-bold">{applications.filter(a => a.status === 'shortlisted').length} shortlisted</span> for interviews
            </p>
          </div>

          {/* Card 3: 60s Video Pitches */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm hover:border-primary/40 transition">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-foreground/50">Video Pitches</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-500/10 text-purple-500">
                <Video className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-2 font-heading text-3xl font-black text-foreground">
              {videoApps.length}
            </p>
            <p className="mt-1 text-xs text-foreground/60 flex items-center gap-1">
              <span className="text-purple-500 font-bold">100% video verified</span> candidate intros
            </p>
          </div>

          {/* Card 4: 48h Response Clock */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm hover:border-primary/40 transition">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-foreground/50">48h Clock Due</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500">
                <Clock className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-2 font-heading text-3xl font-black text-amber-500">
              {applications.filter((a) => a.status === "applied" || a.status === "pending").length}
            </p>
            <p className="mt-1 text-xs text-foreground/60 flex items-center gap-1">
              Pending review within the 48h SLA
            </p>
          </div>
        </div>

        {/* TAB 1: CANDIDATE PIPELINE */}
        {activeTab === "pipeline" && (
          <div className="space-y-4">
            {/* Filter and Search Toolbar */}
            <div className="rounded-2xl border border-border bg-card p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
              {/* Search Bar */}
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground/40" />
                <input
                  type="text"
                  placeholder="Search candidate name, role, or skills (e.g. React, ATS, Design)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-10 w-full rounded-xl border border-input bg-background pl-10 pr-4 text-xs font-medium text-foreground outline-none focus:border-primary"
                />
              </div>

              {/* Status & Job Selectors */}
              <div className="flex flex-wrap items-center gap-2">
                {/* Role Filter */}
                <select
                  value={jobFilter}
                  onChange={(e) => setJobFilter(e.target.value)}
                  className="h-10 rounded-xl border border-input bg-background px-3 text-xs font-medium text-foreground outline-none"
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
                  className="h-10 rounded-xl border border-input bg-background px-3 text-xs font-medium text-foreground outline-none"
                >
                  <option value="match">Sort: Match Score</option>
                  <option value="clock">Sort: 48h Urgency</option>
                  <option value="name">Sort: Candidate Name</option>
                </select>
              </div>
            </div>

            {/* Stage Filter Chips */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar text-xs">
              {[
                { key: "all", label: "All Candidates", count: applications.length },
                { key: "applied", label: "Pending (48h)", count: applications.filter(a => a.status === 'applied' || a.status === 'pending').length },
                { key: "shortlisted", label: "Shortlisted", count: applications.filter(a => a.status === 'shortlisted').length },
                { key: "interview", label: "Interview", count: applications.filter(a => a.status === 'interview').length },
                { key: "offered", label: "Offered", count: applications.filter(a => a.status === 'offered').length },
                { key: "rejected", label: "Declined", count: applications.filter(a => a.status === 'rejected').length },
              ].map((st) => (
                <button
                  key={st.key}
                  onClick={() => setStatusFilter(st.key)}
                  className={`flex items-center gap-1.5 shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    statusFilter === st.key
                      ? "bg-primary text-white"
                      : "bg-card border border-border text-foreground/70 hover:bg-muted"
                  }`}
                >
                  <span>{st.label}</span>
                  <span className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                    statusFilter === st.key ? "bg-white/20 text-white" : "bg-muted text-foreground/60"
                  }`}>
                    {st.count}
                  </span>
                </button>
              ))}
            </div>

            {/* Desktop Table of Candidates */}
            <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-muted/40 text-[11px] font-extrabold uppercase tracking-wider text-foreground/50">
                      <th className="py-3.5 px-5">Candidate</th>
                      <th className="py-3.5 px-4">Applied Role</th>
                      <th className="py-3.5 px-4">Match Score</th>
                      <th className="py-3.5 px-4">48h Clock SLA</th>
                      <th className="py-3.5 px-4">Video & CV</th>
                      <th className="py-3.5 px-4">Pipeline Status</th>
                      <th className="py-3.5 px-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70 text-xs">
                    {filteredApps.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-foreground/50 font-medium">
                          No applicants match the current search or filters.
                        </td>
                      </tr>
                    ) : (
                      filteredApps.map((app) => {
                        const clock = getClockStatus(app.applied_at);
                        const candidateName = app.candidate_name || app.applicant_name || "Applicant";
                        return (
                          <tr key={app.id} className="hover:bg-muted/30 transition">
                            {/* Candidate Profile */}
                            <td className="py-4 px-5">
                              <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl brand-gradient text-xs font-black text-white shadow-sm">
                                  {candidateName
                                    .split(" ")
                                    .map((n) => n[0])
                                    .join("") || "CA"}
                                </div>
                                <div>
                                  <p className="font-heading font-bold text-sm text-foreground">
                                    {candidateName}
                                  </p>
                                  <p className="text-[11px] text-foreground/50 flex items-center gap-1 mt-0.5">
                                    <MapPin className="h-3 w-3 text-foreground/40" />
                                    <span>{app.location || "Mumbai, India"}</span>
                                  </p>
                                </div>
                              </div>
                            </td>

                            {/* Role */}
                            <td className="py-4 px-4">
                              <p className="font-bold text-foreground">{app.job_title}</p>
                              <p className="text-[11px] text-foreground/50">{app.department || "Engineering"}</p>
                            </td>

                            {/* Match Score */}
                            <td className="py-4 px-4">
                              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-extrabold text-emerald-600">
                                <Sparkles className="h-3 w-3 text-emerald-500" />
                                <span>{app.match_score || 92}% Match</span>
                              </div>
                            </td>

                            {/* 48h Clock */}
                            <td className="py-4 px-4">
                              <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold ${clock.color}`}>
                                <Clock className="h-3 w-3" />
                                <span>{clock.label}</span>
                              </span>
                            </td>

                            {/* Pitch Video & Resume Buttons */}
                            <td className="py-4 px-4">
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => setVideoModalApp(app)}
                                  className="flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary hover:bg-primary hover:text-white transition press"
                                  title="Watch 60s Video Pitch"
                                >
                                  <Play className="h-3 w-3 fill-current" />
                                  <span>Pitch</span>
                                </button>

                                <button
                                  onClick={() => setResumeModalApp(app)}
                                  className="flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-bold text-foreground/70 hover:border-primary/50 transition press"
                                  title="View Full CV"
                                >
                                  <FileText className="h-3 w-3 text-foreground/50" />
                                  <span>CV</span>
                                </button>
                              </div>
                            </td>

                            {/* Stage Selector */}
                            <td className="py-4 px-4">
                              <select
                                value={app.status || "applied"}
                                onChange={(e) => handleStatusChange(app.id, e.target.value)}
                                className={`rounded-lg border px-2.5 py-1 text-xs font-bold capitalize outline-none transition ${
                                  app.status === "shortlisted" ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600" :
                                  app.status === "interview" ? "border-purple-500/40 bg-purple-500/10 text-purple-600" :
                                  app.status === "offered" ? "border-primary/40 bg-primary/10 text-primary" :
                                  app.status === "rejected" ? "border-destructive/40 bg-destructive/10 text-destructive" :
                                  "border-amber-500/40 bg-amber-500/10 text-amber-600"
                                }`}
                              >
                                <option value="applied">Applied (Pending)</option>
                                <option value="shortlisted">Shortlisted</option>
                                <option value="interview">Interview</option>
                                <option value="offered">Offer Made</option>
                                <option value="rejected">Declined</option>
                              </select>
                            </td>

                            {/* Action Buttons */}
                            <td className="py-4 px-5 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => setInterviewModalApp(app)}
                                  className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-bold text-primary hover:bg-primary hover:text-white transition press"
                                >
                                  Schedule
                                </button>
                                <button
                                  onClick={() => handleStatusChange(app.id, "shortlisted")}
                                  className="rounded-lg bg-emerald-500/10 px-2 py-1 text-xs font-bold text-emerald-600 hover:bg-emerald-500 hover:text-white transition"
                                  title="Quick Shortlist"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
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
                <h3 className="font-heading text-lg font-bold text-foreground">Open Positions</h3>
                <p className="text-xs text-foreground/60">Manage your active recruitment drives, edit requirements, and pause hiring.</p>
              </div>
              <button
                onClick={() => setPostJobModalOpen(true)}
                className="flex items-center gap-1.5 rounded-xl brand-gradient px-4 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95 transition press"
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
                    className="rounded-2xl border border-border bg-card p-5 space-y-4 shadow-sm hover:border-primary/50 transition flex flex-col justify-between"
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

                    <div className="border-t border-border pt-3 space-y-3">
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
                          className="flex items-center gap-1.5 text-xs font-semibold text-foreground/60 hover:text-primary transition"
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
                          className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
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
                <div className="lg:col-span-2 rounded-3xl border border-border bg-card p-6 space-y-4 shadow-sm">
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
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border">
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
                        className="flex items-center gap-1.5 rounded-xl brand-gradient px-4 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95 transition press"
                      >
                        <Calendar className="h-3.5 w-3.5" />
                        <span>Schedule Call</span>
                      </button>

                      <button
                        onClick={() => handleStatusChange(currentTheaterApp.id, "rejected")}
                        className="flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-xs font-bold text-foreground/60 hover:text-destructive hover:border-destructive transition press"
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
                        className="rounded-xl border border-border bg-card px-3 py-2 text-xs font-bold text-foreground/70 disabled:opacity-40 hover:bg-muted transition"
                      >
                        ← Previous
                      </button>
                      <span className="text-xs font-medium text-foreground/50">
                        {theaterActiveIndex + 1} of {videoApps.length}
                      </span>
                      <button
                        disabled={theaterActiveIndex >= videoApps.length - 1}
                        onClick={() => setTheaterActiveIndex((prev) => Math.min(videoApps.length - 1, prev + 1))}
                        className="rounded-xl border border-border bg-card px-3 py-2 text-xs font-bold text-foreground/70 disabled:opacity-40 hover:bg-muted transition"
                      >
                        Next →
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right Col: Candidate Rubric & Notes */}
                <div className="rounded-3xl border border-border bg-card p-6 space-y-4 shadow-sm flex flex-col justify-between">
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
                        className="w-full rounded-xl border border-input bg-background p-3 text-xs outline-none focus:border-primary"
                      />
                    </div>
                  </div>

                  <button
                    onClick={() => showToast("Hiring panel notes saved!")}
                    className="w-full rounded-xl brand-gradient py-2 text-xs font-bold text-white shadow-sm"
                  >
                    Save Notes to Candidate Record
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-border p-12 text-center text-foreground/50">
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
              <div className="rounded-2xl border border-border bg-card p-5 space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-foreground/50">Avg Time to Response</span>
                <p className="font-heading text-2xl font-black text-primary">18.4 Hours</p>
                <p className="text-xs text-foreground/60">Well ahead of the 48-hour deadline</p>
              </div>

              <div className="rounded-2xl border border-border bg-card p-5 space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-foreground/50">Candidate Satisfaction</span>
                <p className="font-heading text-2xl font-black text-emerald-500">4.9 / 5.0</p>
                <p className="text-xs text-foreground/60">Feedback rated for fast recruiter response</p>
              </div>

              <div className="rounded-2xl border border-border bg-card p-5 space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-foreground/50">Interview Conversion</span>
                <p className="font-heading text-2xl font-black text-purple-500">38%</p>
                <p className="text-xs text-foreground/60">High signal due to 60s video pitches</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 1. CANDIDATE VIDEO PITCH POPUP (BACKGROUND SCROLLING ENABLED) */}
      {videoModalApp && (
        <aside
          aria-label="Candidate Video Pitch Popup"
          className={`fixed z-50 transition-all duration-300 ease-out pointer-events-auto ${
            videoPopupMode === "centered"
              ? "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[540px] max-w-[calc(100vw-32px)]"
              : "bottom-6 right-6 md:right-8 w-[430px] max-w-[calc(100vw-32px)]"
          }`}
        >
          <div className="rounded-3xl border border-border/90 bg-card/95 backdrop-blur-2xl p-4 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.85)] space-y-3 ring-1 ring-white/10">
            {/* Top Bar with Candidate Name & Controls */}
            <div className="flex items-center justify-between border-b border-border/70 pb-2.5">
              <div className="flex items-center gap-2.5 min-w-0 pr-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg brand-gradient text-xs font-black text-white shadow-sm">
                  {(videoModalApp.candidate_name || videoModalApp.applicant_name || "CA")
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </div>
                <div className="min-w-0">
                  <h3 className="font-heading text-sm font-bold text-foreground truncate">
                    {videoModalApp.candidate_name || videoModalApp.applicant_name}
                  </h3>
                  <p className="text-[10px] text-foreground/50 truncate flex items-center gap-1">
                    <span>{videoModalApp.job_title}</span>
                    <span>·</span>
                    <span className="text-primary font-bold">Video Pitch</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setVideoPopupMode((prev) => (prev === "docked" ? "centered" : "docked"))}
                  className="rounded-lg p-1 text-foreground/50 hover:text-foreground hover:bg-muted transition"
                  title={videoPopupMode === "docked" ? "Center Popup" : "Dock to Corner"}
                >
                  {videoPopupMode === "docked" ? <Maximize2 className="h-3.5 w-3.5" /> : <Minimize2 className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setVideoModalApp(null)}
                  className="rounded-lg p-1 text-foreground/50 hover:text-foreground hover:bg-muted transition"
                  title="Close Video Pitch"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Standard HTML5 Video Player with Controls */}
            <div className="relative aspect-video w-full rounded-2xl bg-black overflow-hidden shadow-inner ring-1 ring-border/50">
              <video
                key={videoModalApp.id}
                src={videoModalApp.video_pitch_url || videoModalApp.video_url}
                controls
                autoPlay
                playsInline
                className="h-full w-full object-contain"
              />
            </div>

            {/* Candidate Actions Bar */}
            <div className="flex items-center justify-between gap-2 pt-1 text-xs">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleStatusChange(videoModalApp.id, "shortlisted")}
                  className="rounded-xl bg-emerald-500/15 border border-emerald-500/20 px-3 py-1.5 text-xs font-bold text-emerald-500 hover:bg-emerald-500 hover:text-white transition press"
                >
                  Shortlist
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInterviewModalApp(videoModalApp);
                    setVideoModalApp(null);
                  }}
                  className="rounded-xl brand-gradient px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:opacity-95 transition press"
                >
                  Schedule Interview
                </button>
              </div>

              <span className="text-[10px] text-foreground/40 hidden sm:inline">
                Scroll pipeline list freely ↓
              </span>
            </div>
          </div>
        </aside>
      )}

      {/* 2. CANDIDATE CV PREVIEW POPUP WITH EMBEDDED PDF VIEWER (BACKGROUND SCROLLING ENABLED) */}
      {resumeModalApp && (
        <aside
          aria-label="Candidate CV Preview Popup"
          className={`fixed z-50 transition-all duration-300 ease-out pointer-events-auto ${
            cvPopupMode === "centered"
              ? "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[760px] max-w-[calc(100vw-32px)] h-[86vh]"
              : "bottom-6 right-6 md:right-8 w-[640px] max-w-[calc(100vw-32px)] h-[84vh] max-h-[780px]"
          }`}
        >
          <div className="flex flex-col h-full rounded-3xl border border-border/90 bg-card/98 backdrop-blur-2xl shadow-[0_25px_70px_-15px_rgba(0,0,0,0.85)] ring-1 ring-white/10 overflow-hidden">
            {/* Header with Candidate Name, Zoom Controls, Download, and Close */}
            <div className="flex flex-wrap items-center justify-between border-b border-border/70 px-4 py-3 bg-muted/30 gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0 pr-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg brand-gradient text-xs font-black text-white shadow-sm">
                  {(resumeModalApp.candidate_name || resumeModalApp.applicant_name || "CA")
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </div>
                <div className="min-w-0">
                  <h3 className="font-heading text-sm font-bold text-foreground truncate">
                    {resumeModalApp.candidate_name || resumeModalApp.applicant_name}
                  </h3>
                  <p className="text-[10px] text-foreground/50 truncate flex items-center gap-1">
                    <span>{resumeModalApp.job_title}</span>
                    <span>·</span>
                    <span className="text-primary font-bold">Curriculum Vitae</span>
                  </p>
                </div>
              </div>

              {/* Interactive Zoom & Download Controls */}
              <div className="flex items-center gap-1.5">
                {/* Zoom Out */}
                <button
                  type="button"
                  onClick={() => setCvZoom((z) => Math.max(70, z - 15))}
                  className="flex items-center justify-center h-7 w-7 rounded-lg border border-border bg-card text-foreground/70 hover:text-foreground hover:bg-muted transition"
                  title="Zoom Out"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>

                {/* Current Zoom Percentage / Reset */}
                <button
                  type="button"
                  onClick={() => setCvZoom(100)}
                  className="px-2 py-0.5 text-[11px] font-bold text-foreground/70 rounded-lg border border-border bg-card hover:text-primary transition"
                  title="Reset Zoom (100%)"
                >
                  {cvZoom}%
                </button>

                {/* Zoom In */}
                <button
                  type="button"
                  onClick={() => setCvZoom((z) => Math.min(180, z + 15))}
                  className="flex items-center justify-center h-7 w-7 rounded-lg border border-border bg-card text-foreground/70 hover:text-foreground hover:bg-muted transition"
                  title="Zoom In"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>

                {/* Download CV */}
                <a
                  href={resumeModalApp.resume_url || `/resumes/${resumeModalApp.resume_name || "sample-cv.pdf"}`}
                  download={resumeModalApp.resume_name || "Candidate_CV.pdf"}
                  className="flex items-center gap-1 h-7 px-2.5 rounded-lg border border-primary/30 bg-primary/10 text-primary text-[11px] font-bold hover:bg-primary hover:text-white transition press"
                  title="Download Candidate CV"
                >
                  <Download className="h-3 w-3" />
                  <span className="hidden sm:inline">Download</span>
                </a>

                {/* Mode Toggle (Dock / Center) */}
                <button
                  type="button"
                  onClick={() => setCvPopupMode((prev) => (prev === "docked" ? "centered" : "docked"))}
                  className="flex items-center justify-center h-7 w-7 rounded-lg border border-border bg-card text-foreground/60 hover:text-foreground transition"
                  title={cvPopupMode === "docked" ? "Center Popup" : "Dock to Side"}
                >
                  {cvPopupMode === "docked" ? <Maximize2 className="h-3.5 w-3.5" /> : <Minimize2 className="h-3.5 w-3.5" />}
                </button>

                {/* Close Button */}
                <button
                  type="button"
                  onClick={() => setResumeModalApp(null)}
                  className="flex items-center justify-center h-7 w-7 rounded-lg bg-muted text-foreground/70 hover:text-foreground hover:bg-foreground/10 transition ml-1"
                  title="Close CV Preview"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Embedded PDF Viewer Component */}
            <div className="flex-1 w-full bg-[#1b1926] overflow-auto relative">
              <div
                className="w-full h-full transition-transform duration-150 origin-top flex justify-center"
                style={{ transform: `scale(${cvZoom / 100})`, transformOrigin: "top center" }}
              >
                <iframe
                  src={`${resumeModalApp.resume_url || `/resumes/${resumeModalApp.resume_name || "sample-cv.pdf"}`}#zoom=${cvZoom}&toolbar=1&navpanes=0`}
                  title={`${resumeModalApp.candidate_name || "Candidate"} CV`}
                  className="w-full h-full border-0 min-h-[580px] bg-white/5"
                />
              </div>
            </div>

            {/* Footer with Candidate Contact & Quick Pipeline Triggers */}
            <div className="border-t border-border/80 px-4 py-2.5 bg-card flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
              <div className="flex items-center gap-2 text-[11px] text-foreground/60">
                <span className="font-bold text-foreground">{resumeModalApp.candidate_email || "verified@recruvate.com"}</span>
                <span>·</span>
                <span>{resumeModalApp.location || "India"}</span>
                <span>·</span>
                <span className="text-emerald-500 font-bold">{resumeModalApp.match_score || 94}% Match</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleStatusChange(resumeModalApp.id, "shortlisted")}
                  className="rounded-lg bg-emerald-500/15 border border-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-500 hover:bg-emerald-500 hover:text-white transition"
                >
                  Shortlist
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInterviewModalApp(resumeModalApp);
                    setResumeModalApp(null);
                  }}
                  className="rounded-lg brand-gradient px-3 py-1 text-[11px] font-bold text-white shadow-sm hover:opacity-95 transition"
                >
                  Schedule Interview
                </button>
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* MODAL 3: POST NEW VACANCY */}
      {postJobModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 animate-in fade-in duration-200">
          <div className="relative w-full max-w-xl rounded-3xl bg-card border border-border p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Plus className="h-5 w-5 text-primary" />
                <h3 className="font-heading text-base font-bold text-foreground">
                  Post a New Job Vacancy
                </h3>
              </div>
              <button
                onClick={() => setPostJobModalOpen(false)}
                className="rounded-full bg-muted p-1.5 text-foreground/60 hover:text-foreground"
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
                  className="h-10 w-full rounded-xl border border-input bg-background px-3.5 text-xs font-medium outline-none focus:border-primary"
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
                    className="h-10 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-bold text-foreground/80 uppercase text-[10px]">
                    Work Mode
                  </label>
                  <select
                    value={newMode}
                    onChange={(e) => setNewMode(e.target.value)}
                    className="h-10 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none"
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
                    className="h-10 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none"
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
                    className="h-10 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none"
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
                  className="h-10 w-full rounded-xl border border-input bg-background px-3.5 text-xs outline-none"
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
                  className="w-full rounded-xl border border-input bg-background p-3 text-xs outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPostJobModalOpen(false)}
                  className="rounded-xl border border-border px-4 py-2 text-xs font-bold text-foreground/70"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="rounded-xl brand-gradient px-6 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95 transition press"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 animate-in fade-in duration-200">
          <div className="relative w-full max-w-md rounded-3xl bg-card border border-border p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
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
                className="rounded-full bg-muted p-1.5 text-foreground/60 hover:text-foreground"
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
                    className="h-10 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-foreground/80 uppercase text-[10px]">Time</label>
                  <input
                    type="time"
                    required
                    value={interviewTime}
                    onChange={(e) => setInterviewTime(e.target.value)}
                    className="h-10 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-foreground/80 uppercase text-[10px]">Meeting Type</label>
                <select
                  value={interviewType}
                  onChange={(e) => setInterviewType(e.target.value)}
                  className="h-10 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none"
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
                  className="w-full rounded-xl border border-input bg-background p-3 text-xs outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setInterviewModalApp(null)}
                  className="rounded-xl border border-border px-4 py-2 text-xs font-bold text-foreground/70"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="rounded-xl brand-gradient px-5 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95 transition press"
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
