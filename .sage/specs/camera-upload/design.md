# Design: Camera Upload Support

## Overview

This design adds camera capture capability to the existing `ImageUpload` component, allowing users to either upload an image file or capture a photo directly using their device's camera. The implementation follows a minimal, non-intrusive approach that integrates seamlessly with the existing codebase.

### Key Architectural Decisions

1. **New `useCamera` hook** - Encapsulates all camera logic (stream management, capture, permissions) following the existing hook pattern (`useImageUpload`)
2. **Modify existing `ImageUpload` component** - Add camera option rather than creating a new component, maintaining a single source of truth for image input
3. **Modal-based camera view** - Use a full-screen modal for camera preview to maximize viewfinder space, especially important on mobile
4. **Graceful degradation** - Camera option only appears when browser supports `getUserMedia` API

### Trade-offs Considered

| Decision | Alternative | Rationale |
|----------|-------------|-----------|
| Full-screen modal | Inline camera view | Better mobile UX, more space for preview |
| Single `useCamera` hook | Split into multiple hooks | Simpler API, camera logic is cohesive |
| Custom modal | shadcn Dialog | Need full-screen support, simpler implementation |
| Front camera default | Back camera | Face verification use case requires selfie-style photos |

## Architecture

### System Context

The camera feature integrates at the component level, with no backend changes required. The captured image follows the same flow as uploaded images (base64 data URL to ABIS API).

```
User
  |
  v
ImageUpload Component (modified)
  |
  +-- useImageUpload (existing) -- handles file uploads
  |
  +-- useCamera (new) -- handles camera capture
        |
        v
    Browser getUserMedia API
        |
        v
    Camera Stream --> Canvas --> Base64 Image
                                      |
                                      v
                              ABIS Face Compare API
```

### Component Diagram

```mermaid
graph TD
    subgraph "ImageUpload Component"
        A[Upload Zone] --> B{User Choice}
        B -->|File| C[File Input]
        B -->|Camera| D[Camera Modal]

        C --> E[useImageUpload Hook]
        D --> F[useCamera Hook]

        E --> G[Base64 Image]
        F --> G
    end

    subgraph "Camera Modal"
        D --> H[Video Preview]
        D --> I[Capture Button]
        D --> J[Review State]
        J --> K[Retake Button]
        J --> L[Use Photo Button]
    end

    subgraph "useCamera Hook"
        F --> M[Stream Management]
        F --> N[Permission Handling]
        F --> O[Capture Logic]
        F --> P[Error State]
    end

    G --> Q[Parent Component]
```

### Data Flow

**Camera Capture Flow:**
```
User clicks "Use Camera"
    --> useCamera.startCamera()
    --> getUserMedia({ video: { facingMode: "user" } })
    --> Stream attached to <video> element
    --> User positions face
    --> User clicks capture
    --> useCamera.capture()
    --> Canvas draws video frame
    --> Canvas.toDataURL() --> base64 string
    --> User reviews captured image
    --> User clicks "Use Photo"
    --> Base64 passed to parent via onImageChange
    --> Stream stopped, modal closed
```

## Components and Interfaces

### Component 1: ImageUpload (Modified)

**Responsibility:** Single image input component supporting both file upload and camera capture

**Location:** `src/components/image-upload.tsx`

**Changes Required:**
- Add camera button to empty state
- Add camera modal with preview/capture/review states
- Integrate with new `useCamera` hook
- Handle camera availability detection

**Updated Props Interface:**
```typescript
interface ImageUploadProps {
  label: string;
  onImageChange: (image: string | null) => void;
  className?: string;
  // No new props needed - camera support is automatic when available
}
```

**Internal State Additions:**
```typescript
// New state for camera modal
const [isCameraOpen, setIsCameraOpen] = useState(false);

// From useCamera hook
const {
  isSupported,      // boolean - can we show camera option?
  isActive,         // boolean - is stream active?
  capturedImage,    // string | null - captured photo
  error,            // string | null - error message
  videoRef,         // RefObject<HTMLVideoElement>
  startCamera,      // () => Promise<void>
  stopCamera,       // () => void
  capture,          // () => void
  retake,           // () => void
  acceptPhoto,      // () => string - returns base64 and resets
} = useCamera();
```

### Component 2: CameraModal (New - Internal to ImageUpload)

**Responsibility:** Full-screen camera viewfinder with capture controls

