"use client";

import React, { useState, useEffect } from "react";
import { format, isSameMonth, isSameYear } from "date-fns";
import { ArrowUpRight, ArrowDownRight, History, PieChart as PieIcon, Wallet } from "lucide-react";
import { cn, formatKshs } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip, Legend } from "recharts";

const COLORS = ["#4f46e5", "#10b981", "#f43f5e", "#f59e0b", "#6366f1", "#06b6d4", "#8b5cf6"];

const DashboardOverview = ({ accounts = [], transactions = [] }) => {
  // 1. Initialize state with default or first account
  const [selectedAccountId, setSelectedAccountId] = useState(
    accounts.find((a) => a.isDefault)?.id || accounts[0]?.id || ""
  );

  // 2. Filter transactions for the selected account
  const accountTransactions = transactions.filter(
    (t) => t.accountId === selectedAccountId
  );

  // 3. Recent Activity: Sort by date (Newest First)
  const recentTransactions = [...accountTransactions]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  // 4. Monthly Expense Logic with Fallback
  const currentDate = new Date();
  
  // Filter for exact current month
  const currentMonthExpenses = accountTransactions.filter((t) => {
    const tDate = new Date(t.date);
    return t.type === "EXPENSE" && isSameMonth(tDate, currentDate) && isSameYear(tDate, currentDate);
  });

  // FALLBACK: If current month is empty, use all expenses for this account
  const displayExpenses = currentMonthExpenses.length > 0 
    ? currentMonthExpenses 
    : accountTransactions.filter(t => t.type === "EXPENSE");

  // Group by category
  const expensesByCategory = displayExpenses.reduce((acc, transaction) => {
    const category = transaction.category || "Uncategorized";
    acc[category] = (acc[category] || 0) + Number(transaction.amount);
    return acc;
  }, {});

  const pieChartData = Object.entries(expensesByCategory).map(([category, amount]) => ({
    name: category,
    value: amount,
  }));

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {/* --- RECENT TRANSACTIONS MODULE --- */}
      <Card className="rounded-[2rem] border-none shadow-xl bg-white/80 backdrop-blur-md overflow-hidden flex flex-col">
        <CardHeader className="flex flex-row items-center justify-between border-b border-slate-50 bg-slate-50/50 pb-4 px-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600 rounded-2xl shadow-lg shadow-indigo-200">
              <History className="h-5 w-5 text-white" />
            </div>
            <div>
              <CardTitle className="text-lg font-bold text-slate-900">Recent Activity</CardTitle>
              <CardDescription className="text-[10px] font-black uppercase tracking-tighter text-indigo-500/60">Live Ledger</CardDescription>
            </div>
          </div>
          
          <Select value={selectedAccountId} onValueChange={setSelectedAccountId}>
            <SelectTrigger className="w-[160px] h-10 bg-white rounded-xl border-slate-200 text-xs font-bold shadow-sm focus:ring-indigo-500">
              <Wallet className="h-3.5 w-3.5 mr-2 text-indigo-500" />
              <SelectValue placeholder="Select account" />
            </SelectTrigger>
            <SelectContent className="rounded-2xl border-none shadow-2xl">
              {accounts.map((account) => (
                <SelectItem key={account.id} value={account.id} className="text-xs font-bold py-3">
                  {account.name.toUpperCase()}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardHeader>

        <CardContent className="p-6 flex-grow">
          <div className="space-y-3">
            {recentTransactions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-slate-300">
                <History className="h-12 w-12 mb-3 opacity-20" />
                <p className="text-sm font-bold">No activity in this vault</p>
              </div>
            ) : (
              recentTransactions.map((transaction, index) => (
                <div key={transaction.id} className="flex items-center justify-between p-4 rounded-2xl hover:bg-slate-50 transition-all group">
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      "w-12 h-12 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110",
                      transaction.type === "EXPENSE" ? "bg-rose-50 text-rose-500" : "bg-emerald-50 text-emerald-500"
                    )}>
                      {transaction.type === "EXPENSE" ? <ArrowDownRight size={20} /> : <ArrowUpRight size={20} />}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-800">{transaction.description || "Untitled"}</p>
                      <p className="text-[11px] font-bold text-slate-400">
                        {format(new Date(transaction.date), "MMM d, yyyy")} • <span className="text-indigo-400">{transaction.category}</span>
                      </p>
                    </div>
                  </div>
                  <p className={cn(
                    "text-sm font-black",
                    transaction.type === "EXPENSE" ? "text-rose-500" : "text-emerald-500"
                  )}>
                    {transaction.type === "EXPENSE" ? "-" : "+"} {formatKshs(transaction.amount)}
                  </p>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* --- EXPENSE BREAKDOWN MODULE --- */}
      <Card className="rounded-[2rem] border-none shadow-xl bg-white/80 backdrop-blur-md overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between border-b border-slate-50 bg-slate-50/50 pb-4 px-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600 rounded-2xl shadow-lg shadow-indigo-200">
              <PieIcon className="h-5 w-5 text-white" />
            </div>
            <div>
              <CardTitle className="text-lg font-bold text-slate-900">Spending Mix</CardTitle>
              <CardDescription className="text-[10px] font-black uppercase tracking-tighter text-indigo-500/60">
                {currentMonthExpenses.length > 0 ? "Current Month" : "All-Time Analysis"}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="pt-10 px-6">
          {pieChartData.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-300">
              <PieIcon className="h-12 w-12 mb-3 opacity-20" />
              <p className="text-sm font-bold">No expenses logged yet</p>
            </div>
          ) : (
            <div className="h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieChartData}
                    cx="50%" cy="45%"
                    innerRadius={80} outerRadius={110}
                    paddingAngle={8}
                    dataKey="value"
                    stroke="none"
                  >
                    {pieChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)', padding: '12px' }}
                    itemStyle={{ fontWeight: '800', fontSize: '12px' }}
                    formatter={(value) => formatKshs(value)}
                  />
                  <Legend 
                    verticalAlign="bottom" align="center"
                    iconType="circle"
                    formatter={(value) => <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{value}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default DashboardOverview;