"use client";

import { useState, useEffect, useMemo } from "react"; // Added useMemo here
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { transactionSchema } from "@/app/lib/schema";
import { createTransaction, updateTransaction } from "@/actions/transaction";
import { getUserCategories, approveSuggestedCategory } from "@/actions/categories";
import useFetch from "@/hooks/use-fetch";
import { useRouter, useSearchParams } from "next/navigation";
import { format } from "date-fns";
import { CalendarIcon, Loader2, Camera, Sparkles, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { formatKshs } from "@/lib/utils";
import { ArrowRightLeft } from "lucide-react";

// UI Components
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { SelectInput } from "@/components/ui/select-input";
import { Switch } from "@/components/ui/switch";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import CreateAccountDrawer from "@/components/create-account-drawer";
import ReceiptScanner from "./receipt-scanner";
import AIScanner from "@/components/ai-scanner";
import { Badge } from "@/components/ui/badge";

/**
 * AddTransactionForm Component
 * Handles both creation and editing of transactions with support for
 * receipt scanning, recurring schedules, and real-time category filtering.
 */
const AddTransactionForm = ({ 
  accounts, 
  categories, 
  editMode = false, 
  initialData = null 
}) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const [currency, setCurrency] = useState("KES");
  const [exchangeRate, setExchangeRate] = useState(null);
  const [isFetchingRate, setIsFetchingRate] = useState(false);

  // New states for AI scanning and category approval
  const [scanResults, setScanResults] = useState(null);
  const [categorySuggestions, setCategorySuggestions] = useState([]);
  const [approvedCategories, setApprovedCategories] = useState([]);
  const [isScanning, setIsScanning] = useState(false);
  const [aiGeneratedFields, setAiGeneratedFields] = useState(new Set()); // Track AI-generated fields

  // Fetch exchange rate when USD is selected
  useEffect(() => {
    if (currency === "USD" && !exchangeRate) {
      const fetchRate = async () => {
        setIsFetchingRate(true);
        try {
          const res = await fetch("https://open.er-api.com/v6/latest/USD");
          const data = await res.json();
          if (data && data.rates && data.rates.KES) {
            setExchangeRate(data.rates.KES);
            toast.success(`Live Rate: 1 USD = ${data.rates.KES.toFixed(2)} KES`);
          }
        } catch (error) {
          toast.error("Failed to fetch exchange rate, defaulting to 130 KES");
          setExchangeRate(130); // Safe fallback
        } finally {
          setIsFetchingRate(false);
        }
      };
      fetchRate();
    }
  }, [currency, exchangeRate]);

  // Initialize React Hook Form with Zod validation
  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    getValues,
    watch,
    reset,
  } = useForm({
    resolver: zodResolver(transactionSchema),
    defaultValues: editMode && initialData 
      ? { 
          type: initialData.type,
          amount: initialData.amount.toString(),
          description: initialData.description || "",
          accountId: initialData.accountId,
          category: initialData.category,
          date: new Date(initialData.date),
          isRecurring: initialData.isRecurring,
          recurringInterval: initialData.recurringInterval || "",
        } 
      : {
          type: "EXPENSE",
          amount: "",
          description: "",
          accountId: accounts.find((ac) => ac.isDefault)?.id || accounts[0]?.id,
          date: new Date(),
          isRecurring: false,
          recurringInterval: "",
        },
  });

  // API interaction hook for creating or updating transactions
  const {
    loading: transactionLoading,
    fn: transactionFn,
    data: transactionResult,
  } = useFetch(editMode ? updateTransaction : createTransaction);

  // Watch form fields for conditional rendering and filtering
  const type = watch("type");
  const isRecurring = watch("isRecurring");
  const date = watch("date");
  const selectedCategory = watch("category");
  const selectedAccountId = watch("accountId");
  const selectedInterval = watch("recurringInterval");

  // Filter categories based on transaction type (Income/Expense)
  const filteredCategories = useMemo(() => {
    return categories.filter((category) => category.type === type);
  }, [categories, type]);

  // Handle data returned from the new AI Scanner
  const handleAIScanComplete = async (scannedData, suggestions) => {
    setScanResults(scannedData);
    setCategorySuggestions(suggestions || []);
    
    if (scannedData) {
      // Handle single receipt or M-Pesa statement
      if (Array.isArray(scannedData)) {
        // M-Pesa statement with multiple transactions
        toast.success(`Detected ${scannedData.length} transactions from M-Pesa statement`);
        // Auto-fill with first transaction
        const firstTransaction = scannedData[0];
        fillFormFromTransaction(firstTransaction);
      } else {
        // Single receipt
        fillFormFromTransaction(scannedData);
      }
    }
  };

  const fillFormFromTransaction = (transaction) => {
    // Track which fields are AI-generated
    const aiFields = new Set();
    
    if (transaction.amount) {
      setValue("amount", transaction.amount.toString());
      aiFields.add("amount");
    }
    if (transaction.date) {
      setValue("date", new Date(transaction.date));
      aiFields.add("date");
    }
    if (transaction.description) {
      setValue("description", transaction.description);
      aiFields.add("description");
    }
    if (transaction.type) {
      setValue("type", transaction.type);
      aiFields.add("type");
    }
    
    if (transaction.category) {
      const matchedCategory = filteredCategories.find(
        (cat) => 
          cat.id === transaction.category ||
          cat.name.toLowerCase() === transaction.category.toLowerCase()
      );
      if (matchedCategory) {
        setValue("category", matchedCategory.id);
        aiFields.add("category");
      }
    }
    
    setAiGeneratedFields(aiFields);
  };

  const handleApproveCategory = async (suggestion) => {
    try {
      const result = await approveSuggestedCategory(
        suggestion.name, 
        suggestion.type, 
        suggestion.reason
      );
      
      if (result.success) {
        toast.success(`Category "${suggestion.name}" approved and added!`);
        setApprovedCategories(prev => [...prev, suggestion.name]);
        
        // Auto-select the new category
        if (scanResults && !Array.isArray(scanResults)) {
          setValue("type", suggestion.type);
          // Refresh categories and set the new category
          setTimeout(() => {
            setValue("category", result.category.id);
          }, 500);
        }
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      toast.error("Failed to approve category");
    }
  };

  // Ensure category is cleared if it doesn't match the new transaction type
  useEffect(() => {
    const currentCategory = getValues("category");
    if (currentCategory) {
      const isValid = filteredCategories.some((cat) => cat.id === currentCategory);
      if (!isValid) setValue("category", "");
    }
  }, [type, filteredCategories, setValue, getValues]);

  // Handle successful form submission
  useEffect(() => {
    if (transactionResult?.success && !transactionLoading) {
      toast.success(
        editMode 
          ? "Transaction updated successfully" 
          : "Transaction created successfully"
      );
      reset();
      router.push(`/account/${transactionResult.data.accountId}`);
    }
  }, [transactionResult, transactionLoading, editMode, reset, router]);

  // Main submission handler
  const onSubmit = async (data) => {
    let finalAmount = parseFloat(data.amount);

    if (currency === "USD") {
      if (!exchangeRate) {
        toast.error("Exchange rate not ready. Please wait.");
        return;
      }
      finalAmount = finalAmount * exchangeRate;
    }

    const formData = {
      ...data,
      amount: finalAmount,
      recurringInterval: data.isRecurring ? data.recurringInterval : null,
    };

    if (editMode) {
      transactionFn(editId, formData);
    } else {
      transactionFn(formData);
    }
  };

  return (
    <form 
      onSubmit={handleSubmit(onSubmit, (formErrors) => {
        console.error("Form Validation Errors:", formErrors);
      })} 
      className="space-y-6 transaction-form-container"
    >
      {/* AI Scanner Section - Only visible in creation mode */}
      {!editMode && (
        <div className="bg-gradient-to-br from-indigo-50/50 via-purple-50/50 to-pink-50/50 p-6 rounded-2xl border-2 border-dashed border-indigo-200">
          <div className="text-center mb-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-gradient-to-r from-indigo-100 to-purple-100 rounded-full mb-2">
              <Sparkles className="h-4 w-4 text-indigo-600" />
              <span className="text-sm font-medium text-indigo-700">AI-Powered Scanner</span>
            </div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Speed up entry with intelligent scanning
            </p>
          </div>
          
          <AIScanner onScanComplete={handleAIScanComplete} />

          {/* Category Approval Section */}
          {categorySuggestions.length > 0 && (
            <div className="mt-6 space-y-3">
              <p className="text-sm font-medium text-indigo-700 flex items-center gap-2">
                <Sparkles className="h-4 w-4" />
                Astro Suggests New Categories
              </p>
              {categorySuggestions
                .filter(suggestion => !approvedCategories.includes(suggestion.name))
                .map((suggestion, index) => (
                  <div 
                    key={index}
                    className="flex items-center justify-between p-3 bg-white rounded-lg border border-indigo-200 shadow-sm"
                  >
                    <div className="flex items-center gap-3">
                      <Badge 
                        variant={suggestion.type === "INCOME" ? "default" : "secondary"}
                        className={suggestion.type === "INCOME" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}
                      >
                        {suggestion.type}
                      </Badge>
                      <div>
                        <p className="font-medium text-sm">{suggestion.name}</p>
                        <p className="text-xs text-muted-foreground">{suggestion.reason}</p>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => handleApproveCategory(suggestion)}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white"
                    >
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Approve & Add
                    </Button>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* Amount Input */}
      <div className="space-y-2">
        <div className="flex justify-between">
          <label className="text-sm font-medium">Amount</label>
          <button
            type="button"
            onClick={() => setCurrency(currency === "KES" ? "USD" : "KES")}
            className="text-xs text-indigo-600 hover:underline font-medium"
          >
            {currency === "KES" ? "Enter in USD" : "Enter in KES"}
          </button>
        </div>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400 pointer-events-none">
            {currency === "USD" ? "$" : "Ksh"}
          </span>
          <Input 
            type="number" 
            step="0.01" 
            placeholder="0.00" 
            {...register("amount")} 
            className="text-lg font-semibold pl-10"
            disabled={isFetchingRate}
          />
        </div>
        {errors.amount && <p className="text-sm text-red-500">{errors.amount.message}</p>}
      </div>

      {/* Transaction Type Selection */}
      <SelectInput
        label="Transaction Type"
        value={type}
        onChange={(value) => {
          setValue("type", value);
          // Clear category if it doesn't match the new type
          const currentCategory = getValues("category");
          if (currentCategory) {
            const categoryExists = categories.find(cat => cat.id === currentCategory && cat.type === value);
            if (!categoryExists) {
              setValue("category", "");
            }
          }
        }}
        options={[
          {
            value: "INCOME",
            label: "Income",
            icon: <div className="w-2 h-2 bg-green-500 rounded-full"></div>
          },
          {
            value: "EXPENSE",
            label: "Expense",
            icon: <div className="w-2 h-2 bg-red-500 rounded-full"></div>
          }
        ]}
      />
      {errors.type && <p className="text-sm text-red-500">{errors.type.message}</p>}

      {/* Category Selection */}
      <SelectInput
        label="Category"
        value={selectedCategory}
        onChange={(value) => setValue("category", value)}
        options={filteredCategories.map(cat => ({
          value: cat.id,
          label: cat.name,
          description: cat.description
        }))}
      />

      {/* Account and Date Selection Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Account Selection */}
        <SelectInput
          label="Account"
          value={selectedAccountId}
          onChange={(value) => setValue("accountId", value)}
          options={accounts.map(account => ({
            value: account.id,
            label: `${account.name} (${formatKshs(account.balance)})`,
            description: account.type
          }))}
        />

        {/* Date Picker */}
        <div className="space-y-2">
          <label className="text-sm font-medium">Date</label>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className={`w-full pl-3 text-left font-normal ${!date && "text-muted-foreground"}`}>
                {date ? format(date, "PPP") : <span>Pick a date</span>}
                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0 z-[9999]" align="start" portal>
              <Calendar
                mode="single"
                selected={date}
                onSelect={(d) => setValue("date", d)}
                disabled={(d) => d > new Date() || d < new Date("1900-01-01")}
                initialFocus
              />
            </PopoverContent>
          </Popover>
          {errors.date && <p className="text-sm text-red-500">{errors.date.message}</p>}
        </div>
      </div>

      {/* Description Field */}
      <div className="space-y-2">
        <label className="text-sm font-medium">Description</label>
        <Input placeholder="What was this for?" {...register("description")} />
      </div>

      {/* Recurring Transaction Toggle */}
      <div className="flex items-center justify-between p-4 border rounded-xl bg-card shadow-sm">
        <div className="space-y-0.5">
          <label className="text-base font-medium">Recurring Transaction</label>
          <p className="text-sm text-muted-foreground">Automatically create this transaction on a schedule</p>
        </div>
        <Switch 
          checked={isRecurring} 
          onCheckedChange={(checked) => {
            setValue("isRecurring", checked);
            if (!checked) {
              setValue("recurringInterval", "");
            }
          }} 
        />
      </div>

      {/* Conditional Recurring Interval */}
      {isRecurring && (
        <div className="space-y-2 border-l-4 border-black pl-4 py-3 bg-muted/20 rounded-r-lg animate-in slide-in-from-left-2 duration-300">
          <SelectInput
            label="Repeat Every"
            value={selectedInterval}
            onChange={(value) => setValue("recurringInterval", value)}
            options={[
              { value: "DAILY", label: "Daily" },
              { value: "WEEKLY", label: "Weekly" },
              { value: "MONTHLY", label: "Monthly" },
              { value: "YEARLY", label: "Yearly" }
            ]}
          />
          {errors.recurringInterval && (
            <p className="text-sm text-red-500 font-medium mt-1">
              {errors.recurringInterval.message}
            </p>
          )}
        </div>
      )}

      {/* Form Action Buttons */}
      <div className="flex items-center gap-4 pt-4">
        <Button 
          type="button" 
          variant="outline" 
          className="flex-1 rounded-xl h-12"
          onClick={() => router.back()}
        >
          Cancel
        </Button>
        <Button 
          type="submit" 
          className="flex-[2] bg-black text-white hover:bg-black/90 rounded-xl h-12 shadow-md transition-all active:scale-95 disabled:opacity-70" 
          disabled={transactionLoading}
        >
          {transactionLoading ? (
            <>
              <Loader2 className="mr-2 h-5 w-4 animate-spin" />
              {editMode ? "Updating..." : "Creating..."}
            </>
          ) : (
            editMode ? "Update Transaction" : "Create Transaction"
          )}
        </Button>
      </div>
    </form>
  );
};

export default AddTransactionForm;