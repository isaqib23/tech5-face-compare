"use client";

import { cn } from "@/lib/utils";

interface ScoreGaugeProps {
  score: number;
  threshold: number;
  size?: "sm" | "md" | "lg";
  showPercentage?: boolean;
  className?: string;
}

export function ScoreGauge({
  score,
  threshold,
  size = "md",
  showPercentage = true,
  className,
}: ScoreGaugeProps) {
  const percentage = Math.round(score * 100);
  const isMatch = score >= threshold;

  const sizeClasses = {
    sm: "h-24 w-24",
    md: "h-32 w-32",
    lg: "h-40 w-40",
  };

  const textSizeClasses = {
    sm: "text-xl",
    md: "text-2xl",
    lg: "text-3xl",
  };

  // Calculate the stroke-dasharray for the progress circle
  const radius = 45;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className={cn("relative", sizeClasses[size], className)}>
      <svg
        className="w-full h-full -rotate-90"
        viewBox="0 0 100 100"
      >
        {/* Background circle */}
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          className="text-muted"
        />
        {/* Progress circle */}
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className={cn(
            "transition-all duration-500 ease-out",
            isMatch ? "text-success" : "text-destructive"
          )}
        />
      </svg>

      {/* Center content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {showPercentage && (
          <span
            className={cn(
              "font-bold",
              textSizeClasses[size],
              isMatch ? "text-success" : "text-destructive"
            )}
          >
            {percentage}%
          </span>
        )}
        <span className="text-xs text-muted-foreground mt-1">
          Face Score
        </span>
      </div>
    </div>
  );
}
