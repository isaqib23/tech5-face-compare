"use client";

import { Trash2, CheckCircle2, XCircle, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useHistory } from "@/hooks/use-history";
import { ComparisonResult } from "@/types/history";
import { cn } from "@/lib/utils";

interface HistoryListProps {
  onSelectItem?: (item: ComparisonResult) => void;
  className?: string;
}

export function HistoryList({ onSelectItem, className }: HistoryListProps) {
  const { items, clearHistory } = useHistory();

  if (items.length === 0) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Recent Comparisons
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <p className="text-muted-foreground">No comparisons yet</p>
            <p className="text-sm text-muted-foreground mt-1">
              Upload images and compare to see history
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-lg flex items-center gap-2">
          <Clock className="h-5 w-5" />
          Recent Comparisons
        </CardTitle>
        <Button
          variant="ghost"
          size="sm"
          onClick={clearHistory}
          className="text-destructive hover:text-destructive"
        >
          <Trash2 className="h-4 w-4 mr-1" />
          Clear All
        </Button>
      </CardHeader>
      <CardContent className="p-0">
        <div className="divide-y max-h-[400px] overflow-y-auto scrollbar-thin">
          {items.map((item) => (
            <button
              key={item.id}
              onClick={() => onSelectItem?.(item)}
              className={cn(
                "w-full flex items-center gap-3 p-4 hover:bg-accent/50 transition-colors text-left",
                onSelectItem && "cursor-pointer"
              )}
            >
              {/* Thumbnails */}
              <div className="flex -space-x-2">
                <div className="w-10 h-10 rounded-lg overflow-hidden border-2 border-background">
                  <img
                    src={item.probeImageThumbnail}
                    alt="Probe"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="w-10 h-10 rounded-lg overflow-hidden border-2 border-background">
                  <img
                    src={item.galleryImageThumbnail}
                    alt="Gallery"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              {/* Result */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  {item.isMatch ? (
                    <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
                  ) : (
                    <XCircle className="h-4 w-4 text-destructive shrink-0" />
                  )}
                  <span
                    className={cn(
                      "font-medium",
                      item.isMatch ? "text-success" : "text-destructive"
                    )}
                  >
                    {item.isMatch ? "Match" : "No Match"}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">
                  {(item.faceScore * 100).toFixed(1)}% score
                </p>
              </div>

              {/* Timestamp */}
              <div className="text-xs text-muted-foreground text-right">
                {new Date(item.timestamp).toLocaleDateString()}
                <br />
                {new Date(item.timestamp).toLocaleTimeString()}
              </div>
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
