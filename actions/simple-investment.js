"use server";

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";

// Simple investment data store (for demo purposes)
let investments = [];

export async function createSimpleInvestment(opportunityId, amount, accountId) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return { success: false, error: "Unauthorized" };
    }

    // Get user
    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });
    
    if (!user) {
      return { success: false, error: "User not found" };
    }

    // Create simple investment record
    const investment = {
      id: `inv_${Date.now()}`,
      opportunityId,
      amount: parseFloat(amount),
      status: "ACTIVE",
      createdAt: new Date().toISOString(),
      userId: user.id,
      accountId,
      opportunityName: `Opportunity ${opportunityId}`,
      opportunityCategory: "stocks",
      opportunityRiskLevel: "medium",
      expectedReturn: 15.0,
      returns: parseFloat(amount) * 0.01, // 1% return
      nextReturnDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // Tomorrow
      daysSinceInvestment: 1,
    };

    // Add to our simple store
    investments.push(investment);

    return { 
      success: true, 
      investment,
      message: "Investment created successfully" 
    };

  } catch (error) {
    console.error("Create simple investment error:", error);
    return { success: false, error: error.message };
  }
}

export async function getSimpleInvestments() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return { success: false, error: "Unauthorized" };
    }

    // Get user
    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });
    
    if (!user) {
      return { success: false, error: "User not found" };
    }

    // Return investments from our simple store (filtered by user)
    const userInvestments = investments.filter(inv => inv.userId === user.id);
    
    const totalInvested = userInvestments.reduce((sum, inv) => sum + inv.amount, 0);
    const totalReturns = userInvestments.reduce((sum, inv) => sum + inv.returns, 0);

    return {
      success: true,
      investments: userInvestments,
      totalInvested,
      totalReturns,
    };

  } catch (error) {
    console.error("Get simple investments error:", error);
    return { success: false, error: error.message };
  }
}
