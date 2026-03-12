"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Check, X, Pencil, TrendingUp, AlertCircle, Loader2 } from "lucide-react";
import { formatKshs } from "@/lib/utils";
import React, { useState, useEffect } from "react";
import useFetch from "@/hooks/use-fetch"; 
import { updateBudget } from "@/actions/budget";
import { toast } from "sonner";
import { useRouter } from "next/navigation"; // 1. Import useRouter

const BudgetProgress = ({ initialBudget, currentExpenses }) => {
  const router = useRouter(); // 2. Initialize router
  const [isEditing, setIsEditing] = useState(false);
  const [newBudget, setNewBudget] = useState(
    initialBudget?.amount?.toString() || ""
  );

  const {
    loading: isLoading,
    fn: updateBudgetFn,
    data: updatedBudget,
    error,
  } = useFetch(updateBudget);

  const percentUsed = initialBudget
    ? (currentExpenses / initialBudget.amount) * 100
    : 0;

  const handleUpdateBudget = async () => {
    const amount = parseFloat(newBudget);
    if (isNaN(amount) || amount <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }
    await updateBudgetFn(amount);
  };

  const handleCancel = () => {
    setNewBudget(initialBudget?.amount?.toString() || "");
    setIsEditing(false);
  };

  useEffect(() => {
    if (updatedBudget?.success) {
      setIsEditing(false);
      toast.success("Budget updated successfully");
      router.refresh(); // 3. Refresh server data so initialBudget reflects the change
    }
  }, [updatedBudget, router]);

  useEffect(() => {
    if (error) {
      toast.error(error.message || "Failed to update budget");
    }
  }, [error]);

  const getBudgetStatus = () => {
    if (percentUsed >= 90) return { 
      color: "bg-rose-500", 
      text: "text-rose-600", 
      bg: "bg-rose-100",
      shadow: "shadow-rose-500/10" 
    };
    if (percentUsed >= 75) return { 
      color: "bg-amber-500", 
      text: "text-amber-600", 
      bg: "bg-amber-100",
      shadow: "shadow-amber-500/10" 
    };
    return { 
      color: "bg-indigo-600", 
      text: "text-indigo-600", 
      bg: "bg-indigo-100",
      shadow: "shadow-indigo-500/10" 
    };
  };

  const status = getBudgetStatus();

  return (
    <Card className={`mb-8 border-slate-100 transition-all duration-500 shadow-lg ${status.shadow} rounded-3xl overflow-hidden`}>
      <CardHeader className="pb-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className={`p-1.5 rounded-lg ${status.bg}`}>
                <TrendingUp className={`h-4 w-4 ${status.text}`} />
              </div>
              <CardTitle className="text-lg font-bold text-slate-900 tracking-tight">
                Monthly Budget
              </CardTitle>
            </div>
            <CardDescription className="font-medium text-slate-500">
              You've used {percentUsed.toFixed(1)}% of your monthly limit
            </CardDescription>
          </div>

          <div className="flex items-center gap-3 bg-slate-50 p-2 rounded-2xl border border-slate-100">
            {isEditing ? (
              <div className="flex items-center gap-1 animate-in slide-in-from-right-2">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">Ksh</span>
                  <Input
                    type="number"
                    value={newBudget}
                    onChange={(e) => setNewBudget(e.target.value)}
                    className="w-32 h-9 pl-10 bg-white border-slate-200 rounded-xl focus-visible:ring-indigo-500 font-bold"
                    placeholder="Amount"
                    autoFocus
                    disabled={isLoading}
                  />
                </div>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={handleUpdateBudget} 
                  className="h-9 w-9 rounded-xl hover:bg-emerald-50 text-emerald-600"
                  disabled={isLoading}
                >
                  {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-5 w-5" />}
                </Button>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={handleCancel} 
                  className="h-9 w-9 rounded-xl hover:bg-rose-50 text-rose-600"
                  disabled={isLoading}
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-3 px-2">
                <div className="text-right">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Total Limit</p>
                  <p className="text-sm font-bold text-slate-900">
                    {initialBudget ? formatKshs(initialBudget.amount) : "Not Set"}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setIsEditing(true)}
                  className="h-9 w-9 rounded-xl border-slate-200 hover:border-indigo-300 hover:text-indigo-600 transition-all shadow-sm group"
                >
                  <Pencil className="h-3.5 w-3.5 group-hover:rotate-12 transition-transform" />
                </Button>
              </div>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex justify-between items-end">
             <span className={`text-xs font-black uppercase tracking-tighter ${status.text}`}>
               {percentUsed >= 100 ? "Limit Exceeded" : "Current Spending"}
             </span>
             <span className="text-xs font-bold text-slate-400">
                {formatKshs(currentExpenses)} / {initialBudget ? formatKshs(initialBudget.amount) : "0"}
             </span>
          </div>
          
          <div className="relative w-full bg-slate-100 h-4 rounded-full overflow-hidden border border-slate-200/50 shadow-inner">
            <div
              className={`h-full transition-all duration-1000 ease-out rounded-full ${status.color}`}
              style={{ width: `${Math.min(percentUsed, 100)}%` }}
            >
              <div className="w-full h-full bg-gradient-to-b from-white/20 to-transparent opacity-50" />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {percentUsed >= 90 && <AlertCircle className="h-4 w-4 text-rose-500 animate-pulse" />}
            <p className={`text-sm font-black italic tracking-tight ${status.text}`}>
              {percentUsed.toFixed(1)}% consumed
            </p>
          </div>
          
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            {initialBudget ? (initialBudget.amount - currentExpenses > 0 ? 
              `${formatKshs(initialBudget.amount - currentExpenses)} Left` : 
              "Over Budget") : 
              "Setup Required"}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default BudgetProgress;