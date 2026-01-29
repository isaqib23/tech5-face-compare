"use client";

import { useState, useCallback } from "react";
import { Header } from "@/components/header";
import { ImageUpload } from "@/components/image-upload";
import { CompareButton } from "@/components/compare-button";
import { ResultsCard } from "@/components/results-card";
import { useSettings } from "@/hooks/use-settings";
import { useVerification } from "@/hooks/use-verification";
import { Card } from "@/components/ui/card";

export default function Home() {
  // Image state
  const [probeImage, setProbeImage] = useState<string | null>(null);
  const [galleryImage, setGalleryImage] = useState<string | null>(null);

  // Hooks
  const { settings } = useSettings();
  const { result, isLoading, error, verify, reset } = useVerification();

  // Handle probe image change
  const handleProbeChange = useCallback(
    (image: string | null) => {
      setProbeImage(image);
      reset();
    },
    [reset]
  );

  // Handle gallery image change
  const handleGalleryChange = useCallback(
    (image: string | null) => {
      setGalleryImage(image);
      reset();
    },
    [reset]
  );

  // Handle comparison
  const handleCompare = useCallback(async () => {
    if (!probeImage || !galleryImage) {
      return;
    }

    await verify(
      probeImage,
      galleryImage,
      settings.faceThreshold,
      settings.fingerThreshold,
      settings.irisThreshold
    );
  }, [
    probeImage,
    galleryImage,
    settings,
    verify,
  ]);

  // Can compare when both images are loaded
  const canCompare = Boolean(probeImage && galleryImage && !isLoading);

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-8 max-w-5xl">
        {/* Hero Section */}
        <div className="text-center mb-10">
          <h2 className="text-3xl font-bold tracking-tight text-foreground mb-3">
            Face Verification
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Upload two face images to compare and verify if they belong to the
            same person using TECH5&apos;s advanced biometric matching technology.
          </p>
        </div>

        {/* Main Content Card */}
        <Card className="p-6 md:p-8 mb-8">
          {/* Upload Section */}
          <div className="grid md:grid-cols-2 gap-6 mb-8">
            <ImageUpload
              label="Probe Image"
              onImageChange={handleProbeChange}
            />
            <ImageUpload
              label="Gallery Image"
              onImageChange={handleGalleryChange}
            />
          </div>

          {/* Compare Button */}
          <div className="flex justify-center mb-8">
            <CompareButton
              onClick={handleCompare}
              disabled={!canCompare}
              isLoading={isLoading}
            />
          </div>

          {/* Results */}
          {(result || error) && (
            <div className="border-t pt-6">
              {error ? (
                <ResultsCard
                  probeImage={probeImage || ""}
                  galleryImage={galleryImage || ""}
                  faceScore={0}
                  fusedScore={0}
                  threshold={settings.faceThreshold}
                  isMatch={false}
                  error={error}
                />
              ) : result ? (
                <ResultsCard
                  probeImage={probeImage || ""}
                  galleryImage={galleryImage || ""}
                  faceScore={result.faceScore}
                  fusedScore={result.fusedScore}
                  threshold={result.threshold}
                  isMatch={result.isMatch}
                />
              ) : null}
            </div>
          )}
        </Card>
      </main>

    </div>
  );
}
