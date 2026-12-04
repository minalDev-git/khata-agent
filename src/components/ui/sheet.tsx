import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}

function Sheet({ open, onOpenChange, children }: SheetProps) {
  React.useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenChange(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onOpenChange]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[2px] animate-in fade-in-0"
        onClick={() => onOpenChange(false)}
      />
      {children}
    </div>
  );
}

function SheetContent({
  className,
  children,
  onClose,
  ...props
}: React.ComponentProps<"aside"> & { onClose?: () => void }) {
  return (
    <aside
      data-slot="sheet-content"
      className={cn(
        "relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r bg-card shadow-xl animate-in slide-in-from-left duration-200",
        className,
      )}
      {...props}
    >
      {onClose && (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onClose}
          className="absolute top-4 right-3 text-muted-foreground"
          aria-label="Close navigation"
        >
          <X className="size-4" />
        </Button>
      )}
      {children}
    </aside>
  );
}

export { Sheet, SheetContent };
