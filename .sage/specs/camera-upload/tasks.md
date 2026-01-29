# Implementation Tasks: Camera Upload Support

## Overview

This document outlines the implementation tasks for the Camera Upload feature based on the approved design. The feature adds camera capture capability to the existing `ImageUpload` component, allowing users to either upload an image file or capture a photo directly using their device's camera.

**Total Tasks:** 8
**Estimated Complexity:** Medium
**Total Waves:** 5 (for parallel execution)
**Checkpoints:** 2 (user interaction points)

## Wave Execution Plan

| Wave | Tasks | Can Parallelize | Checkpoints |
|------|-------|-----------------|-------------|
| 1 | Task 1 | N/A | None |
| 2 | Task 2 | N/A | None |
| 3 | Task 3, Task 4 | Yes | None |
| 4 | Task 5, Task 6 | Yes | verify (Task 6) |
| 5 | Task 7, Task 8 | Yes | verify (Task 7) |

## Task Dependencies

```mermaid
graph LR
    subgraph Wave1[Wave 1]
        T1[Task 1: Types]
    end
    subgraph Wave2[Wave 2]
        T2[Task 2: useCamera Hook]
    end
    subgraph Wave3[Wave 3]
        T3[Task 3: Hook Tests]
        T4[Task 4: Camera Modal UI]
    end
    subgraph Wave4[Wave 4]
        T5[Task 5: ImageUpload Integration]
        T6[Task 6: Component Tests]
    end
    subgraph Wave5[Wave 5]
        T7[Task 7: Accessibility]
        T8[Task 8: E2E Tests]
    end
    T1 --> T2
    T2 --> T3
    T2 --> T4
    T3 --> T5
    T4 --> T5
    T5 --> T6
    T5 --> T7
    T6 --> T8
    T7 --> T8
```

## Implementation Tracks

### Track A: Hook Layer (Tasks 1-3)
Core camera functionality hook with tests.

### Track B: UI Layer (Tasks 4-6)
Camera modal UI and ImageUpload integration.

### Track C: Quality (Tasks 7-8)
Accessibility and E2E testing.

---

## Tasks

### Phase 1: Foundation

- [ ] **Task 1:** Define TypeScript types for camera hook
  - **Wave:** 1
  - **Requirement Links:** Infrastructure, Design - TypeScript Types
  - **Depends On:** None
  - **Files to Create:**
    - `src/hooks/use-camera.ts` - Type definitions only (hook shell)
  - **Implementation Steps:**
    1. Create `src/hooks/use-camera.ts` file
    2. Define `UseCameraOptions` interface
    3. Define `UseCameraReturn` interface
    4. Define `CameraState` type for UI rendering
    5. Export empty hook function with correct return type signature
  - **Acceptance Criteria:**
    - [ ] All types from design.md are defined
    - [ ] Type compilation passes (`tsc --noEmit`)
    - [ ] Hook exports correct interface (returns placeholder values)
  - **Tests Required:**
    - [ ] Type compilation passes

---

### Phase 2: Core Hook Implementation

- [ ] **Task 2:** Implement useCamera hook core logic
  - **Wave:** 2
  - **Requirement Links:** US-1, US-3, US-4, US-5, AC-1.1-1.7, AC-3.1-3.5, AC-5.1-5.3, NFR-1, NFR-2, NFR-3, NFR-5
  - **Depends On:** Task 1
  - **Files to Modify:**
    - `src/hooks/use-camera.ts` - Full implementation
  - **Implementation Steps:**
    1. Implement `isSupported` detection (check for `getUserMedia` API)
    2. Implement `startCamera` function:
       - Request camera with `facingMode: "user"`
       - Attach stream to video element via ref
       - Handle permission errors with user-friendly messages
       - Set loading and active states
    3. Implement `stopCamera` function:
       - Stop all media tracks
       - Clear video srcObject
       - Reset state
    4. Implement `capture` function:
       - Create canvas from video dimensions
       - Mirror image for front camera
       - Convert to base64 JPEG (0.9 quality)
    5. Implement `retake` function (clear captured image)
    6. Implement `acceptPhoto` function (return image and cleanup)
    7. Add cleanup on unmount (useEffect cleanup)
  - **Acceptance Criteria:**
    - [ ] Camera stream starts when `startCamera` called
    - [ ] Camera stream stops when `stopCamera` called
    - [ ] Photo capture creates valid base64 image
    - [ ] Error handling for permission denied works
    - [ ] Error handling for no camera found works
    - [ ] Stream properly released on unmount
    - [ ] Image is mirrored for selfie-style photos
  - **Tests Required:**
    - [ ] See Task 3 (TDD - tests written after implementation for hook)

---

