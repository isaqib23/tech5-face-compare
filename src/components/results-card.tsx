"use client";

import { CheckCircle2, XCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScoreGauge } from "@/components/score-gauge";
import { cn } from "@/lib/utils";

interface ResultsCardProps {
  probeImage: string;
  galleryImage: string;
  faceScore: number;
  fusedScore: number;
  threshold: number;
  isMatch: boolean;
  timestamp?: string;
  error?: string;
  className?: string;
}

export function ResultsCard({
  probeImage,
  galleryImage,
  faceScore,
  fusedScore,
  threshold,
  isMatch,
  timestamp,
  error,
  className,
}: ResultsCardProps) {
  if (error) {
    return (
      <Card className={cn("border-destructive", className)}>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-destructive">
            <XCircle className="h-6 w-6" />
            Comparison Failed
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">{error}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card
      className={cn(
        "overflow-hidden transition-all",
        isMatch ? "border-success/50" : "border-destructive/50",
        className
      )}
    >
      {/* Header */}
      <CardHeader
        className={cn(
          "pb-4",
          isMatch
            ? "bg-success/10 dark:bg-success/5"
            : "bg-destructive/10 dark:bg-destructive/5"
        )}
      >
        <CardTitle
          className={cn(
            "flex items-center justify-center gap-2 text-xl",
            isMatch ? "text-success" : "text-destructive"
          )}
        >
          {isMatch ? (
            <>
              <CheckCircle2 className="h-7 w-7" />
              MATCH
            </>
          ) : (
            <>
              <XCircle className="h-7 w-7" />
              NO MATCH
            </>
          )}
        </CardTitle>
      </CardHeader>

      <CardContent className="pt-6">
        {/* Images comparison */}
        <div className="flex items-center justify-center gap-4 mb-6">
          <div className="text-center">
            <div className="w-24 h-24 rounded-lg overflow-hidden border-2 border-muted">
              <img
                src={probeImage}
                alt="Probe"
                className="w-full h-full object-cover"
              />
            </div>
            <p className="text-xs text-muted-foreground mt-1">Probe</p>
          </div>

          <div className="flex flex-col items-center gap-1">
            <div
              className={cn(
                "w-16 h-0.5",
                isMatch ? "bg-success" : "bg-destructive"
              )}
            />
            <span className="text-xs text-muted-foreground">vs</span>
            <div
              className={cn(
                "w-16 h-0.5",
                isMatch ? "bg-success" : "bg-destructive"
              )}
            />
          </div>

          <div className="text-center">
            <div className="w-24 h-24 rounded-lg overflow-hidden border-2 border-muted">
              <img
                src={galleryImage}
                alt="Gallery"
                className="w-full h-full object-cover"
              />
            </div>
            <p className="text-xs text-muted-foreground mt-1">Gallery</p>
          </div>
        </div>

        {/* Score Gauge */}
        <div className="flex justify-center mb-6">
          <ScoreGauge score={faceScore} threshold={threshold} size="lg" />
        </div>

        {/* Details */}
        <div className="grid grid-cols-3 gap-4 text-center text-sm border-t pt-4">
          <div>
            <p className="text-muted-foreground">Threshold</p>
            <p className="font-medium">{threshold.toFixed(3)}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Fused Score</p>
            <p className="font-medium">{(fusedScore * 100).toFixed(1)}%</p>
          </div>
          <div>
            <p className="text-muted-foreground">Time</p>
            <p className="font-medium">
              {timestamp
                ? new Date(timestamp).toLocaleTimeString()
                : new Date().toLocaleTimeString()}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