**Location:** Implemented inline within `src/components/image-upload.tsx` (not a separate file)

**States:**
1. **Preview** - Live video feed with capture button
2. **Review** - Captured image with Retake/Use Photo buttons
3. **Error** - Error message with close button

**UI Structure:**
```tsx
<div className="fixed inset-0 z-50 bg-black">
  {/* Header with close button */}
  <div className="absolute top-0 inset-x-0 p-4 flex justify-between">
    <span className="text-white font-medium">Take Photo</span>
    <button onClick={handleClose}>
      <X className="h-6 w-6 text-white" />
    </button>
  </div>

  {/* Video/Image preview area */}
  <div className="flex items-center justify-center h-full">
    {capturedImage ? (
      <img src={capturedImage} className="max-h-full max-w-full object-contain" />
    ) : (
      <video ref={videoRef} autoPlay playsInline muted className="max-h-full max-w-full" />
    )}
  </div>

  {/* Controls */}
  <div className="absolute bottom-0 inset-x-0 p-6 flex justify-center gap-4">
    {capturedImage ? (
      <>
        <Button variant="outline" onClick={retake}>Retake</Button>
        <Button onClick={handleUsePhoto}>Use Photo</Button>
      </>
    ) : (
      <button
        onClick={capture}
        className="h-16 w-16 rounded-full border-4 border-white bg-white/20"
        aria-label="Capture photo"
      />
    )}
  </div>
</div>
```

### Hook 1: useCamera (New)

**Responsibility:** Manage camera stream, capture photos, handle permissions

**Location:** `src/hooks/use-camera.ts`

**Public Interface:**
```typescript
interface UseCameraOptions {
  facingMode?: "user" | "environment";
}

interface UseCameraReturn {
  // State
  isSupported: boolean;         // Browser supports getUserMedia
  isActive: boolean;            // Camera stream is active
  isLoading: boolean;           // Starting camera
  capturedImage: string | null; // Captured photo as base64
  error: string | null;         // Error message

  // Refs
  videoRef: React.RefObject<HTMLVideoElement>;

  // Actions
  startCamera: () => Promise<void>;
  stopCamera: () => void;
  capture: () => void;
  retake: () => void;
  acceptPhoto: () => string | null; // Returns image and clears state
}

function useCamera(options?: UseCameraOptions): UseCameraReturn;
```

**Internal Implementation Details:**

```typescript
export function useCamera(options: UseCameraOptions = {}): UseCameraReturn {
  const { facingMode = "user" } = options;

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [isSupported] = useState(() => {
    if (typeof window === "undefined") return false;
    return !!(navigator.mediaDevices?.getUserMedia);
  });

  const [isActive, setIsActive] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const startCamera = useCallback(async () => {
    if (!isSupported) {
      setError("Camera not supported in this browser");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode },
        audio: false,
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      setIsActive(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";

      if (message.includes("Permission denied") || message.includes("NotAllowed")) {
        setError("Camera access denied. Please enable camera permissions or upload an image instead.");
      } else if (message.includes("NotFound") || message.includes("DevicesNotFound")) {
        setError("No camera found on this device.");
      } else {
        setError("Unable to access camera. Please try again or upload an image.");
      }
    } finally {
      setIsLoading(false);
    }
  }, [isSupported, facingMode]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsActive(false);
    setCapturedImage(null);
    setError(null);
  }, []);

  const capture = useCallback(() => {
    if (!videoRef.current || !isActive) return;

    const video = videoRef.current;

    // Create canvas if not exists
    if (!canvasRef.current) {
      canvasRef.current = document.createElement("canvas");
    }

    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setError("Failed to capture photo");
      return;
    }

    // Mirror image for front camera (more natural selfie experience)
    if (facingMode === "user") {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }

    ctx.drawImage(video, 0, 0);

    const base64 = canvas.toDataURL("image/jpeg", 0.9);
    setCapturedImage(base64);
  }, [isActive, facingMode]);

  const retake = useCallback(() => {
    setCapturedImage(null);
  }, []);

  const acceptPhoto = useCallback(() => {
    const image = capturedImage;
    stopCamera();
    return image;
  }, [capturedImage, stopCamera]);

  return {
    isSupported,
    isActive,
    isLoading,
    capturedImage,
    error,
    videoRef,
    startCamera,
    stopCamera,
    capture,
    retake,
    acceptPhoto,
  };
}
```

