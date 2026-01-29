import { describe, it, expect } from "vitest";
import {
  isValidSettings,
  DEFAULT_SETTINGS,
  SETTINGS_CONSTRAINTS,
} from "../settings";
import {
  isAbisStatusResponse,
  isVerificationResponse,
  isAbisReady,
} from "../abis";
import {
  isComparisonResult,
  isComparisonHistory,
  generateComparisonId,
} from "../history";

describe("Settings Types", () => {
  describe("isValidSettings", () => {
    it("should return true for valid settings", () => {
      expect(isValidSettings(DEFAULT_SETTINGS)).toBe(true);
    });

    it("should return true for custom valid settings", () => {
      const settings = {
        faceThreshold: 0.01,
        fingerThreshold: 0.005,
        irisThreshold: 0.003,
        responseWithTemplate: true,
      };
      expect(isValidSettings(settings)).toBe(true);
    });

    it("should return false for null", () => {
      expect(isValidSettings(null)).toBe(false);
    });

    it("should return false for missing properties", () => {
      expect(isValidSettings({ faceThreshold: 0.005 })).toBe(false);
    });

    it("should return false for out of range values", () => {
      const settings = {
        ...DEFAULT_SETTINGS,
        faceThreshold: 2.0, // > max
      };
      expect(isValidSettings(settings)).toBe(false);
    });

    it("should return false for negative threshold", () => {
      const settings = {
        ...DEFAULT_SETTINGS,
        faceThreshold: -0.001,
      };
      expect(isValidSettings(settings)).toBe(false);
    });
  });

  describe("DEFAULT_SETTINGS", () => {
    it("should have correct default values", () => {
      expect(DEFAULT_SETTINGS.faceThreshold).toBe(0.005);
      expect(DEFAULT_SETTINGS.fingerThreshold).toBe(0.002);
      expect(DEFAULT_SETTINGS.irisThreshold).toBe(0.002);
      expect(DEFAULT_SETTINGS.responseWithTemplate).toBe(false);
    });
  });

  describe("SETTINGS_CONSTRAINTS", () => {
    it("should have correct constraint ranges", () => {
      expect(SETTINGS_CONSTRAINTS.faceThreshold.min).toBe(0.001);
      expect(SETTINGS_CONSTRAINTS.faceThreshold.max).toBe(1.0);
    });
  });
});

describe("ABIS Types", () => {
  describe("isAbisStatusResponse", () => {
    it("should return true for valid status response", () => {
      const validResponse = {
        LicenseStatus: {
          Name: "T5-ABIS",
          Version: "9.0.0",
          ReleaseDate: "2024-01-01",
          ReleaseNotes: [],
          TotalNodes: 5,
          ABISState: "OK",
          Master: [{ Mode: "Master", Hostname: "master-1", Status: "Ready" }],
          Slaves: {
            Matchers: [],
            TemplateCreators: [],
            Verifiers: [],
          },
          BlackListedNodes: [],
        },
      };
      expect(isAbisStatusResponse(validResponse)).toBe(true);
    });

    it("should return false for null", () => {
      expect(isAbisStatusResponse(null)).toBe(false);
    });

    it("should return false for missing LicenseStatus", () => {
      expect(isAbisStatusResponse({})).toBe(false);
    });

    it("should return false for invalid structure", () => {
      expect(isAbisStatusResponse({ LicenseStatus: {} })).toBe(false);
    });
  });

  describe("isVerificationResponse", () => {
    it("should return true for valid verification response", () => {
      const validResponse = {
        tid: "test-123",
        error: null,
        errorCode: null,
        faceThreshold: 0.005,
        fingerThreshold: 0.002,
        irisThreshold: 0.002,
        faceScore: 0.95,
        fusedScore: 0.95,
        probeFingers: null,
        galleryFingers: null,
        probeIris: null,
        galleryIris: null,
      };
      expect(isVerificationResponse(validResponse)).toBe(true);
    });

    it("should return true for response with error", () => {
      const errorResponse = {
        tid: "test-123",
        error: "No face detected",
        errorCode: "FACE_NOT_FOUND",
        faceScore: 0,
        fusedScore: 0,
      };
      expect(isVerificationResponse(errorResponse)).toBe(true);
    });

    it("should return false for null", () => {
      expect(isVerificationResponse(null)).toBe(false);
    });
  });

  describe("isAbisReady", () => {
    it("should return true when ABIS is ready", () => {
      const status = {
        LicenseStatus: {
          Name: "T5-ABIS",
          Version: "9.0.0",
          ReleaseDate: "2024-01-01",
          ReleaseNotes: [],
          TotalNodes: 5,
          ABISState: "OK",
          Master: [{ Mode: "Master", Hostname: "master-1", Status: "Ready" }],
          Slaves: {
            Matchers: [],
            TemplateCreators: [],
            Verifiers: [],
          },
          BlackListedNodes: [],
        },
      };
      expect(isAbisReady(status)).toBe(true);
    });

    it("should return false when ABISState is not OK", () => {
      const status = {
        LicenseStatus: {
          Name: "T5-ABIS",
          Version: "9.0.0",
          ReleaseDate: "2024-01-01",
          ReleaseNotes: [],
          TotalNodes: 5,
          ABISState: "ERROR",
          Master: [{ Mode: "Master", Hostname: "master-1", Status: "Ready" }],
          Slaves: {
            Matchers: [],
            TemplateCreators: [],
            Verifiers: [],
          },
          BlackListedNodes: [],
        },
      };
      expect(isAbisReady(status)).toBe(false);
    });

    it("should return false when no Master is ready", () => {
      const status = {
        LicenseStatus: {
          Name: "T5-ABIS",
          Version: "9.0.0",
          ReleaseDate: "2024-01-01",
          ReleaseNotes: [],
          TotalNodes: 5,
          ABISState: "OK",
          Master: [{ Mode: "Master", Hostname: "master-1", Status: "Error" }],
          Slaves: {
            Matchers: [],
            TemplateCreators: [],
            Verifiers: [],
          },
          BlackListedNodes: [],
        },
      };
      expect(isAbisReady(status)).toBe(false);
    });
  });
});

