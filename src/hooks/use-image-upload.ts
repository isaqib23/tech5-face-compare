"use client";

import { useState, useCallback } from "react";
import { MAX_IMAGE_SIZE, ACCEPTED_IMAGE_TYPES } from "@/lib/constants";

interface UseImageUploadOptions {
  maxSize?: number;
  acceptedTypes?: string[];
}

export interface UseImageUploadReturn {
  image: string | null;
  thumbnail: string | null;
  isLoading: boolean;
  error: string | null;
  handleFile: (file: File) => Promise<void>;
  handleDrop: (e: React.DragEvent) => void;
  handleChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  clear: () => void;
  setImage: (image: string | null) => void;
}

/**
 * Create a thumbnail from a base64 image
 */
async function createThumbnail(base64: string, maxDim: number = 100): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      let width = img.width;
      let height = img.height;

      if (width > height) {
        if (width > maxDim) {
          height = (height * maxDim) / width;
          width = maxDim;
        }
      } else {
        if (height > maxDim) {
          width = (width * maxDim) / height;
          height = maxDim;
        }
      }

      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Failed to get canvas context"));
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL("image/jpeg", 0.7));
    };
    img.onerror = () => reject(new Error("Failed to load image"));
    img.src = base64;
  });
}

/**
 * Convert file to base64
 */
function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

export function useImageUpload(
  options: UseImageUploadOptions = {}
): UseImageUploadReturn {
  const { maxSize = MAX_IMAGE_SIZE, acceptedTypes = ACCEPTED_IMAGE_TYPES } =
    options;

  const [image, setImage] = useState<string | null>(null);
  const [thumbnail, setThumbnail] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = useCallback(
    async (file: File) => {
      setError(null);
      setIsLoading(true);

      try {
        // Validate file type
        if (!acceptedTypes.includes(file.type)) {
          throw new Error("Please upload a valid image file (JPEG, PNG)");
        }

        // Validate file size
        if (file.size > maxSize) {
          throw new Error(`Image size must be less than ${Math.round(maxSize / 1024 / 1024)}MB`);
        }

        // Convert to base64
        const base64 = await fileToBase64(file);
        setImage(base64);

        // Create thumbnail
        const thumb = await createThumbnail(base64);
        setThumbnail(thumb);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to process image");
        setImage(null);
        setThumbnail(null);
      } finally {
        setIsLoading(false);
      }
    },
    [maxSize, acceptedTypes]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const file = e.dataTransfer.files[0];
      if (file) {
        handleFile(file);
      }
    },
    [handleFile]
  );

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        handleFile(file);
      }
    },
    [handleFile]
  );

  const clear = useCallback(() => {
    setImage(null);
    setThumbnail(null);
    setError(null);
  }, []);

  return {
    image,
    thumbnail,
    isLoading,
    error,
    handleFile,
    handleDrop,
    handleChange,
    clear,
    setImage,
  };
}
