"use client";

import React, { useState, useRef } from "react";
import { parseMPesaStatement } from "@/actions/mpesa";
import { Button } from "@/components/ui/button";
import { UploadCloud, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function MpesaScanner({ accountId }) {
  const [isUploading, setIsUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  const handleFile = async (file) => {
    if (!file) return;

    if (file.type !== "application/pdf") {
      toast.error("Please upload a valid PDF file");
      return;
    }

    if (file.size > 5 * 1024 * 1024) { // 5MB limit
      toast.error("File size must be less than 5MB");
      return;
    }

    setIsUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("accountId", accountId);

    try {
      const result = await parseMPesaStatement(formData);
      
      if (result.success) {
        toast.success(`Successfully added ${result.importedCount} transactions. Skipped ${result.skippedCount} duplicates.`);
      } else {
        throw new Error(result.error || "Failed to parse statement");
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setIsUploading(false);
      // Reset input
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  return (
    <div 
      className={`group relative flex flex-col items-center justify-center w-full min-h-[160px] p-6 border-2 border-dashed rounded-3xl transition-all duration-300 ease-in-out cursor-pointer overflow-hidden ${
        dragActive 
          ? "border-emerald-500 bg-emerald-50/50" 
          : "border-slate-200 bg-slate-50 hover:bg-slate-100/50 hover:border-indigo-400"
      }`}
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
      onClick={() => fileInputRef.current?.click()}
    >
      <input 
        type="file" 
        accept=".pdf" 
        className="hidden" 
        ref={fileInputRef}
        onChange={(e) => handleFile(e.target.files?.[0])}
        disabled={isUploading}
      />
      
      {/* Background Decor */}
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-50/20 to-emerald-50/20 pointer-events-none" />

      {isUploading ? (
        <div className="flex flex-col items-center space-y-4 z-10 animate-in fade-in duration-300">
          <div className="relative">
             <div className="w-16 h-16 rounded-full bg-indigo-100/50 flex items-center justify-center animate-pulse">
               <Loader2 className="h-8 w-8 text-indigo-600 animate-spin" />
             </div>
             <div className="absolute top-0 right-0 w-4 h-4 rounded-full bg-emerald-400 animate-ping" />
          </div>
          <div className="text-center">
             <p className="text-sm font-black text-slate-800 uppercase tracking-widest">Astro AI is scanning...</p>
             <p className="text-xs font-bold text-slate-400 mt-1">Extracting M-Pesa transactions</p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center space-y-4 z-10 transition-transform duration-300 group-hover:-translate-y-1">
          <div className={`w-16 h-16 rounded-full flex items-center justify-center transition-colors duration-300 ${
            dragActive ? "bg-emerald-100 text-emerald-600 shadow-lg shadow-emerald-200" : "bg-white text-indigo-600 shadow-sm"
          }`}>
             <UploadCloud className="h-8 w-8" />
          </div>
          <div className="text-center space-y-1">
             <p className="text-sm font-black text-slate-800 tracking-tight transition-colors">
               Drop M-Pesa Statement Here
             </p>
             <p className="text-xs font-bold text-slate-400">
               or <span className="text-indigo-600 underline decoration-indigo-200 decoration-2 underline-offset-2">click to browse</span> (PDF only)
             </p>
          </div>
        </div>
      )}
    </div>
  );
}