### Phase 3: Hook Testing & Camera Modal

- [ ] **Task 3:** Write unit tests for useCamera hook
  - **Wave:** 3
  - **Requirement Links:** US-1, US-3, US-4, US-5, AC-1.1-1.7, NFR-3, NFR-5
  - **Depends On:** Task 2
  - **Files to Create:**
    - `src/hooks/use-camera.test.ts` - Hook unit tests
  - **Implementation Steps:**
    1. Set up mock for `navigator.mediaDevices.getUserMedia`
    2. Set up mock for `MediaStream` and tracks
    3. Write tests for `isSupported`:
       - Returns true when getUserMedia available
       - Returns false when getUserMedia unavailable
    4. Write tests for `startCamera`:
       - Requests camera with facingMode user
       - Sets isActive true on success
       - Sets isLoading during camera start
       - Sets error on permission denied
       - Sets error when no camera found
    5. Write tests for `stopCamera`:
       - Stops all media tracks
       - Clears video srcObject
       - Resets state
    6. Write tests for `capture`:
       - Does nothing when not active
       - Creates base64 image from video frame (mock canvas)
    7. Write tests for `retake`:
       - Clears captured image
    8. Write tests for `acceptPhoto`:
       - Returns captured image
       - Stops camera
    9. Write tests for cleanup:
       - Stops stream on unmount
  - **Acceptance Criteria:**
    - [ ] All hook methods have unit tests
    - [ ] Error cases are tested
    - [ ] Cleanup behavior is tested
    - [ ] Test coverage >= 80% for hook
  - **Tests Required:**
    - [ ] All tests listed above pass

---

- [ ] **Task 4:** Implement camera modal UI structure
  - **Wave:** 3
  - **Requirement Links:** US-3, AC-3.1-3.8
  - **Depends On:** Task 2
  - **Files to Modify:**
    - `src/components/image-upload.tsx` - Add camera modal JSX (not wired up yet)
  - **Implementation Steps:**
    1. Add state for camera modal open/closed: `const [isCameraOpen, setIsCameraOpen] = useState(false)`
    2. Add camera modal JSX structure (conditionally rendered):
       - Full-screen overlay (`fixed inset-0 z-50 bg-black`)
       - Header with title and close button (X icon)
       - Video preview area (centered, maintains aspect ratio)
       - Captured image display area (when photo taken)
       - Control buttons area:
         - Capture button (circular, white border)
         - Retake button (when photo captured)
         - Use Photo button (when photo captured)
    3. Add error state display within modal
    4. Add video element with required attributes: `autoPlay`, `playsInline`, `muted`
    5. Style all elements with Tailwind classes matching design.md
  - **Acceptance Criteria:**
    - [ ] Camera modal renders when `isCameraOpen` is true
    - [ ] Modal has proper full-screen styling
    - [ ] Video element has correct attributes for mobile
    - [ ] All buttons are present and styled
    - [ ] Error display area exists
  - **Tests Required:**
    - [ ] See Task 6 (component tests)

---

### Phase 4: Integration

- [ ] **Task 5:** Integrate useCamera hook with ImageUpload component
  - **Wave:** 4
  - **Requirement Links:** US-1, US-2, US-3, US-4, AC-1.1-1.7, AC-2.1-2.4, AC-3.1-3.5, AC-5.1-5.3
  - **Depends On:** Task 3, Task 4
  - **Files to Modify:**
    - `src/components/image-upload.tsx` - Wire up hook and handlers
  - **Implementation Steps:**
    1. Import `useCamera` hook
    2. Initialize hook in component: `const { isSupported, isActive, isLoading, capturedImage, error, videoRef, startCamera, stopCamera, capture, retake, acceptPhoto } = useCamera()`
    3. Add camera button to empty state (only when `isSupported`):
       - Position next to existing upload prompt
       - Use Camera icon from lucide-react
       - Style as secondary option
    4. Wire up camera button click:
       - Set `isCameraOpen(true)`
       - Call `startCamera()`
    5. Wire up modal close button:
       - Call `stopCamera()`
       - Set `isCameraOpen(false)`
    6. Wire up capture button:
       - Call `capture()`
    7. Wire up retake button:
       - Call `retake()`
    8. Wire up "Use Photo" button:
       - Call `acceptPhoto()` to get image
       - Call `onImageChange(image)`
       - Set `isCameraOpen(false)`
    9. Handle `isLoading` state in modal (show spinner)
    10. Display `error` in modal when present
    11. Test manually: camera opens, captures, closes properly
  - **Acceptance Criteria:**
    - [ ] Camera button appears when camera supported
    - [ ] Camera button hidden when camera not supported
    - [ ] Clicking camera button opens modal and starts camera
    - [ ] Video preview displays when camera active
    - [ ] Capture button takes photo
    - [ ] Captured photo displays for review
    - [ ] Retake returns to video preview
    - [ ] Use Photo sets image and closes modal
    - [ ] Close button stops camera and closes modal
    - [ ] Error messages display correctly
    - [ ] Loading state displays during camera initialization
  - **Tests Required:**
    - [ ] See Task 6 (component tests)

