"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { X, ChevronUp, Search, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";

const CategorizedBottomSheet = ({ 
  open, 
  onOpenChange, 
  title, 
  categories, 
  selectedValue, 
  onChange,
  className 
}) => {
  const [isOpen, setIsOpen] = React.useState(open || false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [activeCategory, setActiveCategory] = React.useState("all");

  React.useEffect(() => {
    setIsOpen(open);
  }, [open]);

  const handleClose = () => {
    setIsOpen(false);
    onOpenChange?.(false);
  };

  const handleSelect = (value) => {
    onChange(value);
    setIsOpen(false);
    onOpenChange?.(false);
  };

  // Filter categories based on search query and active category
  const filteredCategories = React.useMemo(() => {
    let filtered = categories;
    
    // Filter by search query
    if (searchQuery.trim()) {
      filtered = filtered.filter(cat => 
        cat.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    // Filter by active category type
    if (activeCategory !== "all") {
      filtered = filtered.filter(cat => cat.type === activeCategory);
    }
    
    return filtered;
  }, [categories, searchQuery, activeCategory]);

  // Group categories by type
  const categoriesByType = React.useMemo(() => {
    const grouped = {};
    filteredCategories.forEach(cat => {
      if (!grouped[cat.type]) {
        grouped[cat.type] = [];
      }
      grouped[cat.type].push(cat);
    });
    return grouped;
  }, [filteredCategories]);

  const categoryTypes = ["all", "INCOME", "EXPENSE"];

  return (
    <>
      {/* Trigger Button */}
      <Button
        type="button"
        variant="outline"
        onClick={() => setIsOpen(true)}
        className={cn(
          "w-full justify-between text-left font-normal h-12 px-4",
          className
        )}
      >
        <span className="truncate">
          {selectedValue 
            ? categories.find(cat => cat.id === selectedValue)?.name || "Select option"
            : "Select option"
          }
        </span>
        <ChevronUp className="h-4 w-4 shrink-0 ml-2 transition-transform duration-200" />
      </Button>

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
            <div className="flex justify-center py-2">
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
            
            {/* Search Bar */}
            <div className="px-6 py-4 border-b">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                <input
                  type="text"
                  placeholder="Search categories..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Category Type Filter */}
            <div className="px-6 py-2 border-b">
              <div className="flex gap-2 overflow-x-auto">
                {categoryTypes.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setActiveCategory(type)}
                    className={cn(
                      "px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors",
                      activeCategory === type 
                        ? "bg-indigo-600 text-white" 
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    )}
                  >
                    {type === "all" ? "All" : type}
                  </button>
                ))}
              </div>
            </div>
            
            {/* Categories List */}
            <div className="flex-1 overflow-y-auto px-6 py-4">
              {Object.entries(categoriesByType).map(([type, cats]) => (
                <div key={type} className="mb-6">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-2 h-2 bg-indigo-600 rounded-full"></div>
                    <h4 className="font-semibold text-indigo-600">
                      {type === "all" ? "All Categories" : `${type} Categories`}
                    </h4>
                  </div>
                  <div className="space-y-1">
                    {cats.map((category) => (
                      <button
                        key={category.id}
                        type="button"
                        onClick={() => handleSelect(category.id)}
                        className={cn(
                          "w-full text-left px-4 py-3 rounded-lg border transition-colors",
                          "hover:bg-gray-50 focus:bg-gray-100",
                          category.id === selectedValue && "bg-indigo-50 border-indigo-200 text-indigo-700"
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            {category.icon && (
                              <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", category.color)}>
                                {category.icon}
                              </div>
                            )}
                            <div>
                              <div className="font-medium text-gray-900">{category.name}</div>
                              {category.description && (
                                <div className="text-sm text-gray-500">{category.description}</div>
                              )}
                            </div>
                          </div>
                          {category.id === selectedValue && (
                            <div className="w-2 h-2 bg-indigo-600 rounded-full"></div>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

CategorizedBottomSheet.displayName = "CategorizedBottomSheet";

export { CategorizedBottomSheet };
