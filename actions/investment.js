"use server";

import { db } from "@/lib/prisma";
import { Decimal } from "@prisma/client";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { toast } from "sonner";

export async function investNow(opportunityId, amount, accountId) {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
      include: {
        accounts: true,
      },
    });
    if (!user) throw new Error("User not found");

    const selectedAccount = user.accounts.find(acc => acc.id === accountId);
    if (!selectedAccount) throw new Error("Account not found");

    const investmentAmount = new Decimal(amount);

    // Balance validation
    if (selectedAccount.balance.lt(investmentAmount)) {
      return { 
        success: false, 
        error: "Insufficient funds in selected account",
        currentBalance: selectedAccount.balance.toNumber(),
        requiredAmount: investmentAmount.toNumber()
      };
    }

    // Create transaction for investment
    const transaction = await db.transaction.create({
      data: {
        userId: user.id,
        accountId: selectedAccount.id,
        type: "EXPENSE",
        amount: investmentAmount,
        description: `Investment in opportunity ${opportunityId}`,
        category: "INVESTMENT",
        date: new Date(),
        status: "COMPLETED",
      },
    });

    // Update account balance
    await db.account.update({
      where: { id: selectedAccount.id },
      data: { 
        balance: {
          decrement: investmentAmount 
        } 
      },
    });

    // Create investment record
    try {
      await db.investment.create({
        data: {
          userId: user.id,
          opportunityId,
          amount: investmentAmount,
          transactionId: transaction.id,
          status: "ACTIVE",
          createdAt: new Date(),
        },
      });
    } catch (error) {
      console.log("Investment table not available, skipping record creation");
    }

    // Get updated balance
    const updatedAccount = await db.account.findUnique({
      where: { id: selectedAccount.id },
    });

    revalidatePath("/dashboard");
    revalidatePath("/pesa-pulse");
    revalidatePath("/soko-scout");
    revalidatePath("/portfolio");

    return { 
      success: true, 
      newBalance: selectedAccount.balance.minus(investmentAmount).toNumber(),
      transaction,
      message: `Successfully invested KES ${investmentAmount.toLocaleString()} from ${selectedAccount.name}`,
    };

  } catch (error) {
    console.error("Investment Error:", error);
    return { success: false, error: error.message };
  }
}

export async function getUserBalance() {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
      include: {
        accounts: true,
      },
    });
    if (!user) throw new Error("User not found");

    const totalBalance = user.accounts.reduce((sum, account) => sum + (account.balance ? account.balance.toNumber() : 0), 0);

    return {
      success: true,
      totalBalance,
      accounts: user.accounts.map(account => ({
        ...account,
        balance: account.balance ? account.balance.toNumber() : 0
      })),
      accountCount: user.accounts.length,
      currency: user.currency || "KES",
    };

  } catch (error) {
    console.error("Get Balance Error:", error);
    return { success: false, error: error.message };
  }
}

export async function getUserInvestments() {
  try {
    console.log("=== getUserInvestments START ===");
    
    const { userId } = await auth();
    if (!userId) {
      console.log("ERROR: No userId from auth");
      throw new Error("Unauthorized");
    }

    console.log("SUCCESS: Got userId from auth:", userId);

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });
    if (!user) {
      console.log("ERROR: User not found in database for clerkUserId:", userId);
      throw new Error("User not found");
    }

    console.log("SUCCESS: Found user in database:", user.id);

    // Get all investments (without transaction relationship for now)
    const investments = await db.investment.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
    });

    console.log("SUCCESS: Raw investments count:", investments.length);
    console.log("SUCCESS: Raw investments data:", investments);

    // Simple return without complex calculations
    const result = {
      success: true,
      investments: investments.map(inv => ({
        id: inv.id,
        opportunityId: inv.opportunityId,
        amount: inv.amount.toNumber(),
        status: inv.status,
        createdAt: inv.createdAt,
        // Add mock data for display
        opportunityName: `Opportunity ${inv.opportunityId}`,
        opportunityCategory: "stocks",
        opportunityRiskLevel: "medium",
        expectedReturn: 15.0,
        returns: inv.amount.toNumber() * 0.01, // Simple 1% return
        accountId: inv.transactionId || "unknown", // Use transactionId as account reference
        nextReturnDate: new Date(),
        daysSinceInvestment: 1,
      })),
      totalInvested: investments.reduce((sum, inv) => sum + inv.amount.toNumber(), 0),
      totalReturns: investments.reduce((sum, inv) => sum + (inv.amount.toNumber() * 0.01), 0),
    };

    console.log("SUCCESS: Final result:", result);
    console.log("=== getUserInvestments END ===");
    
    return result;

  } catch (error) {
    console.error("=== getUserInvestments ERROR ===");
    console.error("Error details:", error);
    console.error("Error stack:", error.stack);
    console.error("=== END ERROR ===");
    
    return { 
      success: false, 
      error: error.message,
      details: error.stack 
    };
  }
}

