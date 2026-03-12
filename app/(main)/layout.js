import React from "react";
import { ReceiptText, ShieldCheck } from "lucide-react";

export default function TransactionLayout({ children }) {
  return (
    <div className="min-h-screen bg-slate-50/30">
      {/* SUBTLE BACKGROUND ACCENT */}
      <div className="absolute top-0 left-0 w-full h-64 bg-gradient-to-b from-indigo-50/50 to-transparent -z-10" />

      <div className="container mx-auto px-6 pt-32 pb-20">
        {/* CONTEXT HEADER - SMALL & CLEAN */}
        <div className="flex items-center gap-4 mb-8 animate-in fade-in slide-in-from-left-4 duration-500">
          <div className="p-2 bg-white rounded-xl shadow-sm border border-slate-100">
            <ReceiptText className="h-5 w-5 text-indigo-600" />
          </div>
          <div>
            <h2 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">
              Transaction Manager
            </h2>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter flex items-center gap-1">
                Secure Entry Mode <ShieldCheck className="h-3 w-3" />
              </p>
            </div>
          </div>
        </div>

        {/* MAIN FORM / CONTENT AREA */}
        <div className="relative">
          {children}
        </div>
      </div>
    </div>
  );
}