/**
 * History types for comparison results
 */

export interface ComparisonResult {
  /** Unique identifier (UUID) */
  id: string;
  /** ISO timestamp of comparison */
  timestamp: string;
  /** Base64 thumbnail of probe image */
  probeImageThumbnail: string;
  /** Base64 thumbnail of gallery image */
  galleryImageThumbnail: string;
  /** Face matching score (0.0 - 1.0) */
  faceScore: number;
  /** Combined/fused score */
  fusedScore: number;
  /** Threshold used for comparison */
  threshold: number;
  /** Whether the comparison was a match */
  isMatch: boolean;
  /** Error message if comparison failed */
  error?: string;
}

export interface ComparisonHistory {
  /** List of comparison results */
  items: ComparisonResult[];
  /** Maximum number of items to retain */
  maxItems: number;
}

export const DEFAULT_HISTORY: ComparisonHistory = {
  items: [],
  maxItems: 20,
};

/**
 * Type guard for ComparisonResult
 */
export function isComparisonResult(data: unknown): data is ComparisonResult {
  if (typeof data !== "object" || data === null) {
    return false;
  }

  const result = data as Record<string, unknown>;

  return (
    typeof result.id === "string" &&
    typeof result.timestamp === "string" &&
    typeof result.probeImageThumbnail === "string" &&
    typeof result.galleryImageThumbnail === "string" &&
    typeof result.faceScore === "number" &&
    typeof result.fusedScore === "number" &&
    typeof result.threshold === "number" &&
    typeof result.isMatch === "boolean"
  );
}

/**
 * Type guard for ComparisonHistory
 */
export function isComparisonHistory(data: unknown): data is ComparisonHistory {
  if (typeof data !== "object" || data === null) {
    return false;
  }

  const history = data as Record<string, unknown>;

  return (
    Array.isArray(history.items) &&
    history.items.every(isComparisonResult) &&
    typeof history.maxItems === "number"
  );
}

/**
 * Generate a unique ID for comparison results
 */
export function generateComparisonId(): string {
  return crypto.randomUUID();
}
