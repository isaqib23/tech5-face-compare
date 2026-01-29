import { NextRequest, NextResponse } from "next/server";
import { verifyFaces, AbisClientError } from "@/lib/abis-client";
import type { ApiResponse, VerifyApiRequest, VerifyApiResponse } from "@/types";

export async function POST(request: NextRequest) {
  try {
    const body: VerifyApiRequest = await request.json();

    // Validate request body
    if (!body.probeImage || !body.galleryImage) {
      const response: ApiResponse<VerifyApiResponse> = {
        success: false,
        error: "Both probeImage and galleryImage are required",
      };
      return NextResponse.json(response, { status: 400 });
    }

    if (typeof body.faceThreshold !== "number" || body.faceThreshold <= 0) {
      const response: ApiResponse<VerifyApiResponse> = {
        success: false,
        error: "Invalid faceThreshold value",
      };
      return NextResponse.json(response, { status: 400 });
    }

    // Strip data URL prefix if present and clean base64 string
    const probeImage = body.probeImage
      .replace(/^data:[^;]+;base64,/, "")
      .replace(/\s/g, ""); // Remove any whitespace/newlines
    const galleryImage = body.galleryImage
      .replace(/^data:[^;]+;base64,/, "")
      .replace(/\s/g, ""); // Remove any whitespace/newlines

    // Perform verification
    const result = await verifyFaces(
      probeImage,
      galleryImage,
      body.faceThreshold,
      body.fingerThreshold,
      body.irisThreshold
    );

    const isMatch = result.faceScore >= body.faceThreshold;

    const response: ApiResponse<VerifyApiResponse> = {
      success: true,
      data: {
        faceScore: result.faceScore,
        fusedScore: result.fusedScore,
        isMatch,
        threshold: body.faceThreshold,
        transactionId: result.tid,
      },
    };

    return NextResponse.json(response);
  } catch (error) {
    const errorMessage =
      error instanceof AbisClientError
        ? error.message
        : "Failed to perform verification";

    const errorCode =
      error instanceof AbisClientError ? error.errorCode : undefined;

    const statusCode =
      error instanceof AbisClientError ? error.statusCode : 500;

    const response: ApiResponse<VerifyApiResponse> = {
      success: false,
      error: errorMessage,
      errorCode,
    };

    return NextResponse.json(response, { status: statusCode || 500 });
  }
}
