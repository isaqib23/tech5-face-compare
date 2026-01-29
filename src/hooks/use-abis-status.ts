"use client";

import { useState, useEffect, useCallback } from "react";
import { StatusApiResponse } from "@/types";
import { STATUS_POLL_INTERVAL } from "@/lib/constants";

interface UseAbisStatusReturn {
  status: StatusApiResponse | null;
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function useAbisStatus(): UseAbisStatusReturn {
  const [status, setStatus] = useState<StatusApiResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStatus = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await fetch("/api/status");
      const data = await response.json();

      if (data.success && data.data) {
        setStatus(data.data);
        setError(null);
      } else {
        setError(data.error || "Failed to fetch status");
        setStatus(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch status");
      setStatus(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Initial fetch
  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  // Poll for status updates
  useEffect(() => {
    const interval = setInterval(fetchStatus, STATUS_POLL_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchStatus]);

  return {
    status,
    isLoading,
    error,
    refresh: fetchStatus,
  };
}
