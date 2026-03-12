"use client";

import React, { useRef, useEffect } from "react";
import { scanReceipt } from "@/actions/transaction";
import useFetch from "@/hooks/use-fetch";
import { Camera, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import imageCompression from "browser-image-compression"; // Import the library

const ReceiptScanner = ({ onScanComplete }) => {
  const fileInputRef = useRef();

  const {
    loading: scanReceiptLoading,
    fn: scanReceiptFn,
    data: scannedData,
    error: scanError,
  } = useFetch(scanReceipt);

  // Helper function for artificial delays (for retries)
  const wait = (ms) => new Promise((res) => setTimeout(res, ms));

  const handleReceiptScan = async (file) => {
    // 1. Basic validation
    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file");
      return;
    }

    try {
      // 2. Image Compression Logic
      // This solves the 1MB Next.js limit and reduces Gemini token usage
      const compressionOptions = {
        maxSizeMB: 0.1,          // Aim for ~100KB (Perfect for OCR)
        maxWidthOrHeight: 1024, // High enough for AI to read text, low enough for tokens
        useWebWorker: true,
      };

      toast.info("Optimizing image for AI...");
      const compressedFile = await imageCompression(file, compressionOptions);
      
      console.log(`Original: ${file.size / 1024}KB | Compressed: ${compressedFile.size / 1024}KB`);

      // 3. Trigger the Scan
      await scanReceiptFn(compressedFile);

    } catch (err) {
      console.error("Scan error:", err);
      // If the error specifically mentions a rate limit (429)
      if (err.message?.includes("429") || err.message?.includes("quota")) {
        toast.error("AI is busy. Retrying in a few seconds...");
        await wait(2000); 
        // Note: You could trigger a recursive call here, 
        // but it's safer to let the user click again since it's a Server Action.
      }
    }
  };

  // Watch for errors specifically
  useEffect(() => {
    if (scanError) {
      // Direct feedback for Quota/Rate limit issues
      if (scanError.message?.includes("429") || scanError.message?.toLowerCase().includes("quota")) {
        toast.error("API Limit reached. Please wait 60 seconds and try again.");
      } else {
        toast.error(scanError.message || "Failed to scan receipt");
      }
    }
  }, [scanError]);

  // Handle successful scan
  useEffect(() => {
    if (scannedData && !scanReceiptLoading) {
      onScanComplete(scannedData);
      toast.success("Receipt scanned successfully!");
      
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }, [scannedData, scanReceiptLoading, onScanComplete]);

  return (
    <div className="w-full">
      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        accept="image/*"
        capture="environment"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleReceiptScan(file);
        }}
      />

      <Button
        type="button"
        variant="outline"
        className="w-full h-10 bg-gradient-to-br from-orange-500 via-pink-500 to-purple-500 animate-gradient hover:opacity-90 transition-opacity text-white border-none"
        disabled={scanReceiptLoading}
        onClick={(e) => {
          e.preventDefault();
          fileInputRef.current?.click();
        }}
      >
        {scanReceiptLoading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            <span>AI is reading...</span>
          </>
        ) : (
          <>
            <Camera className="mr-2 h-4 w-4" />
            <span>Scan Receipt with AI</span>
          </>
        )}
      </Button>
      
      {scanReceiptLoading && (
        <p className="text-[10px] text-muted-foreground text-center mt-2 animate-pulse">
          Reducing file size & extracting KES data...
        </p>
      )}
    </div>
  );
};

export default ReceiptScanner;