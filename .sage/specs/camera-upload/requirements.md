# Requirements: Camera Upload Support

## Introduction

This specification adds camera capture capability to the existing image upload component. Users will be able to either upload an image file from their device or capture a photo directly using their device's camera. This enhancement improves the user experience, especially on mobile devices where taking a photo is often more convenient than selecting from a gallery.

## User Stories

### US-1: Camera Capture Option
**As a** user on a device with a camera,
**I want** to capture a photo directly from the app,
**So that** I can quickly take a picture for face verification without leaving the app.

### US-2: Upload Method Selection
**As a** user,
**I want** to choose between uploading a file or using my camera,
**So that** I can use whichever method is most convenient for my situation.

### US-3: Camera Preview
**As a** user capturing a photo,
**I want** to see a live preview from my camera,
**So that** I can position myself correctly before taking the photo.

### US-4: Retake Photo
**As a** user who captured a photo,
**I want** to retake the photo if I'm not satisfied,
**So that** I can get a better image for verification.

### US-5: Graceful Fallback
**As a** user on a device without camera support,
**I want** the app to still work with file upload only,
**So that** I can still use the face verification feature.

## Acceptance Criteria

### Requirement 1: Camera Access (US-1, US-3)

#### Functional Criteria
1. WHEN a user clicks "Use Camera" THE SYSTEM SHALL request camera permission from the browser
2. WHEN camera permission is granted THE SYSTEM SHALL display a live video preview
3. WHEN a user clicks the capture button THE SYSTEM SHALL take a snapshot from the video stream
4. WHEN a photo is captured THE SYSTEM SHALL display the captured image for review

#### Error Handling
5. IF camera permission is denied THE SYSTEM SHALL display "Camera access denied. Please enable camera permissions or upload an image instead."
6. IF no camera is available THE SYSTEM SHALL hide the camera option and show file upload only
7. IF camera stream fails THE SYSTEM SHALL display "Unable to access camera. Please try again or upload an image."

### Requirement 2: Upload Method Selection (US-2)

#### Functional Criteria
1. WHEN the upload component loads THE SYSTEM SHALL display both "Upload Image" and "Use Camera" options (if camera available)
2. WHEN a user selects "Upload Image" THE SYSTEM SHALL open the file picker
3. WHEN a user selects "Use Camera" THE SYSTEM SHALL open the camera modal/view
4. WHEN switching between methods THE SYSTEM SHALL clear any previously selected/captured image

### Requirement 3: Camera Preview & Capture (US-3, US-4)

#### Functional Criteria
1. WHILE camera is active THE SYSTEM SHALL display a live video preview
2. WHEN a user captures a photo THE SYSTEM SHALL convert the video frame to an image
3. WHEN showing the captured image THE SYSTEM SHALL display "Retake" and "Use Photo" buttons
4. WHEN a user clicks "Retake" THE SYSTEM SHALL return to the live preview
5. WHEN a user clicks "Use Photo" THE SYSTEM SHALL set the captured image as the selected image and close the camera view

#### UI Requirements
6. The camera view SHALL include a visible capture button
7. The camera preview SHALL maintain aspect ratio
8. The camera view SHALL be closable without capturing

### Requirement 4: Mobile Support (US-1, US-2)

#### Functional Criteria
1. WHEN on a mobile device THE SYSTEM SHALL use the device's native camera capabilities
2. WHEN on mobile THE SYSTEM SHALL prefer the front-facing camera by default (for face photos)
3. WHEN camera is opened THE SYSTEM SHALL work in both portrait and landscape orientations

### Requirement 5: Graceful Degradation (US-5)

#### Functional Criteria
1. WHEN the browser does not support getUserMedia THE SYSTEM SHALL hide the camera option
2. WHEN camera access fails THE SYSTEM SHALL allow the user to continue with file upload
3. WHERE no camera is detected THE SYSTEM SHALL only show the file upload option

## Non-Functional Requirements

### Performance
- NFR-1: Camera preview SHALL start within 2 seconds of permission grant
- NFR-2: Photo capture SHALL complete within 500ms
- NFR-3: Camera stream SHALL be properly released when not in use to conserve resources

### Security
- NFR-4: Camera access SHALL only be requested when user explicitly clicks the camera option
- NFR-5: Camera stream SHALL be stopped when the component unmounts or camera view closes

### Accessibility
- NFR-6: Camera capture button SHALL be keyboard accessible
- NFR-7: Camera status (active/capturing) SHALL be announced to screen readers
- NFR-8: All camera controls SHALL have appropriate ARIA labels

### Browser Support
- NFR-9: Camera feature SHALL work on Chrome, Firefox, Safari, and Edge (latest 2 versions)
- NFR-10: Camera feature SHALL work on iOS Safari and Android Chrome

## Technical Notes

- Use `navigator.mediaDevices.getUserMedia()` API for camera access
- Use `<video>` element for live preview
- Use `<canvas>` to capture frame from video stream
- Convert canvas to base64 for consistency with existing image handling
- Consider using `facingMode: "user"` for front camera preference

## Out of Scope

- Video recording (only single frame capture)
- Camera switching (front/back) - use device default
- Filters or image effects
- Zoom controls
- Flash/torch control

## Open Questions

- [x] Should we prefer front or back camera? → Front camera (user-facing) for face verification
- [ ] Should we add a countdown before capture? (3, 2, 1...)

---

**REQUIREMENTS PHASE COMPLETE**

Please review the requirements above.

Commands:
- `approve` - Accept and proceed to Design phase
- `revise: [feedback]` - Request changes
- `add: [new requirement]` - Add more requirements
- `question: [question]` - Ask for clarification

Type your response to continue.
