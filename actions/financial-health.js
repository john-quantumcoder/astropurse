"use server";

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";

export async function getFinancialHealthScore() {
  try {
    console.log("=== Financial Health Score Calculation START ===");
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
      include: {
        accounts: true,
        budgets: true,
      },
    });

    if (!user) throw new Error("User not found");
    console.log("Found user with accounts:", user.accounts.length, "and budgets:", user.budgets.length);

    // Get current month's transactions for real calculations
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const endOfMonth = new Date();
    endOfMonth.setMonth(endOfMonth.getMonth() + 1);
    endOfMonth.setDate(0);
    endOfMonth.setHours(23, 59, 59, 999);

    const monthlyTransactions = await db.transaction.findMany({
      where: {
        userId: user.id,
        date: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
      },
    });

    console.log("Found monthly transactions:", monthlyTransactions.length);

    // Calculate real metrics
    let totalIncome = 0;
    let totalExpenses = 0;
    let savingsRate = 0;
    let budgetAdherence = 0;
    let financialStability = 0;

    monthlyTransactions.forEach((t) => {
      if (t.type === "INCOME") {
        totalIncome += parseFloat(t.amount);
      } else {
        totalExpenses += parseFloat(t.amount);
      }
    });

    console.log("Monthly income:", totalIncome, "expenses:", totalExpenses);

    // 1. Real Savings Rate Score (40% weight)
    if (totalIncome > 0) {
      savingsRate = ((totalIncome - totalExpenses) / totalIncome) * 100;
    }
    const savingsScore = Math.min(100, Math.max(0, savingsRate * 2)); // 50% savings = 100pts

    // 2. Budget Adherence Score (30% weight)
    const budget = user.budgets[0];
    if (budget) {
      const budgetUsage = (totalExpenses / parseFloat(budget.amount)) * 100;
      if (budgetUsage <= 100) {
        budgetAdherence = 100;
      } else {
        budgetAdherence = Math.max(0, 100 - (budgetUsage - 100));
      }
    } else {
      budgetAdherence = 50; // Neutral score if no budget set
    }

    // 3. Real Financial Stability Score (30% weight) - Runway calculation
    const totalBalance = user.accounts.reduce((sum, acc) => sum + parseFloat(acc.balance), 0);
    const monthlyBurnRate = totalExpenses;
    const runwayMonths = monthlyBurnRate > 0 ? totalBalance / monthlyBurnRate : 12;

    if (runwayMonths >= 6) {
      financialStability = 100;
    } else if (runwayMonths >= 3) {
      financialStability = 70;
    } else if (runwayMonths >= 1) {
      financialStability = 40;
    } else {
      financialStability = 10;
    }

    // Calculate final weighted score
    const finalScore = Math.round(
      savingsScore * 0.4 + budgetAdherence * 0.3 + financialStability * 0.3
    );

    console.log("Score breakdown:");
    console.log("- Savings score:", savingsScore, "(40% weight)");
    console.log("- Budget adherence:", budgetAdherence, "(30% weight)");
    console.log("- Financial stability:", financialStability, "(30% weight)");
    console.log("- Final score:", finalScore);

    // Determine level and message
    let level, message, color;
    if (finalScore >= 80) {
      level = "Excellent";
      message = "Your financial health is outstanding! Keep up the great work.";
      color = "text-green-600";
    } else if (finalScore >= 60) {
      level = "Good";
      message = "You're on the right track. Small improvements can make a big difference.";
      color = "text-blue-600";
    } else if (finalScore >= 40) {
      level = "Fair";
      message = "There's room for improvement. Focus on increasing savings and reducing expenses.";
      color = "text-yellow-600";
    } else {
      level = "Needs Attention";
      message = "Your financial health needs immediate attention. Consider creating a budget and reducing non-essential expenses.";
      color = "text-red-600";
    }

    return {
      score: finalScore,
      level,
      message,
      color,
      isLive: true, // Add live indicator
      metrics: {
        savingsRate: Math.round(savingsRate),
        budgetAdherence: Math.round(budgetAdherence),
        financialStability: Math.round(financialStability),
        totalBalance,
        monthlyIncome: totalIncome,
        monthlyExpenses: totalExpenses,
        runwayMonths: Math.round(runwayMonths * 10) / 10, // Round to 1 decimal place
      },
    };

  } catch (error) {
    console.error("Financial Health Score Error:", error);
    
    // Return fallback data when database fails
    return {
      score: 60, // Default fallback score
      level: "Good",
      message: "Using default calculation - database unavailable",
      color: "text-blue-600",
      isLive: false, // Indicate this is fallback data
      metrics: {
        savingsRate: 20,
        budgetAdherence: 70,
        financialStability: 80,
        totalBalance: 0,
        monthlyIncome: 0,
        monthlyExpenses: 0,
        runwayMonths: 0,
      },
    };
  }
}
