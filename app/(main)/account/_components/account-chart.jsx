"use client";

import React, { useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { categoryColors } from "@/data/categories";
import { subDays, isAfter, startOfDay } from "date-fns";
import { formatKshs } from "@/lib/utils";

const AccountChart = ({ transactions }) => {
  const [dateRange, setDateRange] = useState("all");

  const { chartData, totals } = useMemo(() => {
    const now = new Date();
    
    const filtered = transactions.filter((t) => {
      if (dateRange === "all") return true;
      const daysToSubtract = parseInt(dateRange);
      return isAfter(new Date(t.date), startOfDay(subDays(now, daysToSubtract)));
    });

    const categoryMap = {};
    const summary = { income: 0, expense: 0 };

    filtered.forEach((t) => {
      const category = t.category || "Uncategorized";
      const amount = Math.abs(t.amount);

      if (t.type === "INCOME") {
        summary.income += amount;
      } else {
        summary.expense += amount;
      }

      if (!categoryMap[category]) categoryMap[category] = 0;
      categoryMap[category] += amount;
    });

    const formattedChartData = Object.entries(categoryMap)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount);

    return { 
      chartData: formattedChartData, 
      totals: {
        ...summary,
        net: summary.income - summary.expense
      } 
    };
  }, [transactions, dateRange]);

  // BEAUTIFIED TOOLTIP
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white/80 backdrop-blur-md p-4 border rounded-xl shadow-[0_10px_40px_-10px_rgba(0,0,0,0.1)] border-indigo-100">
          <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-[0.15em] mb-1">
            {payload[0].payload.name}
          </p>
          <p className="text-xl font-black text-slate-800">
            {formatKshs(payload[0].value)}
          </p>
          <div className="w-8 h-1 bg-indigo-500 rounded-full mt-2" />
        </div>
      );
    }
    return null;
  };

  return (
    <Card className="border border-slate-100 shadow-[0_2px_15px_-3px_rgba(0,0,0,0.07)] bg-white overflow-hidden rounded-3xl">
      <CardHeader className="flex flex-col md:flex-row items-start md:items-center justify-between space-y-4 md:space-y-0 pb-12 pt-8 px-8 bg-slate-50/50">
        <div className="space-y-3">
          <CardTitle className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Financial Insights
          </CardTitle>
          <div className="flex flex-wrap gap-3 items-center">
            {/* CLEANER STAT PILLS */}
            <div className="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-100 rounded-full shadow-sm">
              <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
              <span className="text-xs font-bold text-slate-600">
                IN: <span className="text-indigo-600">{formatKshs(totals.income)}</span>
              </span>
            </div>
            
            <div className="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-100 rounded-full shadow-sm">
              <div className="w-2 h-2 rounded-full bg-slate-300" />
              <span className="text-xs font-bold text-slate-600">
                OUT: <span className="text-slate-900">{formatKshs(totals.expense)}</span>
              </span>
            </div>

            <div className={`px-4 py-1.5 rounded-full text-xs font-black tracking-wider transition-all duration-500 shadow-sm ${
              totals.net >= 0 
                ? 'bg-indigo-600 text-white ring-4 ring-indigo-50' 
                : 'bg-rose-600 text-white ring-4 ring-rose-50'
            }`}>
              NET {totals.net >= 0 ? "+" : ""}{formatKshs(totals.net)}
            </div>
          </div>
        </div>
        
        <Select value={dateRange} onValueChange={setDateRange}>
          <SelectTrigger className="w-[180px] h-10 rounded-xl bg-white border-slate-200 font-semibold text-slate-700 shadow-sm focus:ring-indigo-500">
            <SelectValue placeholder="Select timeframe" />
          </SelectTrigger>
          <SelectContent className="rounded-xl border-slate-200">
            <SelectItem value="all">Lifetime Report</SelectItem>
            <SelectItem value="7">Past Week</SelectItem>
            <SelectItem value="30">Past Month</SelectItem>
            <SelectItem value="90">Past Quarter</SelectItem>
          </SelectContent>
        </Select>
      </CardHeader>

      <CardContent className="px-6 py-8">
        {chartData.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-[400px] text-slate-400 space-y-4">
            <div className="w-12 h-12 rounded-full bg-slate-50 flex items-center justify-center border border-slate-100">
               📭
            </div>
            <p className="text-sm font-medium italic">No data found for this period</p>
          </div>
        ) : (
          <div className="h-[400px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 10, right: 10, left: 20, bottom: 0 }}
              >
                <CartesianGrid 
                  vertical={false} 
                  stroke="#f8fafc" 
                  strokeDasharray="0" 
                />
                <XAxis
                  dataKey="name"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "#94a3b8", fontWeight: 700 }}
                  dy={15}
                  interval={0}
                />
                <YAxis
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "#94a3b8", fontWeight: 700 }}
                  tickFormatter={(val) => formatKshs(val >= 1000 ? (val/1000).toFixed(0) + 'k' : val)}
                  width={60}
                />
                <Tooltip 
                  content={<CustomTooltip />} 
                  cursor={{ fill: "#f1f5f9", radius: 12 }} 
                  animationDuration={300}
                />
                <Bar 
                  dataKey="amount" 
                  radius={[10, 10, 10, 10]} 
                  barSize={40}
                >
                  {chartData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      // Overriding standard colors with a more professional gradient-like feel
                      fill={index % 2 === 0 ? "#6366f1" : "#818cf8"} 
                      className="hover:opacity-80 transition-all duration-300 cursor-pointer"
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default AccountChart;