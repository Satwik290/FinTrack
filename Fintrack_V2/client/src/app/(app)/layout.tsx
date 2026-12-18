"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { TopNav } from "@/components/shell/TopNav";
import { PhoneTabBar } from "@/components/shell/PhoneTabBar";
import { Logo } from "@/components/shell/Logo";
import { AccountControls } from "@/components/shell/AccountControls";
import { CommandPalette } from "@/components/shell/CommandPalette";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [isMobile, setIsMobile] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsMounted(true);
    const token = localStorage.getItem("fintrack_token");
    if (!token) { router.push("/auth"); return; }

    const mq = window.matchMedia("(max-width: 767px)");
    setIsMobile(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, [router]);

  if (!isMounted) return null;

  if (isMobile) {
    return (
      <div className="ft-app">
        <header className="ft-phonebar">
          <Logo />
          <AccountControls showBell={false} />
        </header>
        <main className="app-main ft-main-phone">{children}</main>
        <PhoneTabBar />
        <CommandPalette />
      </div>
    );
  }

  return (
    <div className="ft-app">
      <TopNav />
      <main className="app-main ft-main">{children}</main>
      <CommandPalette />
    </div>
  );
}
