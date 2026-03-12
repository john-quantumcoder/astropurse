"use client";

import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { ArrowUpRight, ArrowDownRight, Wallet, CreditCard, Building2 } from "lucide-react";
import Link from "next/link";
import React, { useEffect } from "react";
import useFetch from "@/hooks/use-fetch"; 
import { updateDefaultAccount } from "@/actions/accounts";
import { formatKshs } from "@/lib/utils";
import { toast } from "sonner";

const AccountCard = ({ account }) => {
  const { name, type, balance, id, isDefault } = account;

  const {
    loading: updateDefaultLoading,
    fn: updateDefaultFn,
    data: updatedAccount,
    error,
  } = useFetch(updateDefaultAccount);

  // LOGIC PRESERVED: Handles the toggle for default account
  const handleDefaultChange = async (event) => {
    if (isDefault) {
      toast.warning("You need at least 1 default account");
      return; 
    }
    await updateDefaultFn(id);
  };

  useEffect(() => {
    if (updatedAccount?.success) {
      toast.success("Default account updated successfully");
    }
  }, [updatedAccount]);

  useEffect(() => {
    if (error) {
      toast.error(error.message || "Failed to update default account");
    }
  }, [error]);

  // Helper to pick a professional icon based on account type
  const getAccountIcon = () => {
    switch (type.toUpperCase()) {
      case "SAVINGS": return <Wallet className="h-5 w-5 text-indigo-500" />;
      case "CURRENT": return <Building2 className="h-5 w-5 text-indigo-500" />;
      default: return <CreditCard className="h-5 w-5 text-indigo-500" />;
    }
  };

  return (
    <Card className={`group relative overflow-hidden transition-all duration-300 hover:scale-[1.02] border-slate-100 hover:border-indigo-200 shadow-sm hover:shadow-[0_20px_40px_-15px_rgba(0,0,0,0.1)] rounded-3xl bg-white ${isDefault ? 'ring-2 ring-indigo-500 ring-offset-2' : ''}`}>
      
      {/* GLOSSY DEFAULT TOGGLE AREA */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-2 bg-slate-50/80 backdrop-blur-sm py-1.5 px-3 rounded-full border border-slate-100 group-hover:bg-indigo-50 transition-colors">
        <span className={`text-[10px] font-black uppercase tracking-tighter ${isDefault ? 'text-indigo-600' : 'text-slate-400'}`}>
          {isDefault ? 'Primary' : 'Set Main'}
        </span>
        <Switch
          checked={isDefault}
          onCheckedChange={handleDefaultChange}
          disabled={updateDefaultLoading}
          className="data-[state=checked]:bg-indigo-600 scale-75 origin-right"
        />
      </div>

      <Link href={`/account/${id}`} className="block">
        <CardHeader className="space-y-4 pb-4 pt-6">
          <div className="p-2.5 w-fit rounded-xl bg-slate-50 group-hover:bg-indigo-100/50 transition-colors">
            {getAccountIcon()}
          </div>
          <div className="space-y-1">
            <CardTitle className="text-lg font-extrabold text-slate-800 tracking-tight capitalize group-hover:text-indigo-600 transition-colors">
              {name}
            </CardTitle>
            <div className="inline-flex px-2 py-0.5 rounded-md bg-slate-100 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
               {type} Account
            </div>
          </div>
        </CardHeader>

        <CardContent className="pb-6">
          <div className="flex flex-col">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Available Balance</span>
            <div className="text-xl font-black text-slate-900 tracking-tighter mt-1">
              {formatKshs(balance)}
            </div>
          </div>
        </CardContent>

        <CardFooter className="flex justify-between items-center py-4 bg-slate-50/50 border-t border-slate-50">
          <div className="flex gap-4">
            <div className="flex items-center gap-1 group/stat">
              <div className="p-1 rounded-full bg-emerald-100 group-hover/stat:bg-emerald-500 transition-colors">
                <ArrowUpRight className="h-3 w-3 text-emerald-600 group-hover/stat:text-white" />
              </div>
              <span className="text-[11px] font-bold text-slate-500">Income</span>
            </div>

            <div className="flex items-center gap-1 group/stat">
              <div className="p-1 rounded-full bg-rose-100 group-hover/stat:bg-rose-500 transition-colors">
                <ArrowDownRight className="h-3 w-3 text-rose-600 group-hover/stat:text-white" />
              </div>
              <span className="text-[11px] font-bold text-slate-500">Expense</span>
            </div>
          </div>

          <div className="text-[11px] font-black text-indigo-600 bg-indigo-50 px-2 py-1 rounded-lg">
            {account._count?.transactions || 0} TXS
          </div>
        </CardFooter>
      </Link>
    </Card>
  );
};

export default AccountCard;