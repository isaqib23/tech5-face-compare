/**
 * Settings types for face comparison configuration
 */

export interface ComparisonSettings {
  /** Face matching threshold (0.001 - 1.0), lower = stricter matching */
  faceThreshold: number;
  /** Finger matching threshold (0.001 - 1.0), for future use */
  fingerThreshold: number;
  /** Iris matching threshold (0.001 - 1.0), for future use */
  irisThreshold: number;
  /** Include template data in API response */
  responseWithTemplate: boolean;
}

export const DEFAULT_SETTINGS: ComparisonSettings = {
  faceThreshold: 0.005,
  fingerThreshold: 0.002,
  irisThreshold: 0.002,
  responseWithTemplate: false,
};

export const SETTINGS_CONSTRAINTS = {
  faceThreshold: { min: 0.001, max: 1.0, step: 0.001 },
  fingerThreshold: { min: 0.001, max: 1.0, step: 0.001 },
  irisThreshold: { min: 0.001, max: 1.0, step: 0.001 },
} as const;

/**
 * Validates a ComparisonSettings object
 */
export function isValidSettings(settings: unknown): settings is ComparisonSettings {
  if (typeof settings !== "object" || settings === null) {
    return false;
  }

  const s = settings as Record<string, unknown>;

  return (
    typeof s.faceThreshold === "number" &&
    s.faceThreshold >= SETTINGS_CONSTRAINTS.faceThreshold.min &&
    s.faceThreshold <= SETTINGS_CONSTRAINTS.faceThreshold.max &&
    typeof s.fingerThreshold === "number" &&
    s.fingerThreshold >= SETTINGS_CONSTRAINTS.fingerThreshold.min &&
    s.fingerThreshold <= SETTINGS_CONSTRAINTS.fingerThreshold.max &&
    typeof s.irisThreshold === "number" &&
    s.irisThreshold >= SETTINGS_CONSTRAINTS.irisThreshold.min &&
    s.irisThreshold <= SETTINGS_CONSTRAINTS.irisThreshold.max &&
    typeof s.responseWithTemplate === "boolean"
  );
}
