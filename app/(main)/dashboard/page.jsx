import React, { Suspense } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, Wallet, TrendingUp, AlertCircle } from "lucide-react";
import { getDashboardData, getUserAccounts } from "@/actions/dashboard";
import { getCurrentBudget } from "@/actions/budget";
import { checkUser } from "@/lib/checkUser";
import AccountCard from "./_components/account-card";
import DashboardOverview from "./_components/transaction-overview";
import CreateAccountDrawer from "@/components/create-account-drawer";
import BudgetProgress from "./_components/budget-progress";
import TaxModule from "./_components/tax-module";
import FinancialHealthScore from "./_components/financial-health-score";

export default async function DashboardPage() {
  // 1. Authenticate User and sync with Database
  const user = await checkUser();
  
  // 2. Fetch all data in parallel for performance
  // Using a try-catch pattern inside the parallel fetch to handle partial failures
  const [accounts, dashboardData, budgetData] = await Promise.all([
    getUserAccounts().catch((err) => {
      console.error("Failed to fetch accounts:", err);
      return [];
    }),
    getDashboardData().catch((err) => {
      console.error("Failed to fetch dashboard data:", err);
      return { transactions: [] };
    }),
    getCurrentBudget().catch((err) => {
      console.error("Failed to fetch budget:", err);
      return null;
    }),
  ]);

  const transactions = dashboardData?.transactions || [];

  return (
    <div className="space-y-10 pb-20 px-4 md:px-0">
      {/* LAYOUT NOTE: 
          We use a standard spacing container. 
          The CreateAccountDrawer is initialized here and passed 
          the triggers as children.
      */}

      {/* --- BUDGET TRACKING SECTION --- */}
      <section className="animate-in fade-in slide-in-from-top-4 duration-500">
        <BudgetProgress 
          initialBudget={budgetData?.budget} 
          currentExpenses={budgetData?.currentExpenses || 0} 
        />
      </section>

      {/* --- ANALYTICS SECTION --- */}
      <section className="grid grid-cols-1 gap-8">
        <Suspense fallback={
          <div className="h-[450px] w-full bg-slate-50 rounded-[2.5rem] animate-pulse border border-slate-100 flex items-center justify-center text-slate-400 font-medium">
            Loading your financial overview...
          </div>
        }>
          <DashboardOverview 
            accounts={accounts || []} 
            transactions={transactions}
          />
        </Suspense>
        
        {/* KRA ESTIMATOR MODULE */}
        <section className="animate-in fade-in slide-in-from-bottom-2 duration-700">
           <TaxModule />
        </section>

        {/* FINANCIAL HEALTH SCORE MODULE */}
        <section className="animate-in fade-in slide-in-from-bottom-4 duration-700">
           <FinancialHealthScore />
        </section>
      </section>

      {/* --- VAULTS SECTION --- */}
      <section className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
             <div className="p-2.5 bg-indigo-600 rounded-2xl shadow-xl shadow-indigo-100 ring-4 ring-indigo-50">
                <Wallet className="text-white h-6 w-6" />
             </div>
             <div>
               <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                Your Vaults
              </h2>
              <p className="text-sm font-bold text-slate-500 uppercase tracking-wider">
                Managed Accounts
              </p>
             </div>
          </div>
          
          {/* Main Action Trigger */}
          <CreateAccountDrawer>
            <button 
              type="button"
              className="group flex items-center justify-center gap-2 bg-slate-950 text-white px-6 py-3.5 rounded-2xl font-black hover:bg-indigo-600 transition-all shadow-2xl shadow-slate-200 active:scale-95 cursor-pointer z-10"
            >
              <Plus size={22} className="group-hover:rotate-90 transition-transform duration-300" />
              <span>Initialize New Vault</span>
            </button>
          </CreateAccountDrawer>
        </div>

        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {/* Static "Add" Card Trigger */}
          <CreateAccountDrawer>
            <Card className="group cursor-pointer border-4 border-dashed border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 transition-all rounded-[2.5rem] shadow-none h-[240px] flex items-center justify-center bg-white overflow-hidden relative">
              <CardContent className="flex flex-col items-center justify-center text-slate-400 group-hover:text-indigo-600 transition-colors p-0 z-10">
                <div className="p-5 rounded-3xl bg-slate-100 group-hover:bg-indigo-100 mb-4 transition-all duration-300 group-hover:scale-110">
                  <Plus className="h-10 w-10" />
                </div>
                <p className="font-black text-xl tracking-tight mb-1">Add New Vault</p>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Connect Wealth Source</p>
              </CardContent>
              {/* Subtle background decoration */}
              <div className="absolute -bottom-6 -right-6 h-24 w-24 bg-slate-50 rounded-full group-hover:bg-indigo-50 transition-colors" />
            </Card>
          </CreateAccountDrawer>

          {/* User Accounts Mapping */}
          {accounts.length > 0 ? (
            accounts.map((account) => (
              <AccountCard key={account.id} account={account} />
            ))
          ) : (
            <div className="md:col-span-2 lg:col-span-2 flex flex-col items-center justify-center p-10 border-2 border-slate-100 rounded-[2.5rem] bg-slate-50/50">
               <AlertCircle className="h-10 w-10 text-slate-300 mb-3" />
               <p className="text-slate-500 font-bold italic">No active vaults found. Initialize one to start tracking.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}