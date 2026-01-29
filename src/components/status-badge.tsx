"use client";

import { RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { Skeleton } from "@/components/ui/skeleton";
import { useAbisStatus } from "@/hooks/use-abis-status";
import { cn } from "@/lib/utils";

export function StatusBadge() {
  const { status, isLoading, error, refresh } = useAbisStatus();

  if (isLoading && !status) {
    return <Skeleton className="h-6 w-20" />;
  }

  const isReady = status?.status === "ready";

  return (
    <div className="flex items-center gap-2">
      <Tooltip
        content={
          error
            ? `Error: ${error}`
            : isReady
            ? `ABIS v${status?.version} - ${status?.totalNodes} nodes`
            : "ABIS service unavailable"
        }
      >
        <Badge
          variant={isReady ? "success" : "error"}
          className="flex items-center gap-1.5"
        >
          <span
            className={cn(
              "h-2 w-2 rounded-full",
              isReady ? "bg-green-400 animate-pulse" : "bg-red-400"
            )}
          />
          {isReady ? "Ready" : "Offline"}
        </Badge>
      </Tooltip>

      <Tooltip content="Refresh status">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={refresh}
          disabled={isLoading}
        >
          <RefreshCw
            className={cn("h-4 w-4", isLoading && "animate-spin")}
          />
          <span className="sr-only">Refresh status</span>
        </Button>
      </Tooltip>
    </div>
  );
}
