/**
 * ABIS API Client
 * Handles communication with TECH5 Omnimatch ABIS API
 */

import {
  AbisStatusResponse,
  VerificationRequest,
  VerificationResponse,
  isAbisStatusResponse,
  isVerificationResponse,
} from "@/types/abis";
import { ABIS_API_URL, ABIS_API_TIMEOUT } from "./constants";

export class AbisClientError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public errorCode?: string
  ) {
    super(message);
    this.name = "AbisClientError";
  }
}

/**
 * Get Basic Auth header if credentials are configured
 */
function getAuthHeaders(): Record<string, string> {
  const username = process.env.ABIS_USERNAME;
  const password = process.env.ABIS_PASSWORD;

  if (username && password) {
    const credentials = Buffer.from(`${username}:${password}`).toString("base64");
    return { Authorization: `Basic ${credentials}` };
  }

  return {};
}

/**
 * Fetch with timeout support
 */
async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeout: number = ABIS_API_TIMEOUT
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    return response;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new AbisClientError("Request timeout", 408);
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Get ABIS system status
 */
export async function getAbisStatus(): Promise<AbisStatusResponse> {
  const url = `${ABIS_API_URL}/getStatus`;

  try {
    const response = await fetchWithTimeout(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        ...getAuthHeaders(),
      },
    });

    const data = await response.json();

    if (!response.ok) {
      const errorMessage = data?.error || data?.message || `HTTP ${response.status}`;
      throw new AbisClientError(
        `ABIS status request failed: ${errorMessage}`,
        response.status
      );
    }

    if (!isAbisStatusResponse(data)) {
      throw new AbisClientError("Invalid ABIS status response format");
    }

    return data;
  } catch (error) {
    if (error instanceof AbisClientError) {
      throw error;
    }
    throw new AbisClientError(
      error instanceof Error ? error.message : "Failed to fetch ABIS status"
    );
  }
}

/**
 * Perform face verification
 */
export async function verifyFaces(
  probeImage: string,
  galleryImage: string,
  faceThreshold: number,
  fingerThreshold: number = 0.002,
  irisThreshold: number = 0.002
): Promise<VerificationResponse> {
  const url = `${ABIS_API_URL}/verify`;

  const request: VerificationRequest = {
    tid: `verify_${Date.now()}`,
    response: true,
    faceThreshold,
    fingerThreshold,
    irisThreshold,
    probeFace: {
      pos: "A",
      data: probeImage,
    },
    galleryFace: {
      pos: "A",
      data: galleryImage,
    },
  };

  try {
    const response = await fetchWithTimeout(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...getAuthHeaders(),
      },
      body: JSON.stringify(request),
    });

    const data = await response.json();

    if (!response.ok) {
      // Try to extract error from response body
      const errorMessage = data?.error || data?.message || `HTTP ${response.status}`;
      const errorCode = data?.errorCode != null ? String(data.errorCode) : undefined;
      throw new AbisClientError(
        `Verification request failed: ${errorMessage}`,
        response.status,
        errorCode
      );
    }

    if (!isVerificationResponse(data)) {
      throw new AbisClientError("Invalid verification response format");
    }

    // Check for API-level errors
    if (data.error) {
      const errorCode = data.errorCode != null ? String(data.errorCode) : undefined;
      throw new AbisClientError(data.error, undefined, errorCode);
    }

    return data;
  } catch (error) {
    if (error instanceof AbisClientError) {
      throw error;
    }
    throw new AbisClientError(
      error instanceof Error ? error.message : "Failed to perform verification"
    );
  }
}

/**
 * ABIS Client class (for dependency injection in tests)
 */
export class AbisClient {
  constructor(
    private baseUrl: string = ABIS_API_URL,
    private timeout: number = ABIS_API_TIMEOUT
  ) {}

  async getStatus(): Promise<AbisStatusResponse> {
    return getAbisStatus();
  }

  async verify(
    probeImage: string,
    galleryImage: string,
    faceThreshold: number,
    fingerThreshold?: number,
    irisThreshold?: number
  ): Promise<VerificationResponse> {
    return verifyFaces(
      probeImage,
      galleryImage,
      faceThreshold,
      fingerThreshold,
      irisThreshold
    );
  }
}

export const abisClient = new AbisClient();
