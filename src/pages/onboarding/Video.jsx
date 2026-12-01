import React from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import VideoStep from "@/components/onboarding/VideoStep";
import { useAuth } from "@/lib/AuthContext";
import { getCandidateBasePath } from "@/lib/candidateSlug";

export default function Video() {
  const { profile, save } = useOutletContext();
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleNext = async (patch) => {
    const updated = await save({ ...patch, onboarding_complete: true });
    navigate(getCandidateBasePath(user, updated || profile), { replace: true });
  };

  const handleBack = () => {
    navigate("/onboarding/socials");
  };

  return <VideoStep profile={profile} onNext={handleNext} onBack={handleBack} />;
}

