"use server";

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { defaultCategories } from "@/data/categories";

export async function getTaxEstimates() {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });
    if (!user) throw new Error("User not found");

    // Extract VAT-eligible category IDs from data/categories.js
    const vatableCategoryIds = defaultCategories
      .filter((cat) => cat.isVatable)
      .map((cat) => cat.id);

    // Fetch all current year's transactions
    const startOfYear = new Date(new Date().getFullYear(), 0, 1);
    
    const transactions = await db.transaction.findMany({
      where: {
        userId: user.id,
        date: { gte: startOfYear }
      },
    });

    let totalIncome = 0;
    let totalVatableExpenses = 0;
    let totalDeductibleExpenses = 0;
    
    transactions.forEach((t) => {
      if (t.type === "INCOME") {
        totalIncome += parseFloat(t.amount);
      } else if (t.type === "EXPENSE") {
        totalVatableExpenses += parseFloat(t.amount);
        // Track deductible business expenses
        if (["Business Supplies", "Office Rent", "Marketing", "Transport"].includes(t.category)) {
          totalDeductibleExpenses += parseFloat(t.amount);
        }
      }
    });

    // Kenya Tax Calculations
    const standardVatRate = 0.16;
    const estimatedVatInput = totalVatableExpenses * standardVatRate;
    const estimatedVatOutput = totalIncome * standardVatRate; 
    
    // VAT Payable = Output Tax (on Sales) - Input Tax (on Purchases)
    let netVatPayable = estimatedVatOutput - estimatedVatInput;
    if (netVatPayable < 0) netVatPayable = 0;

    // Turnover Tax (for small businesses < KES 5M annual turnover)
    const turnoverTaxRate = 0.01; // 1% turnover tax
    const turnoverTaxThreshold = 5000000; // KES 5M
    const estimatedTurnoverTax = totalIncome <= turnoverTaxThreshold ? totalIncome * turnoverTaxRate : 0;

    // Corporate Income Tax (15% for resident companies)
    const corporateTaxRate = 0.15;
    const taxableIncome = Math.max(0, totalIncome - totalDeductibleExpenses);
    const estimatedCorporateTax = taxableIncome * corporateTaxRate;

    // Monthly tax provisions for cash flow planning
    const monthlyVatProvision = netVatPayable / 12;
    const monthlyTurnoverTaxProvision = estimatedTurnoverTax / 12;
    const monthlyCorporateTaxProvision = estimatedCorporateTax / 12;

    return {
      // VAT Calculations
      totalVatableExpenses,
      estimatedVatInput,
      totalIncome,
      estimatedVatOutput,
      netVatPayable,
      monthlyVatProvision,
      
      // Turnover Tax
      estimatedTurnoverTax,
      monthlyTurnoverTaxProvision,
      isEligibleForTurnoverTax: totalIncome <= turnoverTaxThreshold,
      
      // Corporate Tax
      totalDeductibleExpenses,
      taxableIncome,
      estimatedCorporateTax,
      monthlyCorporateTaxProvision,
      
      // Summary
      totalAnnualTaxLiability: netVatPayable + estimatedTurnoverTax + estimatedCorporateTax,
      totalMonthlyTaxProvision: monthlyVatProvision + monthlyTurnoverTaxProvision + monthlyCorporateTaxProvision,
      
      // Metadata
      vatableTransactions: transactions.filter(t => t.type === "EXPENSE" && vatableCategoryIds.includes(t.category)).length,
      currentYear: new Date().getFullYear(),
      currency: user.currency || "KES"
    };

  } catch (error) {
    console.error("Tax Calculation Error:", error);
    throw new Error(error.message);
  }
}