export async function simulateMarketGrowth() {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
      include: {
        accounts: true,
        investments: {
          include: {
            transaction: true,
          },
        },
      },
    });
    if (!user) throw new Error("User not found");

    let totalReturns = 0;
    const dailyGrowthRate = 0.01; // 1% daily

    // Calculate and create return transactions for each investment
    for (const investment of user.investments) {
      const investmentAmount = investment.amount.toNumber();
      const dailyReturn = investmentAmount * dailyGrowthRate;
      
      // Create an INCOME transaction for the return
      await db.transaction.create({
        data: {
          userId: user.id,
          accountId: investment.transaction.accountId, // Credit the same account used for investment
          type: "INCOME",
          amount: dailyReturn,
          description: `Investment Return - Opportunity ${investment.opportunityId}`,
          category: "INVESTMENT_RETURN",
          date: new Date(),
          status: "COMPLETED",
        },
      });

      // Update account balance
      await db.account.update({
        where: { id: investment.transaction.accountId },
        data: {
          balance: {
            increment: dailyReturn,
          },
        },
      });

      totalReturns += dailyReturn;
    }

    revalidatePath("/portfolio");
    revalidatePath("/dashboard");
    revalidatePath("/pesa-pulse");

    return {
      success: true,
      totalReturns,
      message: `Generated KES ${totalReturns.toLocaleString()} in investment returns`,
    };

  } catch (error) {
    console.error("Simulate Growth Error:", error);
    return { success: false, error: error.message };
  }
}

export async function generateFinancialInsights() {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
      include: {
        accounts: true,
        transactions: {
          orderBy: { date: "desc" },
          take: 100,
        },
      },
    });
    if (!user) throw new Error("User not found");

    // Calculate spending patterns
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const recentTransactions = user.transactions.filter(t => new Date(t.date) >= thirtyDaysAgo);

    const spendingByCategory = recentTransactions
      .filter(t => t.type === "EXPENSE")
      .reduce((acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + parseFloat(t.amount);
        return acc;
      }, {});

    const totalSpending = Object.values(spendingByCategory).reduce((sum, amount) => sum + amount, 0);
    const topCategories = Object.entries(spendingByCategory)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 3)
      .map(([category, amount]) => ({ category, amount, percentage: (amount / totalSpending) * 100 }));

    const totalBalance = user.accounts.reduce((sum, account) => sum + parseFloat(account.balance), 0);
    const monthlyIncome = recentTransactions
      .filter(t => t.type === "INCOME")
      .reduce((sum, t) => sum + parseFloat(t.amount), 0);

    // Generate AI-style insights
    const insights = [
      {
        type: "spending_pattern",
        title: "Top Spending Category",
        description: `Your highest spending is on ${topCategories[0]?.category || 'N/A'} at KES ${topCategories[0]?.amount?.toLocaleString() || 0}`,
        priority: "medium",
        action: "Consider setting a budget for this category",
      },
      {
        type: "savings_opportunity",
        title: "Savings Potential",
        description: `Based on your income, you could save KES ${(monthlyIncome * 0.2).toLocaleString()} monthly`,
        priority: "high",
        action: "Set up automatic savings transfer",
      },
      {
        type: "investment_ready",
        title: "Investment Ready",
        description: `You have KES ${totalBalance.toLocaleString()} available for investment opportunities`,
        priority: "low",
        action: "Explore Soko Scout for investment options",
      },
    ];

    return {
      success: true,
      insights,
      summary: {
        totalBalance,
        monthlyIncome,
        totalSpending,
        savingsRate: monthlyIncome > 0 ? ((monthlyIncome - totalSpending) / monthlyIncome) * 100 : 0,
        topCategories,
      },
    };

  } catch (error) {
    console.error("Generate Insights Error:", error);
    return { success: false, error: error.message };
  }
}
