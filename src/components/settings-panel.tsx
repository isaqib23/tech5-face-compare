"use client";

import { Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Tooltip } from "@/components/ui/tooltip";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useSettings } from "@/hooks/use-settings";
import { SETTINGS_CONSTRAINTS } from "@/types/settings";
import { useState } from "react";

export function SettingsPanel() {
  const { settings, updateSettings, resetSettings } = useSettings();
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-10 w-10">
        <Settings className="h-5 w-5" />
        <span className="sr-only">Settings</span>
      </SheetTrigger>
      <SheetContent side="right" onClose={() => setOpen(false)}>
        <SheetHeader>
          <SheetTitle>Comparison Settings</SheetTitle>
          <SheetDescription>
            Adjust the face matching parameters
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          {/* Face Threshold */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Tooltip content="Lower values require higher similarity for a match">
                <label className="text-sm font-medium cursor-help">
                  Face Threshold
                </label>
              </Tooltip>
              <span className="text-sm text-muted-foreground">
                {settings.faceThreshold.toFixed(3)}
              </span>
            </div>
            <Slider
              value={settings.faceThreshold}
              min={SETTINGS_CONSTRAINTS.faceThreshold.min}
              max={SETTINGS_CONSTRAINTS.faceThreshold.max}
              step={SETTINGS_CONSTRAINTS.faceThreshold.step}
              onChange={(value) => updateSettings({ faceThreshold: value })}
            />
            <p className="text-xs text-muted-foreground">
              Lower = stricter matching
            </p>
          </div>

          {/* Finger Threshold */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Tooltip content="For future fingerprint matching support">
                <label className="text-sm font-medium cursor-help text-muted-foreground">
                  Finger Threshold
                </label>
              </Tooltip>
              <span className="text-sm text-muted-foreground">
                {settings.fingerThreshold.toFixed(3)}
              </span>
            </div>
            <Slider
              value={settings.fingerThreshold}
              min={SETTINGS_CONSTRAINTS.fingerThreshold.min}
              max={SETTINGS_CONSTRAINTS.fingerThreshold.max}
              step={SETTINGS_CONSTRAINTS.fingerThreshold.step}
              onChange={(value) => updateSettings({ fingerThreshold: value })}
              disabled
            />
            <p className="text-xs text-muted-foreground">
              (For future use)
            </p>
          </div>

          {/* Iris Threshold */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Tooltip content="For future iris matching support">
                <label className="text-sm font-medium cursor-help text-muted-foreground">
                  Iris Threshold
                </label>
              </Tooltip>
              <span className="text-sm text-muted-foreground">
                {settings.irisThreshold.toFixed(3)}
              </span>
            </div>
            <Slider
              value={settings.irisThreshold}
              min={SETTINGS_CONSTRAINTS.irisThreshold.min}
              max={SETTINGS_CONSTRAINTS.irisThreshold.max}
              step={SETTINGS_CONSTRAINTS.irisThreshold.step}
              onChange={(value) => updateSettings({ irisThreshold: value })}
              disabled
            />
            <p className="text-xs text-muted-foreground">
              (For future use)
            </p>
          </div>

          {/* Include Template */}
          <div className="flex items-center justify-between pt-4 border-t">
            <Tooltip content="Include biometric template data in API response">
              <label className="text-sm font-medium cursor-help">
                Include template in response
              </label>
            </Tooltip>
            <Switch
              checked={settings.responseWithTemplate}
              onCheckedChange={(checked) =>
                updateSettings({ responseWithTemplate: checked })
              }
            />
          </div>

          {/* Reset Button */}
          <div className="pt-4 border-t">
            <Button
              variant="outline"
              className="w-full"
              onClick={resetSettings}
            >
              Reset to Defaults
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
