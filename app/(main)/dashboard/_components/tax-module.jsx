"use client";

import React, { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { formatKshs } from "@/lib/utils";
import { getTaxEstimates } from "@/actions/tax";
import { Loader2, Calculator, Receipt, Landmark } from "lucide-react";
import { Progress } from "@/components/ui/progress";

export default function TaxModule() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const estimates = await getTaxEstimates();
        setData(estimates);
      } catch (e) {
        console.error("Failed to load tax data", e);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading) {
    return (
      <Card className="h-[300px] flex flex-col items-center justify-center border-slate-100 shadow-sm rounded-3xl animate-pulse bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-500 mb-4" />
        <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Loading KRA Estimates...</p>
      </Card>
    );
  }

  if (!data) return null;

  return (
    <Card className="border border-slate-100 shadow-sm bg-white overflow-hidden rounded-3xl relative group">
      {/* Decorative gradient background */}
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-50/10 via-white to-rose-50/10 opacity-50 z-0 pointer-events-none" />
      
      <CardHeader className="relative z-10 pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-rose-600 rounded-2xl shadow-xl shadow-rose-100 ring-4 ring-rose-50">
               <Landmark className="text-white h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-xl font-black text-slate-900 tracking-tight">KRA Tax Estimator</CardTitle>
              <CardDescription className="text-xs font-bold uppercase tracking-widest text-slate-400">Current Year Projection</CardDescription>
            </div>
          </div>
          <div className="px-3 py-1 bg-slate-100 rounded-lg text-xs font-bold text-slate-500 border border-slate-200 shadow-sm uppercase">
            16% Standard VAT
          </div>
        </div>
      </CardHeader>

      <CardContent className="relative z-10 space-y-6">
        {/* Main Estimates Grid */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1 p-4 bg-slate-50 rounded-2xl border border-slate-100 hover:border-indigo-200 transition-colors">
            <div className="flex items-center gap-2 text-slate-500 mb-2">
              <Calculator className="h-4 w-4" />
              <span className="text-[10px] font-black uppercase tracking-widest">Input Tax</span>
            </div>
            <p className="text-2xl font-black text-slate-900 tracking-tighter">
              {formatKshs(data.estimatedVatInput)}
            </p>
            <p className="text-xs font-bold text-slate-400">
              From {data.vatableTransactions} vatable expenses
            </p>
          </div>

          <div className="space-y-1 p-4 bg-indigo-50 rounded-2xl border border-indigo-100 hover:border-indigo-300 transition-colors">
            <div className="flex items-center gap-2 text-indigo-500 mb-2">
              <Receipt className="h-4 w-4" />
              <span className="text-[10px] font-black uppercase tracking-widest">Estimated Payable</span>
            </div>
            <p className="text-2xl font-black text-indigo-700 tracking-tighter">
              {formatKshs(data.totalAnnualTaxLiability)}
            </p>
            <p className="text-xs font-bold text-indigo-400/80">
              Total Annual Tax Liability
            </p>
          </div>
        </div>

        {/* Progress Bar Visualizer */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs font-bold font-mono">
             <span className="text-slate-500">Deductible Expenses</span>
             <span className="text-slate-900">{formatKshs(data.totalVatableExpenses)}</span>
          </div>
          <Progress 
             value={data.totalIncome > 0 ? (data.totalVatableExpenses / data.totalIncome) * 100 : 0} 
             className="h-3 [&>[data-slot=progress-indicator]]:bg-rose-500"
          />
        </div>
      </CardContent>
    </Card>
  );
}
