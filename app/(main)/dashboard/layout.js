import React, { Suspense } from "react";
import DashboardPage from "./page";
import { BarLoader } from "react-spinners";
import { LayoutDashboard, Sparkles } from "lucide-react";

const DashboardLayout = () => {
  return (
    <div className="min-h-screen bg-white">
      {/* --- PREMIUM HEADER SECTION --- */}
      <div className="relative border-b border-slate-100 bg-slate-50/50 pt-12 pb-10 mb-8">
        {/* Subtle Background Pattern (Optional CSS logic) */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none select-none overflow-hidden">
          <div className="absolute -top-24 -left-24 w-96 h-96 bg-indigo-500 rounded-full blur-[100px]" />
        </div>

        <div className="container mx-auto px-6 relative z-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 mb-2">
                <div className="p-1.5 bg-indigo-600 rounded-lg shadow-lg shadow-indigo-200">
                  <LayoutDashboard className="h-4 w-4 text-white" />
                </div>
                <span className="text-[10px] font-black uppercase tracking-[0.3em] text-indigo-600">
                  Main Console
                </span>
              </div>
              
              <h1 className="text-5xl md:text-7xl font-black text-slate-900 tracking-tighter">
                Dashboard<span className="text-indigo-600">.</span>
              </h1>
              
              <div className="flex items-center gap-2 text-slate-500 font-medium italic">
                <Sparkles className="h-4 w-4 text-amber-400" />
                <p>Welcome back! Here is your financial overview for today.</p>
              </div>
            </div>

            {/* Quick Stats Summary Area (Placeholder for global actions) */}
            <div className="hidden lg:flex items-center gap-4">
               <div className="h-12 w-[1px] bg-slate-200 mx-4" />
               <div className="text-right">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">System Status</p>
                  <div className="flex items-center justify-end gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-sm font-bold text-slate-700">All Nodes Operational</span>
                  </div>
               </div>
            </div>
          </div>
        </div>
      </div>

      {/* --- CONTENT AREA --- */}
      <main className="container mx-auto px-6 pb-20">
        <Suspense 
          fallback={
            <div className="flex flex-col items-center justify-center py-32 space-y-6">
              <div className="relative">
                <div className="w-16 h-16 border-4 border-indigo-50 border-t-indigo-600 rounded-full animate-spin" />
                <LayoutDashboard className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-6 w-6 text-indigo-600" />
              </div>
              <div className="space-y-2 text-center">
                <p className="text-sm font-black uppercase tracking-[0.2em] text-slate-400">Syncing Intelligence</p>
                <BarLoader width={"240px"} color="#4f46e5" speedMultiplier={0.8} />
              </div>
            </div>
          }
        >
          <DashboardPage />
        </Suspense>
      </main>
    </div>
  );
};

export default DashboardLayout;