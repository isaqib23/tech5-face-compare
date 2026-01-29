import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useCamera } from "./use-camera";

// Mock MediaStream and related APIs
const mockStop = vi.fn();
const mockGetTracks = vi.fn(() => [{ stop: mockStop }]);

const createMockStream = () => ({
  getTracks: mockGetTracks,
});

const mockGetUserMedia = vi.fn();

// Mock canvas context
const mockDrawImage = vi.fn();
const mockTranslate = vi.fn();
const mockScale = vi.fn();
const mockToDataURL = vi.fn(() => "data:image/jpeg;base64,mockImageData");
const mockGetContext = vi.fn(() => ({
  drawImage: mockDrawImage,
  translate: mockTranslate,
  scale: mockScale,
}));

// Store original createElement
const originalCreateElement = document.createElement.bind(document);

describe("useCamera", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Setup navigator.mediaDevices mock
    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: mockGetUserMedia,
      },
      writable: true,
      configurable: true,
    });

    // Setup document.createElement mock for canvas
    vi.spyOn(document, "createElement").mockImplementation((tag: string) => {
      if (tag === "canvas") {
        return {
          width: 0,
          height: 0,
          getContext: mockGetContext,
          toDataURL: mockToDataURL,
        } as unknown as HTMLCanvasElement;
      }
      return originalCreateElement(tag);
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("initialization", () => {
    it("should return initial state", () => {
      const { result } = renderHook(() => useCamera());

      expect(result.current.isSupported).toBe(true);
      expect(result.current.isActive).toBe(false);
      expect(result.current.isLoading).toBe(false);
      expect(result.current.capturedImage).toBeNull();
      expect(result.current.error).toBeNull();
      expect(result.current.state).toBe("idle");
      expect(result.current.videoRef).toBeDefined();
    });

    it("should detect when camera is not supported", () => {
      // Remove mediaDevices
      Object.defineProperty(navigator, "mediaDevices", {
        value: undefined,
        writable: true,
        configurable: true,
      });

      const { result } = renderHook(() => useCamera());

      expect(result.current.isSupported).toBe(false);
    });

    it("should accept options for facingMode and quality", () => {
      const { result } = renderHook(() =>
        useCamera({
          facingMode: "environment",
          imageQuality: 0.8,
          mirror: false,
        })
      );

      expect(result.current.isSupported).toBe(true);
      expect(result.current.state).toBe("idle");
    });
  });

  describe("startCamera", () => {
    it("should start camera stream successfully", async () => {
      const mockStream = createMockStream();
      mockGetUserMedia.mockResolvedValueOnce(mockStream);

      const { result } = renderHook(() => useCamera());

      await act(async () => {
        await result.current.startCamera();
      });

      expect(mockGetUserMedia).toHaveBeenCalledWith({
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      expect(result.current.isActive).toBe(true);
      expect(result.current.isLoading).toBe(false);
      expect(result.current.state).toBe("active");
    });

    it("should use environment facing mode when specified", async () => {
      const mockStream = createMockStream();
      mockGetUserMedia.mockResolvedValueOnce(mockStream);

      const { result } = renderHook(() =>
        useCamera({ facingMode: "environment" })
      );

      await act(async () => {
        await result.current.startCamera();
      });

      expect(mockGetUserMedia).toHaveBeenCalledWith({
        video: {
          facingMode: "environment",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
    });

    it("should handle permission denied error", async () => {
      const error = new Error("Permission denied");
      error.name = "NotAllowedError";
      mockGetUserMedia.mockRejectedValueOnce(error);

      const { result } = renderHook(() => useCamera());

      await act(async () => {
        await result.current.startCamera();
      });

      expect(result.current.isActive).toBe(false);
      expect(result.current.error).toContain("Camera access denied");
      expect(result.current.state).toBe("error");
    });

    it("should handle no camera found error", async () => {
      const error = new Error("No camera");
      error.name = "NotFoundError";
      mockGetUserMedia.mockRejectedValueOnce(error);

      const { result } = renderHook(() => useCamera());

      await act(async () => {
        await result.current.startCamera();
      });

      expect(result.current.error).toContain("No camera found");
      expect(result.current.state).toBe("error");
    });

    it("should handle camera in use error", async () => {
      const error = new Error("Camera in use");
      error.name = "NotReadableError";
      mockGetUserMedia.mockRejectedValueOnce(error);

      const { result } = renderHook(() => useCamera());

      await act(async () => {
        await result.current.startCamera();
      });

      expect(result.current.error).toContain("may be in use");
      expect(result.current.state).toBe("error");
    });

    it("should handle generic error", async () => {
      mockGetUserMedia.mockRejectedValueOnce(new Error("Unknown error"));

      const { result } = renderHook(() => useCamera());

      await act(async () => {
        await result.current.startCamera();
      });

      expect(result.current.error).toContain("Unable to access camera");
      expect(result.current.state).toBe("error");
    });

    it("should set error when camera is not supported", async () => {
      Object.defineProperty(navigator, "mediaDevices", {
        value: undefined,
        writable: true,
        configurable: true,
      });

      const { result } = renderHook(() => useCamera());

      await act(async () => {
        await result.current.startCamera();
      });

      expect(result.current.error).toContain("not supported");
    });

    it("should show loading state while starting", async () => {
      let resolveStream: (value: unknown) => void;
      const streamPromise = new Promise((resolve) => {
        resolveStream = resolve;
      });
      mockGetUserMedia.mockReturnValueOnce(streamPromise);

      const { result } = renderHook(() => useCamera());

      // Start camera but don't await
      act(() => {
        result.current.startCamera();
      });

      // Should be loading immediately
      expect(result.current.isLoading).toBe(true);
      expect(result.current.state).toBe("loading");

      // Resolve the stream
      await act(async () => {
        resolveStream!(createMockStream());
        await streamPromise;
      });

      expect(result.current.isLoading).toBe(false);
      expect(result.current.isActive).toBe(true);
    });
  });

  describe("stopCamera", () => {
    it("should stop camera stream", async () => {
      const mockStream = createMockStream();
      mockGetUserMedia.mockResolvedValueOnce(mockStream);

      const { result } = renderHook(() => useCamera());

      await act(async () => {
        await result.current.startCamera();
      });

      expect(result.current.isActive).toBe(true);

      act(() => {
        result.current.stopCamera();
      });

      expect(mockStop).toHaveBeenCalled();
      expect(result.current.isActive).toBe(false);
      expect(result.current.state).toBe("idle");
    });

    it("should handle stopCamera when not active", () => {
      const { result } = renderHook(() => useCamera());

      // Should not throw
      act(() => {
        result.current.stopCamera();
      });

      expect(result.current.isActive).toBe(false);
    });
  });

  describe("capture", () => {
    it("should capture image from video", async () => {
      const mockStream = createMockStream();
      mockGetUserMedia.mockResolvedValueOnce(mockStream);

      const { result } = renderHook(() => useCamera());

      // Simulate video ref with mock video element
      const mockVideo = {
        srcObject: null,
        videoWidth: 640,
        videoHeight: 480,
      };

      await act(async () => {
        await result.current.startCamera();
      });

      // Set the videoRef current value
      (result.current.videoRef as React.MutableRefObject<HTMLVideoElement | null>).current =
        mockVideo as unknown as HTMLVideoElement;

      act(() => {
        result.current.capture();
      });

      expect(mockGetContext).toHaveBeenCalledWith("2d");
      expect(mockDrawImage).toHaveBeenCalled();
      expect(mockToDataURL).toHaveBeenCalledWith("image/jpeg", 0.9);
      expect(result.current.capturedImage).toBe(
        "data:image/jpeg;base64,mockImageData"
      );
      expect(result.current.state).toBe("captured");
    });

    it("should mirror image for front-facing camera by default", async () => {
      const mockStream = createMockStream();
      mockGetUserMedia.mockResolvedValueOnce(mockStream);

      const { result } = renderHook(() => useCamera({ facingMode: "user" }));

      const mockVideo = {
        srcObject: null,
        videoWidth: 640,
        videoHeight: 480,
      };

      await act(async () => {
        await result.current.startCamera();
      });

      (result.current.videoRef as React.MutableRefObject<HTMLVideoElement | null>).current =
        mockVideo as unknown as HTMLVideoElement;

      act(() => {
        result.current.capture();
      });

      expect(mockTranslate).toHaveBeenCalled();
      expect(mockScale).toHaveBeenCalledWith(-1, 1);
    });

    it("should not mirror image when mirror is false", async () => {
      const mockStream = createMockStream();
      mockGetUserMedia.mockResolvedValueOnce(mockStream);

      const { result } = renderHook(() => useCamera({ mirror: false }));

      const mockVideo = {
        srcObject: null,
        videoWidth: 640,
        videoHeight: 480,
      };

      await act(async () => {
        await result.current.startCamera();
      });

      (result.current.videoRef as React.MutableRefObject<HTMLVideoElement | null>).current =
        mockVideo as unknown as HTMLVideoElement;

      act(() => {
        result.current.capture();
      });

      expect(mockTranslate).not.toHaveBeenCalled();
      expect(mockScale).not.toHaveBeenCalled();
    });

    it("should not capture when camera is not active", () => {
      const { result } = renderHook(() => useCamera());

      act(() => {
        result.current.capture();
      });

      expect(result.current.capturedImage).toBeNull();
    });

    it("should use custom image quality", async () => {
      const mockStream = createMockStream();
      mockGetUserMedia.mockResolvedValueOnce(mockStream);

      const { result } = renderHook(() => useCamera({ imageQuality: 0.5 }));

      const mockVideo = {
        srcObject: null,
        videoWidth: 640,
        videoHeight: 480,
      };

      await act(async () => {
        await result.current.startCamera();
      });

      (result.current.videoRef as React.MutableRefObject<HTMLVideoElement | null>).current =
        mockVideo as unknown as HTMLVideoElement;

      act(() => {
        result.current.capture();
      });

      expect(mockToDataURL).toHaveBeenCalledWith("image/jpeg", 0.5);
    });
  });

  describe("retake", () => {
    it("should clear captured image", async () => {
      const mockStream = createMockStream();
      mockGetUserMedia.mockResolvedValueOnce(mockStream);

      const { result } = renderHook(() => useCamera());

      const mockVideo = {
        srcObject: null,
        videoWidth: 640,
        videoHeight: 480,
      };

      await act(async () => {
        await result.current.startCamera();
      });

      (result.current.videoRef as React.MutableRefObject<HTMLVideoElement | null>).current =
        mockVideo as unknown as HTMLVideoElement;

      act(() => {
        result.current.capture();
      });

      expect(result.current.capturedImage).not.toBeNull();
      expect(result.current.state).toBe("captured");

      act(() => {
        result.current.retake();
      });

      expect(result.current.capturedImage).toBeNull();
      expect(result.current.state).toBe("active");
    });

    it("should clear error state", async () => {
      const error = new Error("Permission denied");
      error.name = "NotAllowedError";
      mockGetUserMedia.mockRejectedValueOnce(error);

      const { result } = renderHook(() => useCamera());

      await act(async () => {
        await result.current.startCamera();
      });

      expect(result.current.error).not.toBeNull();

      act(() => {
        result.current.retake();
      });

      expect(result.current.error).toBeNull();
    });
  });

  describe("acceptPhoto", () => {
    it("should return captured image and cleanup", async () => {
      const mockStream = createMockStream();
      mockGetUserMedia.mockResolvedValueOnce(mockStream);

      const { result } = renderHook(() => useCamera());

      const mockVideo = {
        srcObject: null,
        videoWidth: 640,
        videoHeight: 480,
      };

      await act(async () => {
        await result.current.startCamera();
      });

      (result.current.videoRef as React.MutableRefObject<HTMLVideoElement | null>).current =
        mockVideo as unknown as HTMLVideoElement;

      act(() => {
        result.current.capture();
      });

      const capturedImage = result.current.capturedImage;
      let acceptedImage: string | null = null;

      act(() => {
        acceptedImage = result.current.acceptPhoto();
      });

      expect(acceptedImage).toBe(capturedImage);
      expect(result.current.capturedImage).toBeNull();
      expect(result.current.isActive).toBe(false);
      expect(result.current.state).toBe("idle");
      expect(mockStop).toHaveBeenCalled();
    });

    it("should return null when no image captured", () => {
      const { result } = renderHook(() => useCamera());

      let acceptedImage: string | null = "initial";

      act(() => {
        acceptedImage = result.current.acceptPhoto();
      });

      expect(acceptedImage).toBeNull();
    });
  });

  describe("cleanup on unmount", () => {
    it("should stop stream on unmount", async () => {
      const mockStream = createMockStream();
      mockGetUserMedia.mockResolvedValueOnce(mockStream);

      const { result, unmount } = renderHook(() => useCamera());

      await act(async () => {
        await result.current.startCamera();
      });

      expect(result.current.isActive).toBe(true);

      unmount();

      expect(mockStop).toHaveBeenCalled();
    });
  });

  describe("state transitions", () => {
    it("should transition through states correctly: idle -> loading -> active -> captured -> idle", async () => {
      const mockStream = createMockStream();
      mockGetUserMedia.mockResolvedValueOnce(mockStream);

      const { result } = renderHook(() => useCamera());

      // Initial state
      expect(result.current.state).toBe("idle");

      const mockVideo = {
        srcObject: null,
        videoWidth: 640,
        videoHeight: 480,
      };

      // Start camera
      await act(async () => {
        await result.current.startCamera();
      });
      expect(result.current.state).toBe("active");

      (result.current.videoRef as React.MutableRefObject<HTMLVideoElement | null>).current =
        mockVideo as unknown as HTMLVideoElement;

      // Capture
      act(() => {
        result.current.capture();
      });
      expect(result.current.state).toBe("captured");

      // Accept photo
      act(() => {
        result.current.acceptPhoto();
      });
      expect(result.current.state).toBe("idle");
    });

    it("should handle error state correctly", async () => {
      const error = new Error("Permission denied");
      error.name = "NotAllowedError";
      mockGetUserMedia.mockRejectedValueOnce(error);

      const { result } = renderHook(() => useCamera());

      await act(async () => {
        await result.current.startCamera();
      });

      expect(result.current.state).toBe("error");

      // Retake should clear error
      act(() => {
        result.current.retake();
      });

      expect(result.current.state).toBe("idle");
    });
  });
});
