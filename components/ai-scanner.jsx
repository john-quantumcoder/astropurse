"use client";

import { useRef, useState } from "react";
import { Camera, Loader2, FileText, Smartphone, Sparkles, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";

const AIScanner = ({ onScanComplete }) => {
  const fileInputRef = useRef();
  const [isScanning, setIsScanning] = useState(false);
  const [scanType, setScanType] = useState("receipt"); // "receipt" or "mpesa"
  const [scanProgress, setScanProgress] = useState(0);
  const [scanStage, setScanStage] = useState("");

  const handleScan = async (file) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file");
      return;
    }

    setIsScanning(true);
    setScanProgress(0);
    setScanStage("Initializing...");
    
    try {
      // Simulate progress stages
      const progressStages = [
        { stage: "Analyzing image...", progress: 20, delay: 500 },
        { stage: "Extracting text...", progress: 40, delay: 1000 },
        { stage: "Processing with Astro AI...", progress: 60, delay: 1500 },
        { stage: "Categorizing transaction...", progress: 80, delay: 2000 },
        { stage: "Finalizing results...", progress: 95, delay: 2500 }
      ];

      // Update progress in real-time
      progressStages.forEach(async ({ stage, progress, delay }) => {
        await new Promise(resolve => setTimeout(resolve, delay));
        setScanStage(stage);
        setScanProgress(progress);
      });

      const formData = new FormData();
      formData.append("file", file);
      formData.append("type", scanType);

      // Call the unified scan API
      const response = await fetch("/api/scan", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Scanning failed");
      }

      const result = await response.json();

      // Complete progress
      setScanProgress(100);
      setScanStage("Complete!");

      if (result.success) {
        onScanComplete(result.data, result.categorySuggestion);
        toast.success(`Scan completed successfully!`);
      } else {
        toast.error(result.error || "Failed to scan document");
      }
    } catch (error) {
      console.error("Scan error:", error);
      toast.error("Scanning failed. Please try again.");
    } finally {
      setIsScanning(false);
      setTimeout(() => {
        setScanProgress(0);
        setScanStage("");
      }, 1000);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      handleScan(file);
    }
  };

  return (
    <div className="space-y-4">
      {/* Scan Type Selection */}
      <div className="flex gap-2">
        <Button
          variant={scanType === "receipt" ? "default" : "outline"}
          size="sm"
          onClick={() => setScanType("receipt")}
          className="flex-1"
        >
          <FileText className="h-4 w-4 mr-2" />
          Receipt
        </Button>
        <Button
          variant={scanType === "mpesa" ? "default" : "outline"}
          size="sm"
          onClick={() => setScanType("mpesa")}
          className="flex-1"
        >
          <Smartphone className="h-4 w-4 mr-2" />
          M-Pesa
        </Button>
      </div>

      {/* File Upload */}
      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
      />

      <Button
        type="button"
        variant="outline"
        className="w-full h-12 bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-600 hover:via-purple-600 hover:to-pink-600 text-white border-none transition-all duration-300 hover:scale-[1.02] hover:shadow-lg"
        disabled={isScanning}
        onClick={() => fileInputRef.current?.click()}
      >
        {isScanning ? (
          <>
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            <span>{scanStage}</span>
          </>
        ) : (
          <>
            <Upload className="mr-2 h-5 w-5" />
            <span>Upload {scanType === "receipt" ? "Receipt" : "M-Pesa Screenshot"}</span>
          </>
        )}
      </Button>

      {/* Progress Bar */}
      {isScanning && (
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">Scanning Progress</span>
            <span className="text-xs font-medium">{scanProgress}%</span>
          </div>
          <Progress value={scanProgress} className="h-2" />
        </div>
      )}

      {/* AI Badge */}
      <div className="flex items-center justify-center">
        <Badge variant="secondary" className="bg-gradient-to-r from-indigo-100 to-purple-100 text-indigo-700 border-indigo-200">
          <Sparkles className="h-3 w-3 mr-1" />
          Powered by Gemini 1.5 Flash
        </Badge>
      </div>

      {isScanning && (
        <div className="text-center">
          <p className="text-xs text-muted-foreground animate-pulse">
            {scanType === "mpesa" 
              ? "Analyzing M-Pesa transactions and Kenyan context..." 
              : "Extracting receipt details and merchant information..."
            }
          </p>
        </div>
      )}
    </div>
  );
};

export default AIScanner;
