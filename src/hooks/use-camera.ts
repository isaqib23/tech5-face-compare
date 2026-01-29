"use client";

import { useRef, useState, useCallback, useEffect } from "react";

/**
 * Camera hook options
 */
export interface UseCameraOptions {
  /** Preferred camera facing mode (default: "user" for front camera) */
  facingMode?: "user" | "environment";
  /** Image quality for JPEG output (0-1, default: 0.9) */
  imageQuality?: number;
  /** Whether to mirror the captured image (default: true for user-facing camera) */
  mirror?: boolean;
}

/**
 * Camera state for UI rendering
 */
export type CameraState = "idle" | "loading" | "active" | "captured" | "error";

/**
 * Camera hook return type
 */
export interface UseCameraReturn {
  /** Whether camera API is supported in this browser */
  isSupported: boolean;
  /** Whether camera is currently streaming */
  isActive: boolean;
  /** Whether camera is loading/initializing */
  isLoading: boolean;
  /** The captured image as base64 data URL, or null */
  capturedImage: string | null;
  /** Error message, or null */
  error: string | null;
  /** Current camera state for UI rendering */
  state: CameraState;
  /** Ref to attach to the video element */
  videoRef: React.RefObject<HTMLVideoElement | null>;
  /** Start the camera stream */
  startCamera: () => Promise<void>;
  /** Stop the camera stream */
  stopCamera: () => void;
  /** Capture a frame from the video stream */
  capture: () => void;
  /** Clear the captured image and return to preview */
  retake: () => void;
  /** Accept the captured photo and return it, then cleanup */
  acceptPhoto: () => string | null;
}

/**
 * Check if camera is supported (safe for SSR)
 */
function checkCameraSupport(): boolean {
  if (typeof window === "undefined") return false;
  if (typeof navigator === "undefined") return false;
  return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
}

/**
 * Hook for camera access and photo capture
 */
export function useCamera(options: UseCameraOptions = {}): UseCameraReturn {
  const {
    facingMode = "user",
    imageQuality = 0.9,
    mirror = facingMode === "user",
  } = options;

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [isActive, setIsActive] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Start with false to avoid hydration mismatch, update after mount
  const [isSupported, setIsSupported] = useState(false);

  // Check if camera API is supported (client-side only, after hydration)
  useEffect(() => {
    setIsSupported(checkCameraSupport());
  }, []);

  // Compute current state for UI
  const state: CameraState = error
    ? "error"
    : capturedImage
      ? "captured"
      : isLoading
        ? "loading"
        : isActive
          ? "active"
          : "idle";

  // Stop camera stream
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsActive(false);
    setIsLoading(false);
  }, []);

  // Start camera stream
  const startCamera = useCallback(async () => {
    // Check support at call time (not relying on state which may not be updated yet)
    const supported = checkCameraSupport();
    if (!supported) {
      setError("Camera is not supported in this browser");
      return;
    }

    setIsLoading(true);
    setError(null);
    setCapturedImage(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;

      // Wait a tick for the video element to be rendered
      // Then attach the stream (autoPlay attribute on video element handles playback)
      requestAnimationFrame(() => {
        if (videoRef.current && streamRef.current) {
          videoRef.current.srcObject = streamRef.current;
        }
      });

      setIsActive(true);
    } catch (err) {
      if (err instanceof Error) {
        if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
          setError("Camera access denied. Please enable camera permissions or upload an image instead.");
        } else if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
          setError("No camera found on this device.");
        } else if (err.name === "NotReadableError" || err.name === "TrackStartError") {
          setError("Unable to access camera. It may be in use by another application.");
        } else {
          setError("Unable to access camera. Please try again or upload an image.");
        }
      } else {
        setError("Unable to access camera. Please try again or upload an image.");
      }
    } finally {
      setIsLoading(false);
    }
  }, [facingMode]);

  // Capture a frame from the video
  const capture = useCallback(() => {
    if (!isActive || !videoRef.current) {
      return;
    }

    const video = videoRef.current;

    // Ensure video has valid dimensions
    if (video.videoWidth === 0 || video.videoHeight === 0) {
      setError("Camera not ready. Please wait and try again.");
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setError("Failed to capture photo");
      return;
    }

    // Mirror the image for front-facing camera (selfie mode)
    if (mirror) {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }

    ctx.drawImage(video, 0, 0);

    const dataUrl = canvas.toDataURL("image/jpeg", imageQuality);
    setCapturedImage(dataUrl);
  }, [isActive, mirror, imageQuality]);

  // Clear captured image and return to preview
  const retake = useCallback(() => {
    setCapturedImage(null);
    setError(null);
  }, []);

  // Accept the captured photo, cleanup, and return
  const acceptPhoto = useCallback((): string | null => {
    const image = capturedImage;
    stopCamera();
    setCapturedImage(null);
    setError(null);
    return image;
  }, [capturedImage, stopCamera]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  return {
    isSupported,
    isActive,
    isLoading,
    capturedImage,
    error,
    state,
    videoRef,
    startCamera,
    stopCamera,
    capture,
    retake,
    acceptPhoto,
  };
}