---

- [ ] **Task 6:** Write component integration tests
  - **Wave:** 4
  - **Requirement Links:** US-1, US-2, US-3, US-4, US-5, all AC
  - **Depends On:** Task 5
  - **Checkpoint:** verify
  - **Checkpoint Prompt:** "Please manually test the camera feature on your device: 1) Click camera button, 2) Grant permission, 3) Capture photo, 4) Use Photo. Confirm it works correctly."
  - **Files to Create:**
    - `src/components/image-upload.test.tsx` - Component tests
  - **Implementation Steps:**
    1. Set up test file with React Testing Library
    2. Set up mocks for `useCamera` hook (mock the module)
    3. Write tests for camera availability:
       - Shows camera button when camera is supported
       - Hides camera button when camera not supported
    4. Write tests for camera modal:
       - Opens modal when camera button clicked
       - Closes modal when X clicked
       - Shows video preview when camera active
       - Shows captured image after capture
       - Calls onImageChange when Use Photo clicked
    5. Write tests for error handling:
       - Shows error message in modal when error occurs
    6. Write tests for method switching:
       - Can still use file upload when camera available
       - File upload works when camera not supported
    7. Run tests and verify all pass
  - **Acceptance Criteria:**
    - [ ] Camera button visibility tests pass
    - [ ] Modal open/close tests pass
    - [ ] Capture flow tests pass
    - [ ] Error display tests pass
    - [ ] Test coverage >= 80% for component
  - **Tests Required:**
    - [ ] All tests listed above pass

---

### Phase 5: Quality & Polish

- [ ] **Task 7:** Implement accessibility features
  - **Wave:** 5
  - **Requirement Links:** NFR-6, NFR-7, NFR-8
  - **Depends On:** Task 5
  - **Checkpoint:** verify
  - **Checkpoint Prompt:** "Please test keyboard navigation: 1) Tab to camera button, 2) Press Enter to open, 3) Tab through modal controls, 4) Press Escape to close. Confirm all controls are keyboard accessible."
  - **Files to Modify:**
    - `src/components/image-upload.tsx` - Add a11y attributes
  - **Implementation Steps:**
    1. Add `aria-label` to camera button: "Open camera to take photo"
    2. Add `aria-label` to capture button: "Capture photo"
    3. Add `aria-label` to retake button: "Retake photo"
    4. Add `aria-label` to close button: "Close camera"
    5. Add `role="dialog"` and `aria-modal="true"` to modal
    6. Add `aria-labelledby` pointing to modal title
    7. Implement focus trap in modal:
       - Focus first focusable element when modal opens
       - Trap Tab key within modal
       - Return focus to camera button when modal closes
    8. Add Escape key handler to close modal
    9. Add ARIA live region for status announcements:
       - "Starting camera..."
       - "Camera ready. Press space or enter to capture."
       - "Photo captured."
    10. Add `data-testid` attributes for E2E testing:
        - `data-testid="camera-button"` on camera button
        - `data-testid="capture-button"` on capture button
        - `data-testid="captured-image"` on captured image
        - `data-testid="camera-modal"` on modal
  - **Acceptance Criteria:**
    - [ ] All buttons have aria-labels
    - [ ] Modal has correct ARIA attributes
    - [ ] Focus is trapped in modal
    - [ ] Escape key closes modal
    - [ ] Screen reader announcements work
    - [ ] All controls keyboard accessible
  - **Tests Required:**
    - [ ] Add a11y tests to component test file (Task 6 file)

---

- [ ] **Task 8:** Write E2E tests for camera flow
  - **Wave:** 5
  - **Requirement Links:** All US, all AC, NFR-9, NFR-10
  - **Depends On:** Task 6, Task 7
  - **Files to Create:**
    - `e2e/camera-upload.spec.ts` - Playwright E2E tests
  - **Implementation Steps:**
    1. Set up Playwright test file
    2. Add beforeEach to grant camera permission: `await context.grantPermissions(["camera"])`
    3. Write test: can open camera modal
       - Click camera button
       - Verify video element visible
    4. Write test: can capture photo and use it
       - Open camera
       - Click capture
       - Verify captured image visible
       - Click Use Photo
       - Verify image appears in upload zone
    5. Write test: can retake photo
       - Open camera
       - Capture photo
       - Click Retake
       - Verify video preview returns
    6. Write test: can close without capturing
       - Open camera
       - Click close
       - Verify modal closes
       - Verify no image in upload zone
    7. Write test: handles permission denied gracefully
       - Clear permissions
       - Click camera button
       - Verify error message visible
    8. Write test: file upload still works
       - Upload file via input
       - Verify image appears
  - **Acceptance Criteria:**
    - [ ] All happy path E2E tests pass
    - [ ] Error handling E2E test passes
    - [ ] Tests run reliably (no flakiness)
  - **Tests Required:**
    - [ ] All E2E tests listed above pass

