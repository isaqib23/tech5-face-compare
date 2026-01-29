"use client";

import { Search, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface CompareButtonProps {
  onClick: () => void;
  disabled?: boolean;
  isLoading?: boolean;
  className?: string;
}

export function CompareButton({
  onClick,
  disabled = false,
  isLoading = false,
  className,
}: CompareButtonProps) {
  return (
    <Button
      onClick={onClick}
      disabled={disabled || isLoading}
      size="lg"
      className={cn(
        "relative overflow-hidden transition-all",
        "bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70",
        "shadow-lg hover:shadow-xl",
        className
      )}
    >
      {isLoading ? (
        <>
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          Comparing...
        </>
      ) : (
        <>
          <Search className="mr-2 h-5 w-5" />
          Compare Faces
        </>
      )}
    </Button>
  );
}
