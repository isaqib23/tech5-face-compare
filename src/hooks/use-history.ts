"use client";

import { useState, useEffect, useCallback } from "react";
import {
  ComparisonResult,
  ComparisonHistory,
  DEFAULT_HISTORY,
  isComparisonHistory,
  generateComparisonId,
} from "@/types/history";
import { STORAGE_KEYS, HISTORY_MAX_ITEMS } from "@/lib/constants";

export function useHistory() {
  const [history, setHistory] = useState<ComparisonHistory>(DEFAULT_HISTORY);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load history from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.HISTORY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (isComparisonHistory(parsed)) {
          setHistory(parsed);
        }
      }
    } catch (error) {
      console.error("Failed to load history:", error);
    }
    setIsLoaded(true);
  }, []);

  // Save history to localStorage when it changes
  useEffect(() => {
    if (isLoaded) {
      try {
        localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history));
      } catch (error) {
        console.error("Failed to save history:", error);
      }
    }
  }, [history, isLoaded]);

  const addToHistory = useCallback(
    (
      result: Omit<ComparisonResult, "id" | "timestamp">
    ): ComparisonResult => {
      const newResult: ComparisonResult = {
        ...result,
        id: generateComparisonId(),
        timestamp: new Date().toISOString(),
      };

      setHistory((prev) => {
        const newItems = [newResult, ...prev.items];
        // Enforce max items limit
        if (newItems.length > HISTORY_MAX_ITEMS) {
          newItems.pop();
        }
        return { ...prev, items: newItems };
      });

      return newResult;
    },
    []
  );

  const clearHistory = useCallback(() => {
    setHistory({ ...DEFAULT_HISTORY });
  }, []);

  const getHistoryItem = useCallback(
    (id: string): ComparisonResult | undefined => {
      return history.items.find((item) => item.id === id);
    },
    [history.items]
  );

  return {
    history,
    items: history.items,
    isLoaded,
    addToHistory,
    clearHistory,
    getHistoryItem,
  };
}
