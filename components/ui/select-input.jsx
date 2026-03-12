"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";
import { BottomSheet } from "./bottom-sheet";

const SelectInput = ({ 
  label, 
  value, 
  onChange, 
  options, 
  placeholder = "Select option",
  className,
  disabled = false 
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const handleSelect = (option) => {
    onChange(option.value);
    setIsOpen(false);
  };

  const selectedOption = options.find(opt => opt.value === value);

  const triggerDisplay = selectedOption ? selectedOption.label : placeholder;

  return (
    <div className="space-y-2">
      {label && <label className="text-sm font-medium">{label}</label>}
      
      <BottomSheet
        open={isOpen}
        onOpenChange={setIsOpen}
        title={label}
        trigger={{
          display: triggerDisplay,
          onClick: () => setIsOpen(true)
        }}
        className={cn("bg-white border border-gray-200 hover:bg-gray-50", disabled && "opacity-50 cursor-not-allowed")}
        disabled={disabled}
      >
        <div className="space-y-1 max-h-[70vh] overflow-y-auto px-2">
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => handleSelect(option)}
              className={cn(
                "w-full text-left px-4 py-3 rounded-lg border transition-colors",
                "hover:bg-gray-100 focus:bg-gray-100 min-h-[48px]",
                "border-gray-200 mb-2",
                option.value === value && "bg-indigo-50 border-indigo-200 text-indigo-700"
              )}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {option.icon && <span className="flex-shrink-0">{option.icon}</span>}
                  <div>
                    <div className="font-medium text-gray-900">{option.label}</div>
                    {option.description && (
                      <div className="text-sm text-gray-500">{option.description}</div>
                    )}
                  </div>
                </div>
                {option.value === value && (
                  <div className="w-2 h-2 bg-indigo-600 rounded-full" />
                )}
              </div>
            </button>
          ))}
        </div>
      </BottomSheet>
    </div>
  );
};

export { SelectInput };
