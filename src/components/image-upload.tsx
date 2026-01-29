"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import { Upload, X, ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useImageUpload } from "@/hooks/use-image-upload";

interface ImageUploadProps {
  label: string;
  onImageChange: (image: string | null) => void;
  className?: string;
}

export function ImageUpload({ label, onImageChange, className }: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const { image, isLoading, error, handleDrop, handleChange, clear } =
    useImageUpload();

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
    </div>
  );
}
