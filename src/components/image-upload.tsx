"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import { Upload, X, ImageIcon, Camera, AlertCircle, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useImageUpload } from "@/hooks/use-image-upload";
import { useCamera } from "@/hooks/use-camera";

interface ImageUploadProps {
  label: string;
  onImageChange: (image: string | null) => void;
  className?: string;
}

export function ImageUpload({ label, onImageChange, className }: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);

  const { image, isLoading, error, handleDrop, handleChange, clear, setImage } =
    useImageUpload();

  const {
    isSupported: isCameraSupported,
    isActive: isCameraActive,
    isLoading: isCameraLoading,
    capturedImage,
    error: cameraError,
    state: cameraState,
    videoRef,
    startCamera,
    stopCamera,
    capture,
    retake,
    acceptPhoto,
  } = useCamera();

  // Notify parent of changes
  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      handleChange(e);
    },
    [handleChange]
  );

  // Update parent when image changes - use useEffect to avoid render-phase side effects
  useEffect(() => {
    onImageChange(image);
  }, [image, onImageChange]);

  const handleClear = useCallback(() => {
    clear();
    onImageChange(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }, [clear, onImageChange]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDropEvent = useCallback(
    (e: React.DragEvent) => {
      setIsDragging(false);
      handleDrop(e);
    },
    [handleDrop]
  );

  // Camera handlers
  const handleOpenCamera = useCallback(
    async (e: React.MouseEvent) => {
      e.stopPropagation();
      setIsCameraOpen(true);
      await startCamera();
    },
    [startCamera]
  );

  const handleCloseCamera = useCallback(() => {
    stopCamera();
    setIsCameraOpen(false);
  }, [stopCamera]);

  const handleUsePhoto = useCallback(() => {
    const photo = acceptPhoto();
    if (photo) {
      setImage(photo);
    }
    setIsCameraOpen(false);
  }, [acceptPhoto, setImage]);

  // Handle escape key to close camera modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isCameraOpen) {
        handleCloseCamera();
      }
    };

    if (isCameraOpen) {
      document.addEventListener("keydown", handleKeyDown);
      // Prevent body scroll when modal is open
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [isCameraOpen, handleCloseCamera]);

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label className="text-sm font-medium text-foreground">{label}</label>

      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDropEvent}
        className={cn(
          "relative flex flex-col items-center justify-center rounded-lg border-2 border-dashed transition-all cursor-pointer aspect-square",
          "hover:border-primary hover:bg-primary/5",
          isDragging && "border-primary bg-primary/10",
          error && "border-destructive",
          image && "border-solid border-primary/50",
          !image && "min-h-[200px]"
        )}
      >
        {isLoading ? (
          <div className="flex flex-col items-center gap-2 p-4">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            <p className="text-sm text-muted-foreground">Processing...</p>
          </div>
        ) : image ? (
          <div className="relative w-full h-full">
            <img
              src={image}
              alt={label}
              className="w-full h-full object-cover rounded-lg"
            />
            <Button
              variant="destructive"
              size="icon"
              className="absolute top-2 right-2 h-8 w-8 rounded-full"
              onClick={(e) => {
                e.stopPropagation();
                handleClear();
              }}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 p-6 text-center">
            <div className="rounded-full bg-primary/10 p-4">
              {isDragging ? (
                <Upload className="h-8 w-8 text-primary" />
              ) : (
                <ImageIcon className="h-8 w-8 text-primary" />
              )}
            </div>
            <div>
              <p className="font-medium text-foreground">
                {isDragging ? "Drop image here" : "Drag & drop or click"}
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                JPEG, PNG up to 10MB
              </p>
            </div>

            {/* Camera button - only show when supported */}
            {isCameraSupported && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={handleOpenCamera}
                data-testid="camera-button"
              >
                <Camera className="h-4 w-4 mr-2" />
                Use Camera
              </Button>
            )}
          </div>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/jpg"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {error && (
        <p className="text-sm text-destructive">{error}</p>
      )}

      {/* Camera Modal */}
      {isCameraOpen && (
        <div
          className="fixed inset-0 z-50 bg-black flex flex-col"
          role="dialog"
          aria-modal="true"
          aria-label="Camera capture"
        >
          {/* ARIA live region for status updates */}
          <div role="status" aria-live="polite" className="sr-only">
            {isCameraLoading && "Starting camera..."}
            {isCameraActive && !capturedImage && "Camera ready. Press space or enter to capture."}
            {capturedImage && "Photo captured. Use Tab to navigate between Retake and Use Photo buttons."}
            {cameraError && cameraError}
          </div>

          {/* Header with close button */}
          <div className="flex items-center justify-between p-4">
            <span className="text-white font-medium">Take Photo</span>
            <Button
              variant="ghost"
              size="icon"
              className="text-white hover:bg-white/20"
              onClick={handleCloseCamera}
              aria-label="Close camera"
            >
              <X className="h-6 w-6" />
            </Button>
          </div>

          {/* Main content area */}
          <div className="flex-1 flex items-center justify-center overflow-hidden">
            {cameraState === "loading" ? (
              <div className="flex flex-col items-center gap-4">
                <div className="h-12 w-12 animate-spin rounded-full border-4 border-white border-t-transparent" />
                <p className="text-white">Starting camera...</p>
              </div>
            ) : cameraState === "error" ? (
              <div className="flex flex-col items-center justify-center p-6 text-center max-w-md">
                <div className="rounded-full bg-destructive/20 p-4 mb-4">
                  <AlertCircle className="h-8 w-8 text-destructive" />
                </div>
                <p className="text-white mb-4">{cameraError}</p>
                <Button variant="outline" onClick={handleCloseCamera}>
                  Close
                </Button>
              </div>
            ) : capturedImage ? (
              <img
                src={capturedImage}
                alt="Captured photo"
                className="max-h-full max-w-full object-contain"
                data-testid="captured-image"
              />
            ) : (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="max-h-full max-w-full object-contain scale-x-[-1]"
              />
            )}
          </div>

          {/* Controls */}
          <div className="p-6 flex justify-center gap-4">
            {cameraState === "captured" ? (
              <>
                <Button
                  variant="outline"
                  onClick={retake}
                  className="min-w-[100px]"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Retake
                </Button>
                <Button
                  onClick={handleUsePhoto}
                  className="min-w-[100px]"
                >
                  Use Photo
                </Button>
              </>
            ) : cameraState === "active" ? (
              <button
                onClick={capture}
                className="h-16 w-16 rounded-full border-4 border-white bg-white/20 hover:bg-white/30 transition-colors focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-black"
                aria-label="Capture photo"
                data-testid="capture-button"
              />
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
