"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { X, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";

const BottomSheet = React.forwardRef(({ 
  open, 
  onOpenChange, 
  title, 
  children, 
  trigger,
  className 
}, ref) => {
  const [isOpen, setIsOpen] = React.useState(open || false);

  React.useEffect(() => {
    setIsOpen(open);
  }, [open]);

  const handleClose = () => {
    setIsOpen(false);
    onOpenChange?.(false);
  };

  const handleOpen = () => {
    setIsOpen(true);
    onOpenChange?.(true);
  };

  return (
    <>
      {/* Trigger Button */}
      {trigger && (
        <Button
          type="button"
          variant="outline"
          onClick={handleOpen}
          className={cn(
            "w-full justify-between text-left font-normal h-12 px-4",
            className
          )}
        >
          <span className="truncate">{trigger.display}</span>
          <ChevronUp className="h-4 w-4 shrink-0 ml-2 transition-transform duration-200" />
        </Button>
      )}

      {/* Bottom Sheet Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-black/50 transition-opacity duration-300" 
            onClick={handleClose}
          />
          
          {/* Sheet Content */}
          <div className="fixed bottom-0 left-0 right-0 bg-white rounded-t-3xl shadow-2xl transform transition-transform duration-300 ease-out max-h-[85vh] overflow-hidden">
            {/* Drag Handle */}
            <div className="flex justify-center py-3">
              <div className="w-12 h-1.5 bg-gray-300 rounded-full" />
            </div>
            
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <h3 className="text-lg font-semibold">{title}</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClose}
                className="h-8 w-8 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            
            {/* Content */}
            <div className="flex-1 overflow-y-auto px-6 py-4">
              {children}
            </div>
          </div>
        </div>
      )}
    </>
  );
});

BottomSheet.displayName = "BottomSheet";

export { BottomSheet };