describe("History Types", () => {
  describe("isComparisonResult", () => {
    it("should return true for valid comparison result", () => {
      const validResult = {
        id: "uuid-123",
        timestamp: "2024-01-01T12:00:00Z",
        probeImageThumbnail: "base64...",
        galleryImageThumbnail: "base64...",
        faceScore: 0.95,
        fusedScore: 0.95,
        threshold: 0.005,
        isMatch: true,
      };
      expect(isComparisonResult(validResult)).toBe(true);
    });

    it("should return true for result with error", () => {
      const errorResult = {
        id: "uuid-123",
        timestamp: "2024-01-01T12:00:00Z",
        probeImageThumbnail: "base64...",
        galleryImageThumbnail: "base64...",
        faceScore: 0,
        fusedScore: 0,
        threshold: 0.005,
        isMatch: false,
        error: "No face detected",
      };
      expect(isComparisonResult(errorResult)).toBe(true);
    });

    it("should return false for null", () => {
      expect(isComparisonResult(null)).toBe(false);
    });

    it("should return false for missing properties", () => {
      expect(isComparisonResult({ id: "123" })).toBe(false);
    });
  });

  describe("isComparisonHistory", () => {
    it("should return true for valid history", () => {
      const validHistory = {
        items: [],
        maxItems: 20,
      };
      expect(isComparisonHistory(validHistory)).toBe(true);
    });

    it("should return true for history with items", () => {
      const historyWithItems = {
        items: [
          {
            id: "uuid-123",
            timestamp: "2024-01-01T12:00:00Z",
            probeImageThumbnail: "base64...",
            galleryImageThumbnail: "base64...",
            faceScore: 0.95,
            fusedScore: 0.95,
            threshold: 0.005,
            isMatch: true,
          },
        ],
        maxItems: 20,
      };
      expect(isComparisonHistory(historyWithItems)).toBe(true);
    });

    it("should return false for null", () => {
      expect(isComparisonHistory(null)).toBe(false);
    });

    it("should return false for invalid items", () => {
      const invalidHistory = {
        items: [{ invalid: true }],
        maxItems: 20,
      };
      expect(isComparisonHistory(invalidHistory)).toBe(false);
    });
  });

  describe("generateComparisonId", () => {
    it("should generate a UUID string", () => {
      const id = generateComparisonId();
      expect(typeof id).toBe("string");
      expect(id.length).toBeGreaterThan(0);
    });

    it("should generate unique IDs", () => {
      const id1 = generateComparisonId();
      const id2 = generateComparisonId();
      expect(id1).not.toBe(id2);
    });
  });
});
