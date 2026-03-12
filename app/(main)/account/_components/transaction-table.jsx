"use client";

import React, { useState, useMemo, useTransition } from "react";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { format } from "date-fns";
import { categoryColors } from "@/data/categories";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Clock, 
  RefreshCw, 
  MoreHorizontal, 
  ChevronUp, 
  ChevronDown,
  Search,
  X,
  Trash2,
  Loader2,
  Filter,
  ArrowUpDown
} from "lucide-react";
import { useRouter } from "next/navigation";
import { bulkDeleteTransactions } from "@/actions/accounts";
import { formatKshs } from "@/lib/utils";
import { toast } from "sonner";

const RECURRING_INTERVALS = {
  DAILY: "Daily",
  WEEKLY: "Weekly",
  MONTHLY: "Monthly",
  YEARLY: "Yearly",
};

const TransactionTable = ({ transactions }) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition(); 
  
  const [selectedIds, setSelectedIds] = useState([]);
  const [sortConfig, setSortConfig] = useState({
    field: "date",
    direction: "desc",
  });

  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [recurringFilter, setRecurringFilter] = useState("all");

  const handleClearFilters = () => {
    setSearchTerm("");
    setTypeFilter("all");
    setRecurringFilter("all");
  };

  const handleBulkDelete = () => {
    if (!confirm(`Are you sure you want to delete ${selectedIds.length} transactions?`)) {
      return;
    }

    startTransition(async () => {
      try {
        const result = await bulkDeleteTransactions(selectedIds);
        if (result.success) {
          setSelectedIds([]);
          toast.success("Transactions deleted successfully");
        } else {
          toast.error(result.error || "Failed to delete transactions");
        }
      } catch (error) {
        toast.error("An error occurred while deleting");
      }
    });
  };

  const filteredAndSortedTransactions = useMemo(() => {
    let result = [...(transactions || [])];

    if (searchTerm) {
      result = result.filter((t) =>
        t.description.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (typeFilter && typeFilter !== "all") {
      result = result.filter((t) => t.type === typeFilter);
    }

    if (recurringFilter && recurringFilter !== "all") {
      result = result.filter((t) => {
        if (recurringFilter === "recurring") return t.isRecurring;
        if (recurringFilter === "non-recurring") return !t.isRecurring;
        return true;
      });
    }

    result.sort((a, b) => {
      let comparison = 0;
      const { field, direction } = sortConfig;

      if (field === "amount") comparison = a.amount - b.amount;
      if (field === "date") comparison = new Date(a.date) - new Date(b.date);
      if (field === "category") comparison = a.category.localeCompare(b.category);

      return direction === "asc" ? comparison : -comparison;
    });

    return result;
  }, [transactions, searchTerm, typeFilter, recurringFilter, sortConfig]);

  const handleSort = (field) => {
    setSortConfig((current) => ({
      field,
      direction:
        current.field === field && current.direction === "asc" ? "desc" : "asc",
    }));
  };

  const handleSelect = (id) => {
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  };

  const handleSelectAll = () => {
    setSelectedIds((current) => 
      current.length === filteredAndSortedTransactions.length 
        ? [] 
        : filteredAndSortedTransactions.map((t) => t.id)
    );
  };

  return (
    <div className="space-y-6">
      {/* --- BEAUTIFIED FILTER BAR --- */}
      <div className="flex flex-col lg:flex-row gap-4 items-end lg:items-center bg-slate-50/50 p-4 rounded-2xl border border-slate-100 shadow-sm">
        <div className="relative flex-1 w-full group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
          <Input 
            placeholder="Search descriptions..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 bg-white border-slate-200 rounded-xl h-11 focus-visible:ring-indigo-500/20 focus-visible:border-indigo-500 transition-all shadow-sm" 
          />
        </div>

        <div className="flex gap-3 w-full lg:w-auto overflow-x-auto pb-1 lg:pb-0">
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-[140px] h-11 bg-white rounded-xl border-slate-200 font-medium text-slate-600">
              <Filter className="h-3.5 w-3.5 mr-2 opacity-50" />
              <SelectValue placeholder="All Types" />
            </SelectTrigger>
            <SelectContent className="rounded-xl border-slate-200">
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="INCOME">Income</SelectItem>
              <SelectItem value="EXPENSE">Expense</SelectItem>
            </SelectContent>
          </Select>

          <Select value={recurringFilter} onValueChange={setRecurringFilter}>
            <SelectTrigger className="w-[160px] h-11 bg-white rounded-xl border-slate-200 font-medium text-slate-600">
              <RefreshCw className="h-3.5 w-3.5 mr-2 opacity-50" />
              <SelectValue placeholder="Frequency" />
            </SelectTrigger>
            <SelectContent className="rounded-xl border-slate-200">
              <SelectItem value="all">All Cycles</SelectItem>
              <SelectItem value="recurring">Recurring</SelectItem>
              <SelectItem value="non-recurring">One-time</SelectItem>
            </SelectContent>
          </Select>

          {(searchTerm !== "" || typeFilter !== "all" || recurringFilter !== "all") && (
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={handleClearFilters}
              className="h-11 w-11 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 shrink-0"
              title="Reset Filters"
            >
              <X className="h-5 w-5" />
            </Button>
          )}

          {selectedIds.length > 0 && (
            <Button 
              variant="destructive" 
              size="sm" 
              className="h-11 px-4 rounded-xl gap-2 font-bold shadow-lg shadow-rose-200 animate-in zoom-in-95"
              onClick={handleBulkDelete}
              disabled={isPending}
            >
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
              Delete ({selectedIds.length})
            </Button>
          )}
        </div>
      </div>

      {/* --- TABLE CONTAINER WITH GLASS EFFECT --- */}
      <div className="rounded-3xl border border-slate-100 bg-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] overflow-hidden">
        <Table>
          <TableHeader className="bg-slate-50/80">
            <TableRow className="hover:bg-transparent border-slate-100">
              <TableHead className="w-[60px] pl-6">
                <Checkbox 
                  onCheckedChange={handleSelectAll}
                  className="rounded-md border-slate-300 data-[state=checked]:bg-indigo-600 data-[state=checked]:border-indigo-600"
                  checked={
                    selectedIds.length > 0 && 
                    selectedIds.length === filteredAndSortedTransactions.length
                  }
                />
              </TableHead>
              
              <TableHead className="cursor-pointer font-bold text-slate-800 py-5" onClick={() => handleSort("date")}>
                <div className="flex items-center gap-2 hover:text-indigo-600 transition-colors">
                  Date 
                  {sortConfig.field === "date" ? (
                    sortConfig.direction === "asc" ? <ChevronUp className="h-4 w-4 text-indigo-500" /> : <ChevronDown className="h-4 w-4 text-indigo-500" />
                  ) : <ArrowUpDown className="h-3 w-3 opacity-30" />}
                </div>
              </TableHead>

              <TableHead className="font-bold text-slate-800">Description</TableHead>

              <TableHead className="cursor-pointer font-bold text-slate-800" onClick={() => handleSort("category")}>
                <div className="flex items-center gap-2 hover:text-indigo-600 transition-colors">
                  Category
                  {sortConfig.field === "category" ? (
                    sortConfig.direction === "asc" ? <ChevronUp className="h-4 w-4 text-indigo-500" /> : <ChevronDown className="h-4 w-4 text-indigo-500" />
                  ) : <ArrowUpDown className="h-3 w-3 opacity-30" />}
                </div>
              </TableHead>

              <TableHead className="cursor-pointer text-right font-bold text-slate-800" onClick={() => handleSort("amount")}>
                <div className="flex items-center justify-end gap-2 hover:text-indigo-600 transition-colors">
                  Amount
                  {sortConfig.field === "amount" ? (
                    sortConfig.direction === "asc" ? <ChevronUp className="h-4 w-4 text-indigo-500" /> : <ChevronDown className="h-4 w-4 text-indigo-500" />
                  ) : <ArrowUpDown className="h-3 w-3 opacity-30" />}
                </div>
              </TableHead>

              <TableHead className="font-bold text-slate-800">Status</TableHead>
              <TableHead className="w-[60px] pr-6" />
            </TableRow>
          </TableHeader>
          
          <TableBody>
            {filteredAndSortedTransactions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-20">
                  <div className="flex flex-col items-center justify-center space-y-3">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-2xl">🔍</div>
                    <p className="text-slate-500 font-medium">No transactions found matching your criteria</p>
                    <Button variant="link" onClick={handleClearFilters} className="text-indigo-600">Clear all filters</Button>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              filteredAndSortedTransactions.map((transaction) => (
                <TableRow 
                  key={transaction.id} 
                  className="group hover:bg-slate-50/50 transition-colors border-slate-50"
                >
                  <TableCell className="pl-6">
                    <Checkbox 
                      onCheckedChange={() => handleSelect(transaction.id)}
                      checked={selectedIds.includes(transaction.id)}
                      className="rounded-md border-slate-300 data-[state=checked]:bg-indigo-600"
                    />
                  </TableCell>
                  
                  <TableCell className="text-slate-500 font-medium">
                    {format(new Date(transaction.date), "MMM dd, yyyy")}
                  </TableCell>
                  
                  <TableCell className="font-bold text-slate-900">
                    {transaction.description}
                  </TableCell>
                  
                  <TableCell>
                    <Badge 
                      variant="outline"
                      className="rounded-lg px-2.5 py-1 border-0 font-bold tracking-wide text-[10px] uppercase"
                      style={{ 
                        backgroundColor: `${categoryColors[transaction.category] || "#64748b"}15`,
                        color: categoryColors[transaction.category] || "#64748b",
                      }}
                    >
                      {transaction.category}
                    </Badge>
                  </TableCell>
                  
                  <TableCell 
                    className={`text-right font-black text-sm`}
                  >
                    <span className={`px-3 py-1 rounded-lg ${
                       transaction.type === "EXPENSE" 
                       ? "text-rose-600 bg-rose-50" 
                       : "text-emerald-600 bg-emerald-50"
                    }`}>
                      {transaction.type === "EXPENSE" ? "- " : "+ "}
                      {formatKshs(transaction.amount)}
                    </span>
                  </TableCell>

                  <TableCell>
                    {transaction.isRecurring ? (
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Badge variant="outline" className="gap-1.5 py-1 bg-indigo-50 text-indigo-700 border-indigo-100 font-bold cursor-help">
                              <RefreshCw className="h-3 w-3 animate-spin-slow" />
                              {RECURRING_INTERVALS[transaction.recurringInterval]}
                            </Badge>
                          </TooltipTrigger>
                          <TooltipContent className="bg-slate-900 text-white rounded-xl p-3 border-0 shadow-xl">
                            <div className="space-y-1">
                              <p className="text-[10px] uppercase tracking-widest text-slate-400 font-black">Next Billing</p>
                              <p className="font-bold text-sm">{format(new Date(transaction.nextRecurringDate), "PPP")}</p>
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    ) : (
                      <Badge variant="outline" className="gap-1.5 py-1 text-slate-400 border-slate-100 bg-transparent font-medium">
                        <Clock className="h-3 w-3" /> One-time
                      </Badge>
                    )}
                  </TableCell>

                  <TableCell className="pr-6">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-9 w-9 p-0 rounded-xl hover:bg-white hover:shadow-md transition-all border border-transparent hover:border-slate-100" disabled={isPending}>
                          <MoreHorizontal className="h-5 w-5 text-slate-400" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48 rounded-xl p-2 shadow-2xl border-slate-100">
                        <DropdownMenuItem 
                          className="rounded-lg py-2 font-medium cursor-pointer"
                          onClick={() => router.push(`/transaction/create?edit=${transaction.id}`)}
                        >
                          Edit Details
                        </DropdownMenuItem>
                        <DropdownMenuSeparator className="my-1" />
                        <DropdownMenuItem 
                          className="rounded-lg py-2 text-rose-600 focus:text-rose-600 focus:bg-rose-50 font-bold cursor-pointer"
                          disabled={isPending}
                          onClick={() => {
                            if(confirm("Permanently delete this transaction?")) {
                              startTransition(async () => {
                                const res = await bulkDeleteTransactions([transaction.id]);
                                if(res.success) toast.success("Transaction removed");
                              });
                            }
                          }}
                        >
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default TransactionTable;