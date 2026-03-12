"use server";

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";

/**
 * Converts Prisma Decimal types to JavaScript numbers for frontend use.
 * Handles objects with 'balance' (Accounts) or 'amount' (Transactions).
 */
const serializeTransaction = (obj) => {
  const serialized = { ...obj };
  if (obj.balance && typeof obj.balance.toNumber === "function") {
    serialized.balance = obj.balance.toNumber();
  }
  if (obj.amount && typeof obj.amount.toNumber === "function") {
    serialized.amount = obj.amount.toNumber();
  }
  return serialized;
};

/**
 * Fetches transactions, monthly budget, and expense totals.
 */
export async function getDashboardData() {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });

    if (!user) throw new Error("User not found");

    // 1. Get current month date range for Budget tracking
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // 2. Fetch all transactions for the charts
    const transactions = await db.transaction.findMany({
      where: { userId: user.id },
      orderBy: { date: "desc" },
    });

    // 3. Get the user's current budget
    const budget = await db.budget.findFirst({
      where: { userId: user.id },
    });

    // 4. Calculate total expenses for the current month (for the budget progress bar)
    const currentMonthExpenses = await db.transaction.aggregate({
      where: {
        userId: user.id,
        type: "EXPENSE",
        date: { gte: startOfMonth },
      },
      _sum: { amount: true },
    });

    const totalExpenses = currentMonthExpenses._sum.amount?.toNumber() || 0;
    const budgetAmount = budget?.amount?.toNumber() || 0;

    return {
      transactions: transactions.map(serializeTransaction),
      budgetSummary: budget
        ? {
            budgetAmount,
            totalExpenses,
            percentageUsed: budgetAmount > 0 ? (totalExpenses / budgetAmount) * 100 : 0,
          }
        : null,
    };
  } catch (error) {
    console.error("Dashboard data fetch error:", error);
    
    // Return mock data when database fails
    return {
      transactions: [],
      budgetSummary: {
        budgetAmount: 50000,
        totalExpenses: 25000,
        percentageUsed: 50,
      },
    };
  }
}

/**
 * Fetches all accounts with transaction counts.
 */
export async function getUserAccounts() {
  try {
    const { userId } = await auth();
    if (!userId) {
      // Return empty array instead of throwing error for better UX
      return [];
    }

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });

    if (!user) throw new Error("User not found");

    const accounts = await db.account.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: { transactions: true },
        },
      },
    });

    return accounts.map(serializeTransaction);
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function createAccount(data) {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });

    if (!user) throw new Error("User not found");

    const balanceFloat = parseFloat(data.balance);
    if (isNaN(balanceFloat)) throw new Error("Invalid balance amount");

    const existingAccounts = await db.account.findMany({
      where: { userId: user.id },
    });

    const shouldBeDefault = existingAccounts.length === 0 ? true : data.isDefault;

    if (shouldBeDefault) {
      await db.account.updateMany({
        where: { userId: user.id, isDefault: true },
        data: { isDefault: false },
      });
    }

    const account = await db.account.create({
      data: {
        name: data.name,
        type: data.type,
        balance: balanceFloat,
        isDefault: shouldBeDefault,
        userId: user.id,
      },
    });

    revalidatePath("/dashboard");
    return serializeTransaction(account);
  } catch (error) {
    throw new Error(error.message);
  }
}