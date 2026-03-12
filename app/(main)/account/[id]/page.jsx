import { getAccountWithTransactions } from "@/actions/accounts";
import { notFound } from "next/navigation";
import React, { Suspense } from "react";
import TransactionTable from "../_components/transaction-table";
import AccountChart from "../_components/account-chart";
import MpesaScanner from "../_components/mpesa-scanner";
import { BarLoader } from "react-spinners";
import { ArrowLeft, Wallet, TrendingUp, Layers } from "lucide-react";
import Link from "next/link";
import { formatKshs } from "@/lib/utils";

const AccountsPage = async ({ params }) => {
  // Await params to safely access the dynamic [id]
  const { id } = await params;

  // Fetch account data using the server action
  const accountData = await getAccountWithTransactions(id);

  // If no account is found, trigger the Next.js notFound page
  if (!accountData) {
    notFound();
  }

  const { transactions, _count } = accountData;

  return (
    <div className="min-h-screen bg-white">
      {/* HEADER SECTION - PROFESSIONAL/CORPORATE REDESIGN */}
      <div className="relative border-b border-slate-100 bg-slate-50/30 pb-12 pt-10">
        {/* Subtle Decorative Element */}
        <div className="absolute top-0 right-0 p-8 opacity-5">
           <Wallet size={200} />
        </div>

        <div className="container mx-auto px-6">
          <Link 
            href="/dashboard" 
            className="flex items-center gap-2 text-sm font-bold text-indigo-600 mb-8 hover:gap-3 transition-all group"
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            Back to Overview
          </Link>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-indigo-600 rounded-2xl shadow-lg shadow-indigo-100">
                  <Layers className="h-6 w-6 text-white" />
                </div>
                <Badge variant="secondary" className="bg-indigo-50 text-indigo-700 hover:bg-indigo-50 border-none font-bold px-3">
                  {accountData.type.toUpperCase()} ACCOUNT
                </Badge>
              </div>
              
              <h1 className="text-4xl md:text-6xl font-black text-slate-900 tracking-tight capitalize">
                {accountData.name}
              </h1>
              
              <p className="text-slate-500 font-medium max-w-md">
                Detailed financial analysis and transaction history for your {accountData.name} account.
              </p>
            </div>

            <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-[0_20px_50px_rgba(0,0,0,0.04)] min-w-[300px] relative overflow-hidden group">
               {/* Decorative Gradient Flare */}
               <div className="absolute -top-10 -right-10 w-32 h-32 bg-indigo-50 rounded-full blur-3xl group-hover:bg-indigo-100 transition-colors" />
               
               <p className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] mb-2 relative z-10">
                 Current Balance
               </p>
               <div className="mt-2 text-4xl font-black text-slate-900 tracking-tighter relative z-10">
                 {formatKshs(accountData.balance)}
               </div>
               
               <div className="mt-4 flex items-center gap-2 text-emerald-600 font-bold text-sm relative z-10">
                 <div className="flex items-center justify-center w-5 h-5 rounded-full bg-emerald-100">
                    <TrendingUp className="h-3 w-3" />
                 </div>
                 {_count.transactions} total activities logged
               </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-12">
        {/* M-PESA UPLOAD SECTION */}
        <section className="mb-12">
          <div className="flex items-center gap-2 mb-6">
            <div className="h-1 w-12 bg-emerald-500 rounded-full" />
            <h2 className="text-sm font-black text-slate-900 uppercase tracking-widest">
              Smart Import
            </h2>
          </div>
          <MpesaScanner accountId={id} />
        </section>

        {/* CHART SECTION - EMBEDDED IN A GLASS CONTAINER */}
        <section className="mb-16">
          <div className="flex items-center gap-2 mb-6">
            <div className="h-1 w-12 bg-indigo-600 rounded-full" />
            <h2 className="text-sm font-black text-slate-900 uppercase tracking-widest">
              Performance Analytics
            </h2>
          </div>
          
          <Suspense
            fallback={
              <div className="h-[400px] flex flex-col items-center justify-center bg-slate-50 rounded-3xl border border-dashed border-slate-200">
                <BarLoader width={"200px"} color="#4f46e5" />
                <p className="mt-4 text-xs font-bold text-slate-400 uppercase tracking-tighter">Analyzing Transactions...</p>
              </div>
            }
          >
            <AccountChart transactions={transactions} />
          </Suspense>
        </section>

        {/* TRANSACTIONS TABLE SECTION */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-1 w-12 bg-slate-300 rounded-full" />
              <h2 className="text-sm font-black text-slate-900 uppercase tracking-widest">
                Transaction Ledger
              </h2>
            </div>
          </div>

          <Suspense
            fallback={
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-16 w-full bg-slate-50 animate-pulse rounded-xl" />
                ))}
              </div>
            }
          >
            <TransactionTable transactions={transactions} />
          </Suspense>
        </section>
      </div>
    </div>
  );
};

// Simple Badge component if not already in your UI folder, 
// otherwise import it from "@/components/ui/badge"
const Badge = ({ children, className }) => (
  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 ${className}`}>
    {children}
  </span>
);

export default AccountsPage;