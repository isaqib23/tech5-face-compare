"use client";

import { useState, useCallback } from "react";
import { VerifyApiResponse } from "@/types";

interface UseVerificationReturn {
  result: VerifyApiResponse | null;
  isLoading: boolean;
  error: string | null;
  verify: (
    probeImage: string,
    galleryImage: string,
    faceThreshold: number,
    fingerThreshold?: number,
    irisThreshold?: number
  ) => Promise<VerifyApiResponse | null>;
  reset: () => void;
}

export function useVerification(): UseVerificationReturn {
  const [result, setResult] = useState<VerifyApiResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const verify = useCallback(
    async (
      probeImage: string,
      galleryImage: string,
      faceThreshold: number,
      fingerThreshold: number = 0.002,
      irisThreshold: number = 0.002
    ): Promise<VerifyApiResponse | null> => {
      setIsLoading(true);
      setError(null);
      setResult(null);

      try {
        const response = await fetch("/api/verify", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            probeImage,
            galleryImage,
            faceThreshold,
            fingerThreshold,
            irisThreshold,
          }),
        });

        const data = await response.json();

        if (data.success && data.data) {
          setResult(data.data);
          return data.data;
        } else {
          setError(data.error || "Verification failed");
          return null;
        }
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Verification failed";
        setError(errorMessage);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const reset = useCallback(() => {
    setResult(null);
    setError(null);
  }, []);

  return {
    result,
    isLoading,
    error,
    verify,
    reset,
  };
}
