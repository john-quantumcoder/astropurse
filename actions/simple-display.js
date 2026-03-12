"use server";

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { cookies } from "next/headers";

// Simple cookie-based storage for display purposes
export async function addDisplayInvestment(opportunityName, amount, accountName) {
  console.log("=== addDisplayInvestment START ===");
  console.log("Input:", { opportunityName, amount, accountName });
  
  const investment = {
    id: `display_${Date.now()}`,
    opportunityName,
    amount: parseFloat(amount),
    status: "ACTIVE",
    createdAt: new Date().toISOString(),
    accountName,
    opportunityCategory: "stocks",
    opportunityRiskLevel: "medium",
    expectedReturn: 15.0,
    returns: parseFloat(amount) * 0.01,
    nextReturnDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  };
  
  console.log("Created investment:", investment);
  
  // Store in cookies for persistence
  const cookieStore = await cookies();
  const existingInvestments = cookieStore.get('displayInvestments')?.value || '[]';
  const investments = JSON.parse(existingInvestments);
  investments.push(investment);
  
  cookieStore.set('displayInvestments', JSON.stringify(investments), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
  
  console.log("Stored investment in cookies, total:", investments.length);
  
  return { success: true, investment };
}

export async function getDisplayInvestments() {
  console.log("=== getDisplayInvestments START ===");
  
  // Get from cookies
  const cookieStore = await cookies();
  const existingInvestments = cookieStore.get('displayInvestments')?.value || '[]';
  const investments = JSON.parse(existingInvestments);
  
  console.log("Retrieved investments from cookies:", investments.length);
  
  const totalInvested = investments.reduce((sum, inv) => sum + inv.amount, 0);
  const totalReturns = investments.reduce((sum, inv) => sum + inv.returns, 0);
  
  const result = {
    success: true,
    investments,
    totalInvested,
    totalReturns,
  };
  
  console.log("Returning result:", result);
  return result;
}

export async function getRealAccounts() {
  try {
    console.log("=== getRealAccounts START ===");
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    console.log("User authenticated, fetching accounts...");
    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
      include: {
        accounts: true,
      },
    });
    if (!user) throw new Error("User not found");

    console.log("Found user with accounts:", user.accounts.length);
    const totalBalance = user.accounts.reduce((sum, account) => sum + (account.balance ? account.balance.toNumber() : 0), 0);

    const result = {
      success: true,
      accounts: user.accounts.map(account => ({
        ...account,
        balance: account.balance ? account.balance.toNumber() : 0
      })),
      totalBalance,
    };
    
    console.log("Returning real accounts:", result);
    return result;

  } catch (error) {
    console.error("Get Real Accounts Error:", error);
    
    // Fallback to mock accounts if database fails
    console.log("Falling back to mock accounts due to database error");
    const mockAccounts = [
      { id: "acc1", name: "WORK", balance: 5000, type: "CURRENT", isDefault: true },
      { id: "acc2", name: "SAVINGS", balance: 12000, type: "SAVINGS", isDefault: false },
      { id: "acc3", name: "PERSONAL", balance: 3500, type: "CURRENT", isDefault: false },
      { id: "acc4", name: "EMERGENCY", balance: 8000, type: "SAVINGS", isDefault: false },
    ];
    
    return {
      success: true,
      accounts: mockAccounts,
      totalBalance: mockAccounts.reduce((sum, acc) => sum + acc.balance, 0),
      fallback: true, // Flag that we're using fallback
    };
  }
}
