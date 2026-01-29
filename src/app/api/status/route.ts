import { NextResponse } from "next/server";
import { getAbisStatus, AbisClientError } from "@/lib/abis-client";
import { isAbisReady, getSystemStatus } from "@/types/abis";
import type { ApiResponse, StatusApiResponse } from "@/types";

export async function GET() {
  try {
    const abisStatus = await getAbisStatus();
    const systemStatus = getSystemStatus(abisStatus);
    const isReady = isAbisReady(abisStatus);

    if (!systemStatus) {
      throw new AbisClientError("Invalid ABIS status response");
    }

    const faceDbSize =
      systemStatus.Slaves.Matchers[0]?.DBSize?.FACE || 0;

    // Handle Version being either string or object
    const version = typeof systemStatus.Version === "string"
      ? systemStatus.Version
      : systemStatus.Version.ABIS;

    const response: ApiResponse<StatusApiResponse> = {
      success: true,
      data: {
        status: isReady ? "ready" : "error",
        version,
        totalNodes: systemStatus.TotalNodes,
        faceDbSize,
      },
    };

    return NextResponse.json(response);
  } catch (error) {
    const errorMessage =
      error instanceof AbisClientError
        ? error.message
        : "Failed to fetch ABIS status";

    const statusCode = error instanceof AbisClientError ? error.statusCode : 500;

    const response: ApiResponse<StatusApiResponse> = {
      success: false,
      error: errorMessage,
    };

    return NextResponse.json(response, { status: statusCode || 500 });
  }
}
