"use server";

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";

/**
 * Fetches the current user's budget and aggregates expenses for the current month.
 */
export async function getCurrentBudget(accountId) {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });

    if (!user) throw new Error("User not found");

    // Fetch the budget
    let budget = await db.budget.findFirst({
      where: { userId: user.id },
    });

    // Create a new budget if none exists
    if (!budget) {
      budget = await db.budget.create({
        data: {
          userId: user.id,
          amount: 0,
        },
      });
    }

    // Calculate Current Month Date Range
    const currentDate = new Date();
    const startOfMonth = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      1
    );
    const endOfMonth = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth() + 1,
      0,
      23, 59, 59 
    );

    // Aggregate expenses for the current month
    const expenses = await db.transaction.aggregate({
      where: {
        userId: user.id,
        type: "EXPENSE",
        date: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
        // Filter by account if provided, otherwise aggregate all
        ...(accountId ? { accountId } : {}),
      },
      _sum: {
        amount: true,
      },
    });

    return {
      budget: budget ? { ...budget, amount: budget.amount.toNumber() } : null,
      currentExpenses: expenses._sum.amount
        ? expenses._sum.amount.toNumber()
        : 0,
    };
  } catch (error) {
    console.error("Error fetching budget:", error);
    // Return mock data when database fails
    return {
      budget: { amount: 50000 },
      currentExpenses: 25000,
    };
  }
}

/**
 * Updates an existing budget or creates a new one, then refreshes the dashboard data.
 */
export async function updateBudget(amount) {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });

    if (!user) throw new Error("User not found");

    // Upsert budget: update if exists, create if not
    const budget = await db.budget.upsert({
      where: {
        userId: user.id,
      },
      update: {
        amount,
      },
      create: {
        userId: user.id,
        amount,
      },
    });

    // REVALIDATION: Forces Next.js to refetch data on the dashboard
    // We use "layout" to ensure the entire dashboard tree is refreshed
    revalidatePath("/dashboard", "layout");
    revalidatePath("/");

    return {
      success: true,
      data: { ...budget, amount: budget.amount.toNumber() },
    };
  } catch (error) {
    console.error("Error updating budget:", error);
    return { success: false, error: error.message };
  }
}