export async function getTaxCalendar() {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });
    if (!user) throw new Error("User not found");

    // Kenya Tax Calendar 2024
    const currentYear = new Date().getFullYear();
    const taxCalendar = [
      {
        name: "VAT Return - Month 1",
        dueDate: new Date(currentYear, 1, 20), // Feb 20
        type: "VAT",
        description: "File VAT return for January",
        estimatedAmount: null // Will be calculated dynamically
      },
      {
        name: "VAT Return - Month 2", 
        dueDate: new Date(currentYear, 2, 20), // Mar 20
        type: "VAT",
        description: "File VAT return for February"
      },
      {
        name: "Turnover Tax - Q1",
        dueDate: new Date(currentYear, 3, 20), // Apr 20
        type: "TURNOVER_TAX",
        description: "File turnover tax for Q1 (Jan-Mar)"
      },
      {
        name: "VAT Return - Month 3",
        dueDate: new Date(currentYear, 3, 20), // Apr 20
        type: "VAT", 
        description: "File VAT return for March"
      },
      {
        name: "Corporate Tax - Installment 1",
        dueDate: new Date(currentYear, 3, 30), // Apr 30
        type: "CORPORATE_TAX",
        description: "First installment tax payment"
      },
      {
        name: "VAT Return - Month 4",
        dueDate: new Date(currentYear, 4, 20), // May 20
        type: "VAT",
        description: "File VAT return for April"
      },
      {
        name: "VAT Return - Month 5",
        dueDate: new Date(currentYear, 5, 20), // Jun 20
        type: "VAT",
        description: "File VAT return for May"
      },
      {
        name: "Turnover Tax - Q2",
        dueDate: new Date(currentYear, 6, 20), // Jul 20
        type: "TURNOVER_TAX",
        description: "File turnover tax for Q2 (Apr-Jun)"
      },
      {
        name: "VAT Return - Month 6",
        dueDate: new Date(currentYear, 6, 20), // Jul 20
        type: "VAT",
        description: "File VAT return for June"
      },
      {
        name: "Corporate Tax - Installment 2",
        dueDate: new Date(currentYear, 6, 30), // Jul 31
        type: "CORPORATE_TAX",
        description: "Second installment tax payment"
      },
      {
        name: "VAT Return - Month 7",
        dueDate: new Date(currentYear, 7, 20), // Aug 20
        type: "VAT",
        description: "File VAT return for July"
      },
      {
        name: "VAT Return - Month 8",
        dueDate: new Date(currentYear, 8, 20), // Sep 20
        type: "VAT",
        description: "File VAT return for August"
      },
      {
        name: "Turnover Tax - Q3",
        dueDate: new Date(currentYear, 9, 20), // Oct 20
        type: "TURNOVER_TAX",
        description: "File turnover tax for Q3 (Jul-Sep)"
      },
      {
        name: "VAT Return - Month 9",
        dueDate: new Date(currentYear, 9, 20), // Oct 20
        type: "VAT",
        description: "File VAT return for September"
      },
      {
        name: "Corporate Tax - Installment 3",
        dueDate: new Date(currentYear, 9, 30), // Oct 31
        type: "CORPORATE_TAX",
        description: "Third installment tax payment"
      },
      {
        name: "VAT Return - Month 10",
        dueDate: new Date(currentYear, 10, 20), // Nov 20
        type: "VAT",
        description: "File VAT return for October"
      },
      {
        name: "VAT Return - Month 11",
        dueDate: new Date(currentYear, 11, 20), // Dec 20
        type: "VAT",
        description: "File VAT return for November"
      },
      {
        name: "Turnover Tax - Q4",
        dueDate: new Date(currentYear + 1, 0, 20), // Jan 20 next year
        type: "TURNOVER_TAX",
        description: "File turnover tax for Q4 (Oct-Dec)"
      },
      {
        name: "VAT Return - Month 12",
        dueDate: new Date(currentYear + 1, 0, 20), // Jan 20 next year
        type: "VAT",
        description: "File VAT return for December"
      },
      {
        name: "Corporate Tax - Installment 4",
        dueDate: new Date(currentYear + 1, 0, 31), // Jan 31 next year
        type: "CORPORATE_TAX",
        description: "Final installment tax payment"
      },
      {
        name: "Annual Tax Return",
        dueDate: new Date(currentYear + 1, 5, 30), // Jun 30 next year
        type: "ANNUAL_RETURN",
        description: "File final annual corporate tax return"
      }
    ];

    // Add urgency status based on current date
    const today = new Date();
    return taxCalendar.map(item => {
      const daysUntilDue = Math.ceil((item.dueDate - today) / (1000 * 60 * 60 * 24));
      let urgency = "low";
      if (daysUntilDue <= 7) urgency = "high";
      else if (daysUntilDue <= 30) urgency = "medium";

      return {
        ...item,
        daysUntilDue,
        urgency,
        isOverdue: daysUntilDue < 0
      };
    }).filter(item => item.dueDate > today || item.daysUntilDue > -30); // Show next 30 days of overdue items

  } catch (error) {
    console.error("Tax Calendar Error:", error);
    throw new Error(error.message);
  }
}
