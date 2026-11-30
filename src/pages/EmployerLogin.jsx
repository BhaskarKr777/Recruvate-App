import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { 
  Building2, 
  Mail, 
  Lock, 
  ArrowRight, 
  Loader2, 
  Sparkles,
  Eye,
  EyeOff,
  ShieldCheck,
  CheckCircle2,
  KeyRound,
  RotateCcw
} from "lucide-react";
import BrandMark from "@/components/brand/BrandMark";
import { base44 } from "@/api/base44Client";

export default function EmployerLogin() {
  const navigate = useNavigate();

  // Multi-step authentication: 0 = credentials + captcha, 1 = 2FA OTP verification
  const [step, setStep] = useState(0);
  const [loginId, setLoginId] = useState("demo-hr");
  const [password, setPassword] = useState("recruvate2026");
  const [showPassword, setShowPassword] = useState(false);
  
  // Math captcha state
  const [captcha, setCaptcha] = useState({ a: 4, b: 7 });
  const [captchaInput, setCaptchaInput] = useState("");

  // OTP state
  const [otp, setOtp] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const refreshCaptcha = () => {
    const a = Math.floor(Math.random() * 9) + 1;
    const b = Math.floor(Math.random() * 9) + 1;
    setCaptcha({ a, b });
    setCaptchaInput("");
  };

  useEffect(() => {
    refreshCaptcha();
  }, []);

  const handleCredentialsSubmit = (e) => {
    e.preventDefault();
    setError("");

    if (!loginId.trim() || !password) {
      setError("Please enter your Login ID and Password.");
      return;
    }

    if (parseInt(captchaInput, 10) !== captcha.a + captcha.b) {
      setError("Incorrect captcha calculation. Please try the new one.");
      refreshCaptcha();
      return;
    }

    // Advance to 2FA OTP verification step
    setStep(1);
  };

  const handleOtpVerify = async (e) => {
    e.preventDefault();
    setError("");

    if (!otp.trim() || otp.trim().length !== 6) {
      setError("Please enter the complete 6-digit verification code.");
      return;
    }

    setLoading(true);
    try {
      await base44.auth.loginAsDemoEmployer();
      // Record audit log
      const prevLogs = JSON.parse(localStorage.getItem("hr_activity_logs") || "[]");
      const newLog = {
        action: "HR 2FA verified & logged in: " + (loginId === "demo-hr" ? "Priya Sharma" : loginId),
        time: new Date().toLocaleString(),
        user: loginId === "demo-hr" ? "Priya Sharma" : loginId
      };
      localStorage.setItem("hr_activity_logs", JSON.stringify([newLog, ...prevLogs]));

      // Navigate to HR Portal Dashboard
      navigate("/employer/dashboard");
    } catch (err) {
      setError("Verification failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between p-4 sm:p-8 font-sans selection:bg-primary/20">
      {/* Top Header with Clean Modern Hairline Divider */}
      <header className="mx-auto flex w-full max-w-4xl items-center justify-between pb-4 border-b border-white/[0.08]">
        <Link to="/landing" className="flex items-center gap-2 press">
          <BrandMark size="sm" />
        </Link>
      </header>

      {/* Main Container */}
      <main className="mx-auto w-full max-w-md my-4">
        {/* Intro */}
        <div className="mb-5 text-center sm:text-left space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-primary">
            <Building2 className="h-3 w-3" />
            <span>Employer & HR Portal</span>
          </div>
          <h1 className="font-heading text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
            Hire with <span className="text-primary">a human voice.</span>
          </h1>
          <p className="text-xs text-muted-foreground leading-relaxed font-normal">
            Find, review, and connect with verified candidates through their 60-second video introductions.
          </p>
        </div>

        {/* Auth Panel Card */}
        <div className="rounded-2xl bg-card/85 p-6 shadow-[0_4px_28px_-4px_rgba(0,0,0,0.35)] space-y-5">
          {/* STEP 0: Credentials + Math Captcha */}
          {step === 0 && (
            <form onSubmit={handleCredentialsSubmit} className="space-y-4">
              <div>
                <h3 className="font-heading text-sm font-semibold text-foreground">HR & Recruiter Login</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Sign in to manage vacancies and review video introductions.
                </p>
              </div>

              {error && (
                <div className="rounded-md bg-rose-500/10 border border-rose-500/20 p-2.5 text-xs font-medium text-rose-400">
                  {error}
                </div>
              )}

              {/* Login ID Input */}
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Login ID
                </label>
                <div className="relative flex items-center">
                  <input
                    type="text"
                    required
                    value={loginId}
                    onChange={(e) => setLoginId(e.target.value)}
                    placeholder="e.g. demo-hr or your work ID"
                    className="h-9 w-full rounded-md border border-border/40 bg-muted/30 px-3 text-xs font-normal text-foreground outline-none transition focus:border-primary/50 focus:bg-background"
                  />
                </div>
              </div>

              {/* Password Input with Show/Hide Eye Toggle */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Password
                  </label>
                  <span className="text-[10px] text-muted-foreground/70">Default: recrutvate2026</span>
                </div>
                <div className="relative flex items-center">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="h-9 w-full rounded-md border border-border/40 bg-muted/30 pl-3 pr-10 text-xs font-normal text-foreground outline-none transition focus:border-primary/50 focus:bg-background"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 p-1 text-muted-foreground hover:text-foreground transition cursor-pointer"
                    title={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>

              {/* Math Captcha */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Security Verification: What is {captcha.a} + {captcha.b}?
                  </label>
                  <button
                    type="button"
                    onClick={refreshCaptcha}
                    className="flex items-center gap-1 text-[10px] text-primary hover:underline cursor-pointer"
                    title="Generate new question"
                  >
                    <RotateCcw className="h-2.5 w-2.5" />
                    <span>Refresh</span>
                  </button>
                </div>
                <input
                  type="number"
                  required
                  value={captchaInput}
                  onChange={(e) => setCaptchaInput(e.target.value)}
                  placeholder="Your answer"
                  className="h-9 w-full rounded-md border border-border/40 bg-muted/30 px-3 text-xs font-normal text-foreground outline-none transition focus:border-primary/50 focus:bg-background"
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                className="w-full h-9 rounded-md bg-primary hover:bg-primary/90 text-xs font-medium text-primary-foreground shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Continue to 2-Step Verification</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </form>
          )}

          {/* STEP 1: 2FA OTP Verification */}
          {step === 1 && (
            <form onSubmit={handleOtpVerify} className="space-y-4">
              <div>
                <h3 className="font-heading text-sm font-semibold text-foreground flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  <span>Enter Verification Code</span>
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Enter the 6-digit authentication code sent to your registered authenticator.
                </p>
              </div>

              <div className="rounded-md bg-muted/30 border border-border/30 p-2.5 text-xs text-muted-foreground flex items-center justify-between">
                <span>Demo Code: <b className="text-foreground">123456</b></span>
                <button
                  type="button"
                  onClick={() => setOtp("123456")}
                  className="text-primary text-[11px] font-medium hover:underline cursor-pointer"
                >
                  Auto-fill
                </button>
              </div>

              {error && (
                <div className="rounded-md bg-rose-500/10 border border-rose-500/20 p-2.5 text-xs font-medium text-rose-400">
                  {error}
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  6-Digit OTP Code
                </label>
                <input
                  type="text"
                  maxLength={6}
                  required
                  autoFocus
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  placeholder="123456"
                  className="h-10 w-full text-center tracking-widest text-base font-semibold rounded-md border border-border/40 bg-muted/30 text-foreground outline-none transition focus:border-primary/50 focus:bg-background"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setStep(0);
                    setError("");
                  }}
                  className="h-9 px-3.5 rounded-md border border-border/40 bg-muted/20 text-xs font-medium text-foreground hover:bg-muted/40 transition-colors cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 h-9 rounded-md bg-primary hover:bg-primary/90 text-xs font-medium text-primary-foreground shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {loading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <>
                      <span>Verify & Enter Dashboard</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* Security & Trust Highlights */}
          <div className="pt-3 border-t border-border/20 space-y-2">
            <div className="flex items-start gap-2 text-xs text-muted-foreground">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
              <span><b>Privacy by default:</b> Candidate contact information remains securely masked until verified recruiter unlock.</span>
            </div>
            <div className="flex items-start gap-2 text-xs text-muted-foreground">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
              <span><b>Full Audit Trail:</b> Every candidate view, unlock, and status update is logged with immutable timestamps.</span>
            </div>
          </div>
        </div>
      </main>

      {/* Footer Legal Links with Clean Modern Hairline Divider */}
      <footer className="mx-auto flex w-full max-w-4xl items-center justify-center gap-3 text-xs text-muted-foreground pt-4 border-t border-white/[0.08]">
        <span>© 2026 Recruvate</span>
        <span>·</span>
        <a href="/legal/privacy.html" className="hover:text-foreground transition">Privacy Policy</a>
        <span>·</span>
        <a href="/legal/terms.html" className="hover:text-foreground transition">Terms & Conditions</a>
        <span>·</span>
        <a href="/legal/security.html" className="hover:text-foreground transition">Security Architecture</a>
      </footer>
    </div>
  );
}
