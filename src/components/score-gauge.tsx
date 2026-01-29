"use client";

import { cn } from "@/lib/utils";

interface ScoreGaugeProps {
  /** The raw LLR (log-likelihood ratio) score from ABIS API */
  score: number;
  /** The threshold value for match determination */
  threshold: number;
  size?: "sm" | "md" | "lg";
  /** Whether to show the score value in the center */
  showScore?: boolean;
  className?: string;
}

/**
 * Calculate a visual confidence percentage based on how far the score is from threshold.
 * This is for visualization purposes only - the actual match is determined by score >= threshold.
 *
 * For LLR scores:
 * - score = threshold → 50% (borderline)
 * - score >> threshold → approaches 100% (strong match)
 * - score << threshold → approaches 0% (strong non-match)
 */
function calculateConfidenceVisual(score: number, threshold: number): number {
  // For face matching, typical LLR scores can range widely
  // We use a sigmoid-like mapping centered at the threshold
  const diff = score - threshold;

  // Scale factor determines how quickly we approach 0% or 100%
  // Adjust based on typical score ranges (LLR scores typically range from -20 to +20)
  const scaleFactor = 0.3;

  // Sigmoid function: maps (-∞, +∞) to (0, 1)
  const sigmoid = 1 / (1 + Math.exp(-diff * scaleFactor));

  // Convert to percentage and clamp
  return Math.max(0, Math.min(100, Math.round(sigmoid * 100)));
}

export function ScoreGauge({
  score,
  threshold,
  size = "md",
  showScore = true,
  className,
}: ScoreGaugeProps) {
  const isMatch = score >= threshold;
  const confidenceVisual = calculateConfidenceVisual(score, threshold);

  const sizeClasses = {
    sm: "h-24 w-24",
    md: "h-32 w-32",
    lg: "h-40 w-40",
  };

  const textSizeClasses = {
    sm: "text-lg",
    md: "text-xl",
    lg: "text-2xl",
  };

  // Calculate the stroke-dasharray for the progress circle
  const radius = 45;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (confidenceVisual / 100) * circumference;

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
        {showScore && (
          <span
            className={cn(
              "font-bold",
              textSizeClasses[size],
              isMatch ? "text-success" : "text-destructive"
            )}
          >
            {score.toFixed(2)}
          </span>
        )}
        <span className="text-xs text-muted-foreground mt-1">
          Face Score
        </span>
      </div>
    </div>
  );
}