---

## Verification Checklist

Before marking implementation complete:

- [ ] All tasks completed
- [ ] All unit tests passing (`npm run test`)
- [ ] All component tests passing
- [ ] All E2E tests passing (if Playwright configured)
- [ ] Test coverage >= 80%
- [ ] No TypeScript errors (`tsc --noEmit`)
- [ ] No ESLint errors (`npm run lint`)
- [ ] Manual testing on desktop browser
- [ ] Manual testing on mobile browser (if available)
- [ ] Camera stream properly released when closing
- [ ] No console.log statements in production code

## Requirements Traceability Matrix

| Requirement | Task(s) |
|-------------|---------|
| US-1 (Camera Capture) | Tasks 2, 5 |
| US-2 (Method Selection) | Tasks 4, 5 |
| US-3 (Camera Preview) | Tasks 2, 4, 5 |
| US-4 (Retake Photo) | Tasks 2, 5 |
| US-5 (Graceful Fallback) | Tasks 2, 5 |
| AC-1.1 (Request permission) | Task 2 |
| AC-1.2 (Live preview) | Tasks 2, 4 |
| AC-1.3 (Capture snapshot) | Task 2 |
| AC-1.4 (Display captured) | Tasks 4, 5 |
| AC-1.5 (Permission denied error) | Tasks 2, 3 |
| AC-1.6 (No camera - hide option) | Tasks 2, 5 |
| AC-1.7 (Stream failed error) | Tasks 2, 3 |
| AC-2.1 (Show both options) | Tasks 4, 5 |
| AC-2.2 (File picker) | Task 5 (existing) |
| AC-2.3 (Camera modal) | Tasks 4, 5 |
| AC-2.4 (Clear on switch) | Task 5 |
| AC-3.1 (Live preview) | Tasks 2, 4 |
| AC-3.2 (Convert frame) | Task 2 |
| AC-3.3 (Retake/Use buttons) | Tasks 4, 5 |
| AC-3.4 (Retake returns to preview) | Tasks 2, 5 |
| AC-3.5 (Use Photo sets image) | Task 5 |
| AC-3.6 (Capture button visible) | Task 4 |
| AC-3.7 (Aspect ratio) | Task 4 |
| AC-3.8 (Closable) | Tasks 4, 5 |
| AC-4.1 (Mobile native camera) | Task 2 |
| AC-4.2 (Front camera default) | Task 2 |
| AC-4.3 (Orientation support) | Task 4 |
| AC-5.1 (Hide if no getUserMedia) | Tasks 2, 5 |
| AC-5.2 (Fallback to upload) | Task 5 |
| AC-5.3 (Show upload only) | Tasks 2, 5 |
| NFR-1 (Preview within 2s) | Task 2 |
| NFR-2 (Capture within 500ms) | Task 2 |
| NFR-3 (Resource cleanup) | Tasks 2, 3 |
| NFR-4 (User action only) | Task 5 |
| NFR-5 (Stream stopped) | Tasks 2, 3 |
| NFR-6 (Keyboard accessible) | Task 7 |
| NFR-7 (Screen reader) | Task 7 |
| NFR-8 (ARIA labels) | Task 7 |
| NFR-9 (Browser support) | Task 8 |
| NFR-10 (Mobile browser) | Task 8 |

## File Changes Summary

| File | Action | Task |
|------|--------|------|
| `src/hooks/use-camera.ts` | Create | Tasks 1, 2 |
| `src/hooks/use-camera.test.ts` | Create | Task 3 |
| `src/components/image-upload.tsx` | Modify | Tasks 4, 5, 7 |
| `src/components/image-upload.test.tsx` | Create | Task 6 |
| `e2e/camera-upload.spec.ts` | Create | Task 8 |

---

**Status:** READY FOR REVIEW
**Author:** Sage Tasks Agent
**Date:** 2026-01-29

---

**APPROVAL REQUIRED**

Please review the tasks above.

- Type `approve` to begin implementation
- Type `revise: [your feedback]` for changes
- Type `question: [your question]` for clarification

Implementation will not begin until tasks are approved.
