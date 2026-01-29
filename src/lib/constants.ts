/**
 * Application constants
 */

export const ABIS_API_URL = process.env.ABIS_API_URL || "https://abis-9.tech5.tech/T5CloudService/1.0";
export const ABIS_API_TIMEOUT = parseInt(process.env.ABIS_API_TIMEOUT || "30000", 10);

export const STORAGE_KEYS = {
  SETTINGS: "face-compare-settings",
  HISTORY: "face-compare-history",
  THEME: "face-compare-theme",
} as const;

export const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB
export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/jpg"];

export const STATUS_POLL_INTERVAL = 30000; // 30 seconds

export const HISTORY_MAX_ITEMS = 20;
