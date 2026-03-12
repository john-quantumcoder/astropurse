"use client";

import React, { useState, useEffect } from "react";
import { 
  Drawer, 
  DrawerContent, 
  DrawerHeader, 
  DrawerTitle, 
  DrawerTrigger,
  DrawerDescription,
  DrawerFooter // Added this for the buttons
} from "@/components/ui/drawer";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch"; 
import { z } from "zod";
import useFetch from "@/hooks/use-fetch";
import { Loader2, Wallet, ShieldCheck, Info, X } from "lucide-react"; 
import { toast } from "sonner";
import { createAccount } from "@/actions/dashboard"; 
import { Button } from "@/components/ui/button";

const accountSchema = z.object({
  name: z.string().min(1, "Account name is required").max(50, "Name is too long"),
  type: z.enum(["CURRENT", "SAVINGS"]),
  balance: z.string().min(1, "Initial balance is required"),
  isDefault: z.boolean().default(false),
});

const CreateAccountDrawer = ({ children }) => {
  const [open, setOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm({
    resolver: zodResolver(accountSchema),
    defaultValues: {
      name: "",
      type: "CURRENT",
      balance: "",
      isDefault: false,
    },
  });

  const currentType = watch("type");
  const currentIsDefault = watch("isDefault");

  const {
    data: newAccount,
    error,
    fn: createAccountFn,
    loading: createAccountLoading,
  } = useFetch(createAccount);

  useEffect(() => {
    if (newAccount && !createAccountLoading) {
      toast.success("New vault created successfully");
      reset();
      setOpen(false);
    }
  }, [createAccountLoading, newAccount, reset]);

  useEffect(() => {
    if (error) {
      toast.error(error.message || "Failed to create account");
    }
  }, [error]);

  const onSubmit = async (data) => {
    try {
      await createAccountFn(data);
    } catch (err) {
      console.error("Submission Error:", err);
    }
  };

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>
        {children}
      </DrawerTrigger>

      {isMounted && (
        <DrawerContent className="bg-white border-t border-slate-200 z-[100] max-h-[92vh]">
          {/* Added overflow-y-auto to allow scrolling down to the buttons */}
          <div className="mx-auto w-full max-w-md overflow-y-auto px-8">
            
            <DrawerHeader className="items-center text-center pt-10 pb-6 border-b border-slate-50 mb-6 relative px-0">
              <div className="p-4 bg-indigo-600 rounded-2xl mb-4 text-white shadow-lg shadow-indigo-200 animate-in zoom-in-50 duration-500">
                <Wallet className="h-7 w-7" />
              </div>
              <DrawerTitle className="text-3xl font-black text-slate-950 tracking-tight mb-2">
                Initialize New Vault
              </DrawerTitle>
              <DrawerDescription className="font-semibold text-slate-600 max-w-[280px] mx-auto leading-relaxed">
                Set up a new account or wallet to track your wealth with precision.
              </DrawerDescription>
              
              <button 
                onClick={() => setOpen(false)}
                className="absolute top-4 right-0 p-2 text-slate-400 hover:text-slate-950 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </DrawerHeader>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-7 pb-32">
              <div className="space-y-2.5">
                <label htmlFor="name" className="text-[11px] font-black uppercase tracking-[0.15em] text-slate-800 flex items-center gap-2">
                  Vault Name <span className="text-indigo-500">*</span>
                </label>
                <Input
                  id="name"
                  placeholder="e.g., M-Pesa, KCB Savings"
                  className={`h-12 rounded-xl border-slate-300 text-slate-900 font-medium focus:border-indigo-600 ${errors.name ? 'border-rose-500 bg-rose-50/50' : 'bg-white'}`}
                  {...register("name")}
                />
                {errors.name && (
                  <p className="text-[11px] font-bold text-rose-600 uppercase tracking-tight flex items-center gap-1 mt-1">
                    <Info className="h-3 w-3" /> {errors.name.message}
                  </p>
                )}
              </div>

              <div className="space-y-2.5">
                <label htmlFor="type" className="text-[11px] font-black uppercase tracking-[0.15em] text-slate-800">
                  Vault Type
                </label>
                <Select onValueChange={(value) => setValue("type", value)} defaultValue={currentType}>
                  <SelectTrigger id="type" className="h-12 rounded-xl border-slate-300 text-slate-900 font-semibold bg-white">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border-slate-200 shadow-2xl p-1 bg-white">
                    <SelectItem value="CURRENT" className="rounded-lg py-3 font-medium">Current / Checking</SelectItem>
                    <SelectItem value="SAVINGS" className="rounded-lg py-3 font-medium">Savings Account</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2.5">
                <label htmlFor="balance" className="text-[11px] font-black uppercase tracking-[0.15em] text-slate-800">
                  Initial Balance (Ksh)
                </label>
                <div className="relative group">
                  <Input
                    id="balance"
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    className={`h-12 rounded-xl border-slate-300 text-slate-950 font-bold text-lg focus:border-indigo-600 ${errors.balance ? 'border-rose-500 bg-rose-50/50' : 'bg-white'}`}
                    {...register("balance")}
                  />
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-black text-xs pointer-events-none">KSH</div>
                </div>
                {errors.balance && (
                  <p className="text-[11px] font-bold text-rose-600 uppercase tracking-tight flex items-center gap-1 mt-1">
                    <Info className="h-3 w-3" /> {errors.balance.message}
                  </p>
                )}
              </div>

              <div className={`flex items-center justify-between rounded-2xl border p-5 transition-all duration-300 ${currentIsDefault ? 'border-indigo-200 bg-indigo-50/30' : 'border-slate-200 bg-slate-100/50'}`}>
                <div className="space-y-1">
                  <label htmlFor="isDefault" className="text-sm font-black text-slate-950 cursor-pointer flex items-center gap-2">
                    Set as Primary <ShieldCheck className={`h-4 w-4 ${currentIsDefault ? 'text-indigo-600' : 'text-slate-400'}`} />
                  </label>
                  <p className="text-[11px] text-slate-700 font-bold leading-tight max-w-[220px]">This will be your default source for all new smart transactions.</p>
                </div>
                <Switch id="isDefault" onCheckedChange={(checked) => setValue("isDefault", checked)} checked={currentIsDefault} />
              </div>

              {/* STICKY ACTION FOOTER: This ensures the buttons stay visible even when scrolling */}
              <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-100 p-6 flex gap-4 max-w-md mx-auto z-20">
                <Button
                  type="button"
                  variant="ghost"
                  className="flex-1 h-14 rounded-2xl font-black text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-all"
                  onClick={() => setOpen(false)}
                >
                  Cancel
                </Button>
                
                <Button 
                  type="submit" 
                  className="flex-1 h-14 rounded-2xl font-black bg-slate-950 hover:bg-black text-white shadow-2xl shadow-slate-200 transition-all active:scale-95"
                  disabled={createAccountLoading}
                >
                  {createAccountLoading ? (
                    <div className="flex items-center gap-2">
                      <Loader2 className="h-5 w-5 animate-spin" />
                      <span>Processing...</span>
                    </div>
                  ) : (
                    "Initialize Vault"
                  )}
                </Button>
              </div>
            </form>
          </div>
        </DrawerContent>
      )}
    </Drawer>
  );
};

export default CreateAccountDrawer;