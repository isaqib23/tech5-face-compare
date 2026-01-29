import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { ImageUpload } from "./image-upload";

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
const mockToDataURL = vi.fn(() => "data:image/jpeg;base64,mockCapturedImage");
const mockGetContext = vi.fn(() => ({
  drawImage: mockDrawImage,
  translate: mockTranslate,
  scale: mockScale,
}));

// Store original createElement
const originalCreateElement = document.createElement.bind(document);

describe("ImageUpload", () => {
  const mockOnImageChange = vi.fn();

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

    // Mock HTMLVideoElement.prototype.videoWidth and videoHeight
    Object.defineProperty(HTMLVideoElement.prototype, "videoWidth", {
      get: () => 640,
      configurable: true,
    });
    Object.defineProperty(HTMLVideoElement.prototype, "videoHeight", {
      get: () => 480,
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

  describe("basic rendering", () => {
    it("should render with label", () => {
      render(<ImageUpload label="Test Image" onImageChange={mockOnImageChange} />);

      expect(screen.getByText("Test Image")).toBeInTheDocument();
    });

    it("should show upload instructions when no image", () => {
      render(<ImageUpload label="Test Image" onImageChange={mockOnImageChange} />);

      expect(screen.getByText("Drag & drop or click")).toBeInTheDocument();
      expect(screen.getByText("JPEG, PNG up to 10MB")).toBeInTheDocument();
    });
  });

  describe("camera availability", () => {
    it("should show camera button when camera is supported", () => {
      render(<ImageUpload label="Test Image" onImageChange={mockOnImageChange} />);

      expect(screen.getByTestId("camera-button")).toBeInTheDocument();
      expect(screen.getByText("Use Camera")).toBeInTheDocument();
    });

    it("should hide camera button when camera is not supported", () => {
      // Remove mediaDevices
      Object.defineProperty(navigator, "mediaDevices", {
        value: undefined,
        writable: true,
        configurable: true,
      });

      render(<ImageUpload label="Test Image" onImageChange={mockOnImageChange} />);

      expect(screen.queryByTestId("camera-button")).not.toBeInTheDocument();
    });
  });

  describe("camera modal", () => {
    it("should open modal when camera button is clicked", async () => {
      const mockStream = createMockStream();
      mockGetUserMedia.mockResolvedValueOnce(mockStream);

      render(<ImageUpload label="Test Image" onImageChange={mockOnImageChange} />);

      const cameraButton = screen.getByTestId("camera-button");

      await act(async () => {
        fireEvent.click(cameraButton);
      });

      await waitFor(() => {
        expect(screen.getByRole("dialog")).toBeInTheDocument();
        expect(screen.getByText("Take Photo")).toBeInTheDocument();
      });
    });

    it("should close modal when X button is clicked", async () => {
      const mockStream = createMockStream();
      mockGetUserMedia.mockResolvedValueOnce(mockStream);

      render(<ImageUpload label="Test Image" onImageChange={mockOnImageChange} />);

      // Open modal
      await act(async () => {
        fireEvent.click(screen.getByTestId("camera-button"));
      });

      await waitFor(() => {
        expect(screen.getByRole("dialog")).toBeInTheDocument();
      });

      // Close modal
      await act(async () => {
        fireEvent.click(screen.getByLabelText("Close camera"));
      });

      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
    });

    it("should close modal when Escape key is pressed", async () => {
      const mockStream = createMockStream();
      mockGetUserMedia.mockResolvedValueOnce(mockStream);

      render(<ImageUpload label="Test Image" onImageChange={mockOnImageChange} />);

      // Open modal
      await act(async () => {
        fireEvent.click(screen.getByTestId("camera-button"));
      });

      await waitFor(() => {
        expect(screen.getByRole("dialog")).toBeInTheDocument();
      });

      // Press Escape
      await act(async () => {
        fireEvent.keyDown(document, { key: "Escape" });
      });

      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
    });

    it("should show loading state while starting camera", async () => {
      let resolveStream: (value: unknown) => void;
      const streamPromise = new Promise((resolve) => {
        resolveStream = resolve;
      });
      mockGetUserMedia.mockReturnValueOnce(streamPromise);

      render(<ImageUpload label="Test Image" onImageChange={mockOnImageChange} />);

      act(() => {
        fireEvent.click(screen.getByTestId("camera-button"));
      });

      await waitFor(() => {
        // Use getAllByText since the text appears in both the visible UI and aria live region
        const loadingTexts = screen.getAllByText("Starting camera...");
        expect(loadingTexts.length).toBeGreaterThan(0);
      });

      // Resolve to cleanup
      await act(async () => {
        resolveStream!(createMockStream());
        await streamPromise;
      });
    });

    it("should show error message when camera access is denied", async () => {
      const error = new Error("Permission denied");
      error.name = "NotAllowedError";
      mockGetUserMedia.mockRejectedValueOnce(error);

      render(<ImageUpload label="Test Image" onImageChange={mockOnImageChange} />);

      await act(async () => {
        fireEvent.click(screen.getByTestId("camera-button"));
      });

      await waitFor(() => {
        // Use getAllByText since the text appears in both the visible UI and aria live region
        const errorTexts = screen.getAllByText(/Camera access denied/);
        expect(errorTexts.length).toBeGreaterThan(0);
      });
    });

    it("should show capture button when camera is active", async () => {
      const mockStream = createMockStream();
      mockGetUserMedia.mockResolvedValueOnce(mockStream);

      render(<ImageUpload label="Test Image" onImageChange={mockOnImageChange} />);

      await act(async () => {
        fireEvent.click(screen.getByTestId("camera-button"));
      });

      await waitFor(() => {
        expect(screen.getByTestId("capture-button")).toBeInTheDocument();
      });
    });
  });

  describe("photo capture flow", () => {
    it("should capture photo and show review options", async () => {
      const mockStream = createMockStream();
      mockGetUserMedia.mockResolvedValueOnce(mockStream);

      render(<ImageUpload label="Test Image" onImageChange={mockOnImageChange} />);

      // Open camera
      await act(async () => {
        fireEvent.click(screen.getByTestId("camera-button"));
      });

      await waitFor(() => {
        expect(screen.getByTestId("capture-button")).toBeInTheDocument();
      });

      // Capture photo
      await act(async () => {
        fireEvent.click(screen.getByTestId("capture-button"));
      });

      await waitFor(() => {
        expect(screen.getByText("Retake")).toBeInTheDocument();
        expect(screen.getByText("Use Photo")).toBeInTheDocument();
      });
    });

    it("should return to preview when retake is clicked", async () => {
      const mockStream = createMockStream();
      mockGetUserMedia.mockResolvedValueOnce(mockStream);

      render(<ImageUpload label="Test Image" onImageChange={mockOnImageChange} />);

      // Open camera and capture
      await act(async () => {
        fireEvent.click(screen.getByTestId("camera-button"));
      });

      await waitFor(() => {
        expect(screen.getByTestId("capture-button")).toBeInTheDocument();
      });

      await act(async () => {
        fireEvent.click(screen.getByTestId("capture-button"));
      });

      await waitFor(() => {
        expect(screen.getByText("Retake")).toBeInTheDocument();
      });

      // Click retake
      await act(async () => {
        fireEvent.click(screen.getByText("Retake"));
      });

      await waitFor(() => {
        expect(screen.getByTestId("capture-button")).toBeInTheDocument();
        expect(screen.queryByText("Retake")).not.toBeInTheDocument();
      });
    });

    it("should use photo and close modal when Use Photo is clicked", async () => {
      const mockStream = createMockStream();
      mockGetUserMedia.mockResolvedValueOnce(mockStream);

      render(<ImageUpload label="Test Image" onImageChange={mockOnImageChange} />);

      // Open camera and capture
      await act(async () => {
        fireEvent.click(screen.getByTestId("camera-button"));
      });

      await waitFor(() => {
        expect(screen.getByTestId("capture-button")).toBeInTheDocument();
      });

      await act(async () => {
        fireEvent.click(screen.getByTestId("capture-button"));
      });

      await waitFor(() => {
        expect(screen.getByText("Use Photo")).toBeInTheDocument();
      });

      // Click Use Photo
      await act(async () => {
        fireEvent.click(screen.getByText("Use Photo"));
      });

      await waitFor(() => {
        // Modal should close
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        // onImageChange should be called
        expect(mockOnImageChange).toHaveBeenCalledWith("data:image/jpeg;base64,mockCapturedImage");
      });
    });
  });

  describe("accessibility", () => {
    it("should have accessible capture button", async () => {
      const mockStream = createMockStream();
      mockGetUserMedia.mockResolvedValueOnce(mockStream);

      render(<ImageUpload label="Test Image" onImageChange={mockOnImageChange} />);

      await act(async () => {
        fireEvent.click(screen.getByTestId("camera-button"));
      });

      await waitFor(() => {
        const captureButton = screen.getByTestId("capture-button");
        expect(captureButton).toHaveAttribute("aria-label", "Capture photo");
      });
    });

    it("should have accessible close button", async () => {
      const mockStream = createMockStream();
      mockGetUserMedia.mockResolvedValueOnce(mockStream);

      render(<ImageUpload label="Test Image" onImageChange={mockOnImageChange} />);

      await act(async () => {
        fireEvent.click(screen.getByTestId("camera-button"));
      });

      await waitFor(() => {
        expect(screen.getByLabelText("Close camera")).toBeInTheDocument();
      });
    });

    it("should have aria-modal and role dialog on modal", async () => {
      const mockStream = createMockStream();
      mockGetUserMedia.mockResolvedValueOnce(mockStream);

      render(<ImageUpload label="Test Image" onImageChange={mockOnImageChange} />);

      await act(async () => {
        fireEvent.click(screen.getByTestId("camera-button"));
      });

      await waitFor(() => {
        const dialog = screen.getByRole("dialog");
        expect(dialog).toHaveAttribute("aria-modal", "true");
        expect(dialog).toHaveAttribute("aria-label", "Camera capture");
      });
    });

    it("should have live region for status updates", async () => {
      const mockStream = createMockStream();
      mockGetUserMedia.mockResolvedValueOnce(mockStream);

      render(<ImageUpload label="Test Image" onImageChange={mockOnImageChange} />);

      await act(async () => {
        fireEvent.click(screen.getByTestId("camera-button"));
      });

      await waitFor(() => {
        const liveRegion = screen.getByRole("status");
        expect(liveRegion).toHaveAttribute("aria-live", "polite");
      });
    });
  });

  describe("state cleanup", () => {
    it("should stop camera stream when modal is closed", async () => {
      const mockStream = createMockStream();
      mockGetUserMedia.mockResolvedValueOnce(mockStream);

      render(<ImageUpload label="Test Image" onImageChange={mockOnImageChange} />);

      // Open modal
      await act(async () => {
        fireEvent.click(screen.getByTestId("camera-button"));
      });

      await waitFor(() => {
        expect(screen.getByRole("dialog")).toBeInTheDocument();
      });

      // Close modal
      await act(async () => {
        fireEvent.click(screen.getByLabelText("Close camera"));
      });

      await waitFor(() => {
        expect(mockStop).toHaveBeenCalled();
      });
    });

    it("should reset body overflow when modal is closed", async () => {
      const mockStream = createMockStream();
      mockGetUserMedia.mockResolvedValueOnce(mockStream);

      render(<ImageUpload label="Test Image" onImageChange={mockOnImageChange} />);

      // Open modal
      await act(async () => {
        fireEvent.click(screen.getByTestId("camera-button"));
      });

      await waitFor(() => {
        expect(document.body.style.overflow).toBe("hidden");
      });

      // Close modal
      await act(async () => {
        fireEvent.click(screen.getByLabelText("Close camera"));
      });

      await waitFor(() => {
        expect(document.body.style.overflow).toBe("");
      });
    });
  });
});
