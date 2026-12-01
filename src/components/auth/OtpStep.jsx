import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { ArrowLeft, CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import AuthFrame from "@/components/auth/AuthFrame";
import { safeReturnTo } from "@/lib/authReturnTo";
import { getCandidateBasePath } from "@/lib/candidateSlug";

export default function OtpStep({ email, phone = "", isSignup = false, onBack }) {
  const [stage, setStage] = useState("email"); // 'email' | 'phone'
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [seconds, setSeconds] = useState(30);
  const [resending, setResending] = useState(false);
  const [verifiedUser, setVerifiedUser] = useState(null);
  const [phoneMode, setPhoneMode] = useState("phone_change");

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  const finishAuth = (userObj) => {
    const returnTarget = safeReturnTo();
    window.location.href = returnTarget === "/" ? getCandidateBasePath(userObj) : returnTarget;
  };

  const verify = async (value) => {
    if (verifying) return;
    setError("");
    setInfo("");
    setVerifying(true);
    try {
      if (stage === "email") {
        const result = await base44.auth.verifyOtp({ email, otpCode: value });
        if (result?.access_token) {
          base44.auth.setToken(result.access_token);
        }
        setVerifiedUser(result?.user || null);

        // If signup also collected a phone number, attempt Phone SMS OTP next
        if (phone) {
          try {
            const phoneRes = await base44.auth.sendPhoneOtp(phone);
            setPhoneMode(phoneRes?.mode || "phone_change");
            setStage("phone");
            setCode("");
            setSeconds(30);
            setVerifying(false);
            return;
          } catch (phoneErr) {
            // SMS provider (Twilio/MSG91) not configured on Supabase yet — don't block verified user
            console.warn("Phone OTP skipped (SMS provider not enabled):", phoneErr?.message);
          }
        }
        finishAuth(result?.user);
      } else {
        const result = await base44.auth.verifyPhoneOtp({
          phone,
          otpCode: value,
          mode: phoneMode,
        });
        if (result?.access_token) {
          base44.auth.setToken(result.access_token);
        }
        finishAuth(result?.user || verifiedUser);
      }
    } catch (err) {
      setError(err.message || "That code didn't work. Please try again.");
      setCode("");
      setVerifying(false);
    }
  };

  const handleChange = (value) => {
    setCode(value);
    setError("");
    if (value.length === 6) verify(value);
  };

  const handleResend = async () => {
    if (seconds > 0 || resending) return;
    setResending(true);
    setError("");
    setInfo("");
    try {
      if (stage === "email") {
        await base44.auth.resendOtp(email, isSignup);
        setInfo("A new verification code was sent to your email.");
      } else {
        const res = await base44.auth.sendPhoneOtp(phone);
        setPhoneMode(res?.mode || "phone_change");
        setInfo("A new SMS code was sent to your phone.");
      }
      setSeconds(30);
    } catch (err) {
      setError(err.message || "We couldn't send a new code. Please try again.");
    } finally {
      setResending(false);
    }
  };

  const targetLabel = stage === "email" ? email : phone;

  return (
    <AuthFrame>
      <button
        type="button"
        onClick={onBack}
        className="mb-4 -ml-1 inline-flex items-center gap-1.5 text-sm font-medium text-foreground/50 press"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      <div className="mb-1 flex h-11 w-11 items-center justify-center rounded-2xl brand-gradient">
        <ShieldCheck className="h-5 w-5 text-white" />
      </div>
      <h2 className="mt-3 font-heading text-[22px] font-extrabold tracking-tight text-foreground">
        {stage === "email" ? "Verify your email" : "Verify your phone"}
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-foreground/55">
        We sent a 6-digit code to <span className="font-semibold text-foreground">{targetLabel}</span>. Enter it
        below to continue.
      </p>

      {stage === "phone" && (
        <div className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>Email verified ({email})</span>
        </div>
      )}

      {info && (
        <div className="mt-4 rounded-xl bg-emerald-500/10 px-3 py-2.5 text-xs font-medium text-emerald-400">
          {info}
        </div>
      )}

      {error && (
        <div className="mt-4 rounded-xl bg-destructive/10 px-3 py-2.5 text-sm font-medium text-destructive">
          {error}
        </div>
      )}

      <div className="mt-6 flex justify-center">
        <InputOTP
          maxLength={6}
          value={code}
          onChange={handleChange}
          autoFocus
          autoComplete="one-time-code"
          inputMode="numeric"
        >
          <InputOTPGroup className="gap-2">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <InputOTPSlot
                key={i}
                index={i}
                className="h-14 w-11 rounded-xl border-2 border-border bg-muted font-heading text-xl font-bold text-foreground data-[active=true]:border-primary data-[active=true]:bg-card"
              />
            ))}
          </InputOTPGroup>
        </InputOTP>
      </div>

      <div className="mt-6 flex flex-col items-center gap-2 text-sm text-foreground/55">
        {verifying ? (
          <span className="inline-flex items-center gap-2 font-medium text-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Verifying…
          </span>
        ) : seconds > 0 ? (
          <span>
            Resend code in <span className="font-semibold text-foreground">{seconds}s</span>
          </span>
        ) : (
          <button
            type="button"
            onClick={handleResend}
            disabled={resending}
            className="font-semibold text-primary press disabled:opacity-50"
          >
            {resending ? "Sending…" : "Resend code"}
          </button>
        )}

        {stage === "phone" && (
          <button
            type="button"
            onClick={() => finishAuth(verifiedUser)}
            className="text-xs font-medium text-foreground/45 hover:text-foreground underline"
          >
            Skip phone verification for now
          </button>
        )}
      </div>
    </AuthFrame>
  );
}
