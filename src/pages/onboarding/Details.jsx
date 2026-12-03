import React from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import DetailsStep from "@/components/onboarding/DetailsStep";
import { base44 } from "@/api/base44Client";

export default function Details() {
  const { profile, save } = useOutletContext();
  const navigate = useNavigate();

  const handleNext = async (patch) => {
    await save(patch);
    navigate("/onboarding/socials");
  };

  const handleBack = () => {
    base44.auth.logout("/login");
  };

  return <DetailsStep profile={profile} onNext={handleNext} onBack={handleBack} />;
}

