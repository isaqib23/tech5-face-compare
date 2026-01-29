/**
 * Type exports
 */

export * from "./abis";
export * from "./settings";
export * from "./history";

/**
 * API Response wrapper type
 */
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  errorCode?: string;
}

/**
 * Status API response for client
 */
export interface StatusApiResponse {
  status: "ready" | "error" | "unknown";
  version: string;
  totalNodes: number;
  faceDbSize: number;
}

/**
 * Verify API request from client
 */
export interface VerifyApiRequest {
  probeImage: string;
  galleryImage: string;
  faceThreshold: number;
  fingerThreshold: number;
  irisThreshold: number;
}

/**
 * Verify API response for client
 */
export interface VerifyApiResponse {
  faceScore: number;
  fusedScore: number;
  isMatch: boolean;
  threshold: number;
  transactionId: string;
}
