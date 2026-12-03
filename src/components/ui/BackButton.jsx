import React from "react";
import { ArrowLeft } from "lucide-react";

/**
 * Shared Back button used consistently across login, OTP, and onboarding steps.
 */
export default function BackButton({ onClick, label = "Back", className = "" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`-ml-1 inline-flex items-center gap-1.5 text-sm font-medium text-foreground/50 hover:text-foreground transition-colors cursor-pointer press ${className}`}
    >
      <ArrowLeft className="h-4 w-4" /> {label}
    </button>
  );
}