**Dependencies:**
- None (uses only React and browser APIs)

## Data Models

No database changes required. The camera feature outputs the same base64 data URL format already used by the file upload flow.

### TypeScript Types

```typescript
// Camera states for UI rendering
type CameraState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "preview" }
  | { status: "captured"; image: string }
  | { status: "error"; message: string };

// Hook options
interface UseCameraOptions {
  facingMode?: "user" | "environment";
}

// Hook return type
interface UseCameraReturn {
  isSupported: boolean;
  isActive: boolean;
  isLoading: boolean;
  capturedImage: string | null;
  error: string | null;
  videoRef: React.RefObject<HTMLVideoElement>;
  startCamera: () => Promise<void>;
  stopCamera: () => void;
  capture: () => void;
  retake: () => void;
  acceptPhoto: () => string | null;
}
```

## Sequence Diagrams

### Primary Flow: Capture Photo Successfully

```mermaid
sequenceDiagram
    participant U as User
    participant IU as ImageUpload
    participant UC as useCamera
    participant B as Browser API

    U->>IU: Click "Use Camera"
    IU->>IU: setIsCameraOpen(true)
    IU->>UC: startCamera()
    UC->>B: getUserMedia({ video: { facingMode: "user" } })
    B-->>UC: MediaStream
    UC->>UC: Attach stream to video element
    UC-->>IU: isActive = true
    IU-->>U: Show video preview

    U->>IU: Click capture button
    IU->>UC: capture()
    UC->>UC: Draw video frame to canvas
    UC->>UC: canvas.toDataURL()
    UC-->>IU: capturedImage = base64
    IU-->>U: Show captured image with Retake/Use Photo

    U->>IU: Click "Use Photo"
    IU->>UC: acceptPhoto()
    UC->>UC: Stop stream, return image
    UC-->>IU: base64 image
    IU->>IU: setIsCameraOpen(false)
    IU->>IU: Call onImageChange(base64)
    IU-->>U: Show image in upload zone
```

### Error Flow: Permission Denied

```mermaid
sequenceDiagram
    participant U as User
    participant IU as ImageUpload
    participant UC as useCamera
    participant B as Browser API

    U->>IU: Click "Use Camera"
    IU->>IU: setIsCameraOpen(true)
    IU->>UC: startCamera()
    UC->>B: getUserMedia({ video })
    B--xUC: NotAllowedError (permission denied)
    UC->>UC: setError("Camera access denied...")
    UC-->>IU: error = "Camera access denied..."
    IU-->>U: Show error message with close button

    U->>IU: Click close
    IU->>UC: stopCamera()
    IU->>IU: setIsCameraOpen(false)
    IU-->>U: Return to upload options
```

### Flow: Retake Photo

```mermaid
sequenceDiagram
    participant U as User
    participant IU as ImageUpload
    participant UC as useCamera

    Note over U,UC: After photo captured...

    U->>IU: Click "Retake"
    IU->>UC: retake()
    UC->>UC: setCapturedImage(null)
    UC-->>IU: capturedImage = null
    IU-->>U: Show video preview again
```

### Flow: Close Without Capturing

```mermaid
sequenceDiagram
    participant U as User
    participant IU as ImageUpload
    participant UC as useCamera

    Note over U,UC: Camera preview showing...

    U->>IU: Click X (close)
    IU->>UC: stopCamera()
    UC->>UC: Stop all tracks
    UC->>UC: Clear state
    IU->>IU: setIsCameraOpen(false)
    IU-->>U: Return to upload options
```

## Error Handling Strategy

### Error Categories

| Category | Trigger | User Message | Recovery |
|----------|---------|--------------|----------|
| Permission Denied | User denies camera permission | "Camera access denied. Please enable camera permissions or upload an image instead." | Close modal, use file upload |
| No Camera | Device has no camera | Camera option hidden | N/A - graceful degradation |
| Camera Not Found | getUserMedia returns NotFoundError | "No camera found on this device." | Close modal, use file upload |
| Stream Failed | Other getUserMedia errors | "Unable to access camera. Please try again or upload an image." | Retry or close modal |
| Capture Failed | Canvas context unavailable | "Failed to capture photo. Please try again." | Retry capture |
| Browser Unsupported | No getUserMedia API | Camera option hidden | N/A - graceful degradation |

