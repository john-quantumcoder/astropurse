"use client";

import React, { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { formatKshs } from "@/lib/utils";
import { getFinancialHealthScore } from "@/actions/financial-health";
import { Loader2, TrendingUp, Heart, Target, Shield, Activity } from "lucide-react";
import { Progress } from "@/components/ui/progress";

export default function FinancialHealthScore() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const scoreData = await getFinancialHealthScore();
        setData(scoreData);
      } catch (e) {
        console.error("Failed to load financial health data", e);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading) {
    return (
      <Card className="h-[350px] flex flex-col items-center justify-center border-slate-100 shadow-sm rounded-3xl animate-pulse bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-500 mb-4" />
        <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Calculating Your Financial Health...</p>
      </Card>
    );
  }

  if (!data) return null;

  const getScoreColor = (score) => {
    if (score >= 80) return "bg-green-500";
    if (score >= 60) return "bg-blue-500";
    if (score >= 40) return "bg-yellow-500";
    return "bg-red-500";
  };

  return (
    <Card className="border border-slate-100 shadow-sm bg-white overflow-hidden rounded-3xl relative group">
      {/* Decorative gradient background */}
      <div className="absolute inset-0 bg-gradient-to-br from-green-50/10 via-white to-blue-50/10 opacity-50 z-0 pointer-events-none" />
      
      <CardHeader className="relative z-10 pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-br from-green-600 to-blue-600 rounded-2xl shadow-xl ring-4 ring-green-50">
               <Heart className="text-white h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <CardTitle className="text-xl font-black text-slate-900 tracking-tight">Financial Health Score</CardTitle>
                {data.isLive && (
                  <div className="flex items-center gap-1">
                    <Activity className="h-3 w-3 text-green-500 live-pulse" />
                    <span className="text-xs font-medium text-green-600">Live</span>
                  </div>
                )}
              </div>
              <CardDescription className="text-xs font-bold uppercase tracking-widest text-slate-400">Real-time Assessment</CardDescription>
            </div>
          </div>
          <div className={`px-3 py-1 rounded-lg text-xs font-bold border shadow-sm uppercase ${data.color} bg-opacity-10 border-current`}>
            {data.level}
          </div>
        </div>
      </CardHeader>

      <CardContent className="relative z-10 space-y-6">
        {/* Main Score Display */}
        <div className="text-center space-y-2">
          <div className="relative inline-flex items-center justify-center">
            <div className="text-6xl font-black tracking-tighter">
              <span className={data.color}>{data.score}</span>
              <span className="text-slate-300 text-4xl">/100</span>
            </div>
          </div>
          <p className="text-sm text-slate-600 font-medium px-4">{data.message}</p>
        </div>

        {/* Progress Bar */}
        <div className="space-y-2">
          <Progress 
            value={data.score} 
            className={`h-4 ${getScoreColor(data.score)}`}
          />
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-3 gap-3">
          <div className="text-center p-3 bg-slate-50 rounded-2xl border border-slate-100">
            <div className="flex items-center justify-center gap-1 text-slate-500 mb-1">
              <TrendingUp className="h-3 w-3" />
              <span className="text-[8px] font-black uppercase tracking-widest">Savings Rate</span>
            </div>
            <p className="text-lg font-black text-slate-900">{data.metrics.savingsRate}%</p>
          </div>

          <div className="text-center p-3 bg-slate-50 rounded-2xl border border-slate-100">
            <div className="flex items-center justify-center gap-1 text-slate-500 mb-1">
              <Target className="h-3 w-3" />
              <span className="text-[8px] font-black uppercase tracking-widest">Budget Health</span>
            </div>
            <p className="text-lg font-black text-slate-900">{data.metrics.budgetAdherence}%</p>
          </div>

          <div className="text-center p-3 bg-slate-50 rounded-2xl border border-slate-100">
            <div className="flex items-center justify-center gap-1 text-slate-500 mb-1">
              <Shield className="h-3 w-3" />
              <span className="text-[8px] font-black uppercase tracking-widest">Runway</span>
            </div>
            <p className="text-lg font-black text-slate-900">{data.metrics.runwayMonths}mo</p>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="flex justify-between p-2 bg-green-50 rounded-lg">
            <span className="text-green-600 font-bold">Monthly Income</span>
            <span className="text-green-700 font-black">{formatKshs(data.metrics.monthlyIncome)}</span>
          </div>
          <div className="flex justify-between p-2 bg-red-50 rounded-lg">
            <span className="text-red-600 font-bold">Monthly Expenses</span>
            <span className="text-red-700 font-black">{formatKshs(data.metrics.monthlyExpenses)}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
