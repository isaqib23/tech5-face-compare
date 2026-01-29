"use client";

import { Fingerprint } from "lucide-react";
import { StatusBadge } from "./status-badge";
import { ThemeToggle } from "./theme-toggle";
import { SettingsPanel } from "./settings-panel";

export function Header() {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        {/* Logo and Title */}
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-primary/70 text-primary-foreground">
            <Fingerprint className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight">Face Compare</h1>
            <p className="text-xs text-muted-foreground">TECH5 ABIS POC</p>
          </div>
        </div>

        {/* Right side controls */}
        <div className="flex items-center gap-2">
          <StatusBadge />
          <div className="h-6 w-px bg-border mx-2" />
          <ThemeToggle />
          <SettingsPanel />
        </div>
      </div>
    </header>
  );
}
