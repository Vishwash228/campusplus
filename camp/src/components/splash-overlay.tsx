"use client";

import { useEffect, useState } from "react";
import { CampusPulseLogo } from "./brand";

export function SplashOverlay() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const seen = sessionStorage.getItem("cp_splash_seen");
      if (seen) return;
      sessionStorage.setItem("cp_splash_seen", "1");
      const showTimer = setTimeout(() => setVisible(true), 0);
      const hideTimer = setTimeout(() => setVisible(false), 920);
      return () => {
        clearTimeout(showTimer);
        clearTimeout(hideTimer);
      };
    } catch {
      return;
    }
  }, []);

  if (!visible) return null;

  return (
    <div
      onClick={() => setVisible(false)}
      className="animate-splash-fade fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#FAFBFD] cursor-pointer"
      aria-hidden="true"
    >
      <div className="relative flex items-center justify-center">
        <span className="animate-pulse-ring absolute h-20 w-20 rounded-3xl bg-indigo-400/30" />
        <CampusPulseLogo size="lg" href={null} />
      </div>
      <p className="mt-4 text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">
        Here, Together
      </p>
    </div>
  );
}