### Error Display

Errors are displayed within the camera modal with a clear message and close button:

```tsx
{error && (
  <div className="flex flex-col items-center justify-center h-full p-6 text-center">
    <div className="rounded-full bg-destructive/10 p-4 mb-4">
      <AlertCircle className="h-8 w-8 text-destructive" />
    </div>
    <p className="text-white mb-4">{error}</p>
    <Button variant="outline" onClick={handleClose}>
      Close
    </Button>
  </div>
)}
```

### Resource Cleanup

Stream cleanup is critical to prevent resource leaks:

1. **On unmount:** useEffect cleanup stops all tracks
2. **On modal close:** stopCamera() called explicitly
3. **On accept photo:** stopCamera() called before returning image
4. **On component unmount:** Parent unmount triggers cleanup

```typescript
// In useCamera hook
useEffect(() => {
  return () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
  };
}, []);
```

## Testing Strategy

### Unit Tests

**Coverage Target:** 80%+

**Test Files:**
- `src/hooks/use-camera.test.ts` - Hook logic
- `src/components/image-upload.test.tsx` - Component integration

**useCamera Hook Tests:**

```typescript
describe("useCamera", () => {
  describe("isSupported", () => {
    it("returns true when getUserMedia is available");
    it("returns false when getUserMedia is unavailable");
  });

  describe("startCamera", () => {
    it("requests camera with facingMode user by default");
    it("sets isActive true on success");
    it("sets error on permission denied");
    it("sets error when no camera found");
    it("sets isLoading during camera start");
  });

  describe("stopCamera", () => {
    it("stops all media tracks");
    it("clears video srcObject");
    it("resets state");
  });

  describe("capture", () => {
    it("creates base64 image from video frame");
    it("mirrors image for front camera");
    it("does nothing when not active");
  });

  describe("retake", () => {
    it("clears captured image");
  });

  describe("acceptPhoto", () => {
    it("returns captured image");
    it("stops camera");
  });

  describe("cleanup", () => {
    it("stops stream on unmount");
  });
});
```

**ImageUpload Component Tests:**

```typescript
describe("ImageUpload with camera", () => {
  describe("camera availability", () => {
    it("shows camera button when camera is supported");
    it("hides camera button when camera not supported");
  });

  describe("camera modal", () => {
    it("opens modal when camera button clicked");
    it("closes modal when X clicked");
    it("closes modal when backdrop clicked");
    it("shows video preview when camera active");
    it("shows captured image after capture");
    it("calls onImageChange when Use Photo clicked");
  });

  describe("accessibility", () => {
    it("capture button has aria-label");
    it("modal traps focus");
    it("Escape key closes modal");
  });
});
```

**Mock Strategy:**

```typescript
// Mock getUserMedia
const mockGetUserMedia = jest.fn();
Object.defineProperty(navigator, "mediaDevices", {
  value: { getUserMedia: mockGetUserMedia },
});

// Mock MediaStream
const mockTrack = { stop: jest.fn() };
const mockStream = { getTracks: () => [mockTrack] };

// Mock successful camera access
mockGetUserMedia.mockResolvedValue(mockStream);

// Mock permission denied
mockGetUserMedia.mockRejectedValue(new DOMException("Permission denied", "NotAllowedError"));
```

### Integration Tests

**Test File:** `src/components/image-upload.integration.test.tsx`

**Scenarios:**
1. Full flow: Open camera -> capture -> use photo -> verify image appears
2. Full flow: Open camera -> capture -> retake -> capture -> use photo
3. Error recovery: Permission denied -> close -> file upload works
4. State cleanup: Close without capturing -> state properly reset

### E2E Tests (Playwright)

**Test File:** `e2e/camera-upload.spec.ts`

**Note:** E2E camera testing requires browser permission mocking

```typescript
describe("Camera Upload", () => {
  beforeEach(async ({ context }) => {
    // Grant camera permission
    await context.grantPermissions(["camera"]);
  });

  it("can capture photo and submit for verification", async ({ page }) => {
    await page.goto("/");
    await page.click('[data-testid="camera-button"]');
    await expect(page.locator("video")).toBeVisible();
    await page.click('[data-testid="capture-button"]');
    await expect(page.locator('[data-testid="captured-image"]')).toBeVisible();
    await page.click('text=Use Photo');
    await expect(page.locator('[data-testid="upload-preview"]')).toBeVisible();
  });

  it("handles permission denied gracefully", async ({ page, context }) => {
    await context.clearPermissions();
    await page.goto("/");
    await page.click('[data-testid="camera-button"]');
    await expect(page.locator("text=Camera access denied")).toBeVisible();
  });
});
```

