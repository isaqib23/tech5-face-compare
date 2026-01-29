/**
 * TECH5 ABIS API type definitions
 * Based on ABIS_BE_collection-9.0.0 Postman collection
 */

// ============================================
// Status API Types
// ============================================

export interface AbisNodeStatus {
  Mode: string;
  Hostname: string;
  Status: "Ready" | "Error" | string;
  Ip?: string;
  CatalinaPath?: string;
}

export interface AbisMatcherStatus extends AbisNodeStatus {
  DBSize: {
    FINGER: number;
    IRIS: number;
    FACE: number;
  };
  LicenseCount: number;
  Set: string;
  SDKVersion: string;
  Modality?: string;
  Database?: string;
  TenantCode?: string;
}

export interface AbisTemplateCreatorStatus extends AbisNodeStatus {
  Modality: string;
  SDKVersion: string;
}

export interface AbisVerifierStatus extends AbisNodeStatus {
  SDKVersion: string;
  Modality?: string;
}

export interface AbisVersionInfo {
  ABIS: string;
  "OmniMatch SDK": string;
  "OmniMatch LeSDK"?: string;
}

export interface AbisSystemStatus {
  Name: string;
  Version: string | AbisVersionInfo;
  ReleaseDate: string;
  ReleaseNotes: string[];
  TotalNodes: number;
  ABISState?: "OK" | "ERROR" | string;
  Master: AbisNodeStatus[];
  Slaves: {
    Matchers: AbisMatcherStatus[];
    TemplateCreators: AbisTemplateCreatorStatus[];
    Verifiers: AbisVerifierStatus[];
  };
  BlackListedNodes?: unknown[];
}

// Response can have either LicenseStatus or SystemStatus
export interface AbisStatusResponse {
  LicenseStatus?: AbisSystemStatus;
  SystemStatus?: AbisSystemStatus;
}

// ============================================
// Face Data Types
// ============================================

export interface FaceData {
  /** Position identifier (e.g., "F" for face, "A" for alternative) */
  pos: string;
  /** Base64 encoded image data */
  data?: string;
  /** Pre-computed biometric template (optional) */
  template?: string;
}

// ============================================
// Verification API Types
// ============================================

export interface VerificationRequest {
  /** Transaction ID for tracking */
  tid: string;
  /** Include response data */
  response: boolean;
  /** Face matching threshold */
  faceThreshold: number;
  /** Finger matching threshold */
  fingerThreshold: number;
  /** Iris matching threshold */
  irisThreshold: number;
  /** Probe (query) face image */
  probeFace: FaceData;
  /** Gallery (reference) face image */
  galleryFace: FaceData;
}

export interface VerificationResponse {
  /** Transaction ID */
  tid: string;
  /** Error message if any */
  error: string | null;
  /** Error code if any (can be number or null) */
  errorCode: number | string | null;
  /** Face threshold used for match determination */
  faceThreshold: number;
  /** Finger threshold used for match determination */
  fingerThreshold: number;
  /** Iris threshold used for match determination */
  irisThreshold: number;
  /**
   * Face matching score (LLR - Log-Likelihood Ratio).
   * NOT a 0-1 normalized value. Higher values indicate stronger match.
   * Match is determined by: faceScore >= faceThreshold
   */
  faceScore: number;
  /**
   * Finger matching score (LLR).
   * Match is determined by: fingerScore >= fingerThreshold
   */
  fingerScore?: number;
  /**
   * Iris matching score (LLR).
   * Match is determined by: irisScore >= irisThreshold
   */
  irisScore?: number;
  /**
   * Combined/fused score across all biometric modalities (LLR).
   * Used when multiple biometrics are compared together.
   */
  fusedScore: number;
  /** Probe finger data (null for face-only) */
  probeFingers?: unknown;
  /** Gallery finger data (null for face-only) */
  galleryFingers?: unknown;
  /** Probe iris data (null for face-only) */
  probeIris?: unknown;
  /** Gallery iris data (null for face-only) */
  galleryIris?: unknown;
  /** Probe face data */
  probeFace?: unknown;
  /** Gallery face data */
  galleryFace?: unknown;
}

// ============================================
// Type Guards & Helpers
// ============================================

/**
 * Get the system status object from response (supports both LicenseStatus and SystemStatus)
 */
export function getSystemStatus(response: AbisStatusResponse): AbisSystemStatus | undefined {
  return response.LicenseStatus || response.SystemStatus;
}

/**
 * Type guard for AbisStatusResponse
 */
export function isAbisStatusResponse(data: unknown): data is AbisStatusResponse {
  if (typeof data !== "object" || data === null) {
    return false;
  }

  const response = data as Record<string, unknown>;

  // Support both LicenseStatus and SystemStatus keys
  const statusObj = response.LicenseStatus || response.SystemStatus;

  if (typeof statusObj !== "object" || statusObj === null) {
    return false;
  }

  const status = statusObj as Record<string, unknown>;

  return (
    typeof status.Name === "string" &&
    (typeof status.Version === "string" || typeof status.Version === "object") &&
    typeof status.TotalNodes === "number" &&
    Array.isArray(status.Master)
  );
}

/**
 * Type guard for VerificationResponse
 */
export function isVerificationResponse(data: unknown): data is VerificationResponse {
  if (typeof data !== "object" || data === null) {
    return false;
  }

  const response = data as Record<string, unknown>;

  // Must have tid
  if (typeof response.tid !== "string") {
    return false;
  }

  // If there's an error, it should be a string
  if (response.error !== null && typeof response.error !== "string") {
    return false;
  }

  // faceScore should be a number (can be 0 for errors, or positive for success)
  if (typeof response.faceScore !== "number" && response.faceScore !== undefined) {
    return false;
  }

  return true;
}

/**
 * Check if ABIS status indicates system is ready
 */
export function isAbisReady(status: AbisStatusResponse): boolean {
  const systemStatus = getSystemStatus(status);
  if (!systemStatus) return false;

  // ABISState might not exist in newer API versions, check Master nodes instead
  const abisStateOk = systemStatus.ABISState === undefined || systemStatus.ABISState === "OK";
  const masterReady = systemStatus.Master.some((m) => m.Status === "Ready");

  return abisStateOk && masterReady;
}