## Browser Compatibility

### API Support Matrix

| Browser | getUserMedia | facingMode | Notes |
|---------|--------------|------------|-------|
| Chrome 53+ | Yes | Yes | Full support |
| Firefox 36+ | Yes | Yes | Full support |
| Safari 11+ | Yes | Yes | Requires HTTPS |
| Edge 12+ | Yes | Yes | Full support |
| iOS Safari 11+ | Yes | Yes | Requires HTTPS, user gesture |
| Android Chrome | Yes | Yes | Full support |

### Feature Detection

```typescript
const isSupported = typeof window !== "undefined"
  && !!navigator.mediaDevices?.getUserMedia;
```

### HTTPS Requirement

`getUserMedia` requires a secure context (HTTPS) in production. Development on `localhost` works without HTTPS.

### Mobile Considerations

1. **iOS Safari:** Requires user gesture to start camera
2. **Android:** May need to handle orientation changes
3. **Both:** `playsInline` attribute required on video element to prevent fullscreen

```tsx
<video
  ref={videoRef}
  autoPlay
  playsInline  // Critical for iOS
  muted        // Required for autoplay
/>
```

## Security Considerations

- [x] Camera access only requested on explicit user action (clicking camera button)
- [x] Camera stream stopped when not in use
- [x] No camera data persisted to storage
- [x] Camera stream properly released on component unmount
- [x] HTTPS required in production for getUserMedia

## Performance Considerations

- [x] Stream started only when modal opens
- [x] Stream stopped immediately on close
- [x] Single canvas element reused for captures
- [x] JPEG compression (0.9 quality) for reasonable file size
- [x] No unnecessary re-renders during video playback

## Accessibility Considerations

- [x] Camera button keyboard accessible
- [x] Capture button has aria-label
- [x] Modal traps focus when open
- [x] Escape key closes modal
- [x] Error messages clearly visible
- [x] Screen reader announcements for state changes

```tsx
// ARIA live region for status updates
<div role="status" aria-live="polite" className="sr-only">
  {isLoading && "Starting camera..."}
  {isActive && !capturedImage && "Camera ready. Press space or enter to capture."}
  {capturedImage && "Photo captured. Use Tab to navigate between Retake and Use Photo buttons."}
</div>
```

## Requirements Traceability

| Requirement | Design Component | Test Coverage |
|-------------|------------------|---------------|
| US-1, AC-1.1 | useCamera.startCamera | unit |
| US-1, AC-1.2 | useCamera video preview | unit, e2e |
| US-1, AC-1.3 | useCamera.capture | unit |
| US-1, AC-1.4 | CameraModal review state | unit, e2e |
| US-1, AC-1.5-7 | useCamera error handling | unit |
| US-2, AC-2.1 | ImageUpload button rendering | unit |
| US-2, AC-2.2-4 | ImageUpload method switching | unit, integration |
| US-3, AC-3.1-8 | CameraModal UI | unit, e2e |
| US-4, AC-3.3-4 | useCamera.retake | unit |
| US-5, AC-5.1-3 | isSupported check, error recovery | unit |
| NFR-1 | Performance - stream start | e2e |
| NFR-2 | Performance - capture speed | e2e |
| NFR-3 | useCamera cleanup | unit |
| NFR-4 | Camera on user action only | unit |
| NFR-5 | Stream cleanup | unit |
| NFR-6-8 | Accessibility implementation | unit |
| NFR-9-10 | Browser compatibility | e2e (multi-browser) |

## File Changes Summary

| File | Action | Description |
|------|--------|-------------|
| `src/hooks/use-camera.ts` | Create | New hook for camera management |
| `src/components/image-upload.tsx` | Modify | Add camera button and modal |

---

**Status:** READY FOR REVIEW
**Author:** Sage Design Agent
**Date:** 2026-01-29

---

**APPROVAL REQUIRED**

Please review the design above.

- Type `approve` to proceed to the Tasks phase
- Type `revise: [your feedback]` for changes
- Type `question: [your question]` for clarification

The Tasks phase will not begin until the design is approved.
