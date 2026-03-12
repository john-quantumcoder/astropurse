"use server";

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { revalidatePath } from "next/cache";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export async function detectSubscriptions() {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
      include: {
        transactions: {
          orderBy: { date: "desc" },
          take: 200, // Last 200 transactions
        },
        subscriptions: true,
      },
    });
    if (!user) throw new Error("User not found");

    // Analyze transactions for subscription patterns
    const subscriptionCandidates = await analyzeSubscriptionPatterns(user.transactions);
    
    // Compare with existing subscriptions
    const newSubscriptions = subscriptionCandidates.filter(candidate => 
      !user.subscriptions.some(existing => 
        existing.name.toLowerCase() === candidate.name.toLowerCase()
      )
    );

    // Save detected subscriptions
    const savedSubscriptions = await Promise.all(
      newSubscriptions.map(async (sub) => {
        return await db.subscription.create({
          data: {
            userId: user.id,
            name: sub.name,
            description: sub.description,
            amount: sub.amount,
            currency: sub.currency || "KES",
            billingCycle: sub.billingCycle,
            nextBilling: sub.nextBilling,
            isActive: true,
            isZombie: false, // Initially mark as active
            categoryId: sub.categoryId,
          },
        });
      })
    );

    // Check for zombie subscriptions (inactive but still being charged)
    const zombieSubscriptions = await detectZombieSubscriptions(user.transactions, user.subscriptions);

    revalidatePath("/subscriptions");
    
    return {
      success: true,
      detectedSubscriptions: savedSubscriptions,
      zombieSubscriptions,
      totalFound: savedSubscriptions.length + zombieSubscriptions.length,
    };

  } catch (error) {
    console.error("Detect Subscriptions Error:", error);
    return { success: false, error: error.message };
  }
}

async function analyzeSubscriptionPatterns(transactions) {
  // Group transactions by merchant/description patterns
  const transactionGroups = {};
  
  transactions.forEach(transaction => {
    if (transaction.type !== "EXPENSE") return;
    
    const key = normalizeMerchantName(transaction.description);
    if (!transactionGroups[key]) {
      transactionGroups[key] = [];
    }
    transactionGroups[key].push(transaction);
  });

  const candidates = [];

  for (const [merchant, txns] of Object.entries(transactionGroups)) {
    if (txns.length < 2) continue; // Need at least 2 transactions to detect pattern

    // Sort by date
    txns.sort((a, b) => new Date(a.date) - new Date(b.date));

    // Analyze for recurring patterns
    const pattern = analyzeRecurringPattern(txns);
    if (pattern.isRecurring) {
      candidates.push({
        name: merchant,
        description: `${pattern.billingCycle} subscription detected from transaction analysis`,
        amount: pattern.averageAmount,
        currency: "KES",
        billingCycle: pattern.billingCycle,
        nextBilling: calculateNextBilling(txns[txns.length - 1].date, pattern.billingCycle),
        categoryId: getCategorIdForMerchant(merchant),
        confidence: pattern.confidence,
        transactionCount: txns.length,
      });
    }
  }

  return candidates;
}

async function detectZombieSubscriptions(transactions, existingSubscriptions) {
  const zombies = [];
  const threeMonthsAgo = new Date();
  threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

  for (const subscription of existingSubscriptions) {
    if (!subscription.isActive) continue;

    // Check if there have been recent transactions for this subscription
    const recentTransactions = transactions.filter(txn => 
      txn.date >= threeMonthsAgo &&
      normalizeMerchantName(txn.description) === normalizeMerchantName(subscription.name)
    );

    // If no recent transactions but subscription is still marked as active
    if (recentTransactions.length === 0) {
      // Use AI to determine if it's really a zombie
      const isZombie = await analyzeWithAI(subscription, transactions);
      
      if (isZombie) {
        await db.subscription.update({
          where: { id: subscription.id },
          data: { isZombie: true },
        });
        
        zombies.push({
          ...subscription,
          reason: "No recent transactions found",
          lastCharge: getLastTransactionDate(transactions, subscription.name),
          potentialSavings: subscription.amount,
        });
      }
    }
  }

  return zombies;
}

async function analyzeWithAI(subscription, allTransactions) {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    
    const recentTransactions = allTransactions
      .filter(txn => txn.date >= new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)) // Last 90 days
      .slice(0, 50);

    const prompt = `
      Analyze if this subscription is a "zombie subscription" (inactive but still being charged).
      
      Subscription Details:
      - Name: ${subscription.name}
      - Amount: KES ${subscription.amount}
      - Billing Cycle: ${subscription.billingCycle}
      - Next Billing: ${subscription.nextBilling}
      
      Recent Transactions (last 90 days):
      ${recentTransactions.map(t => `- ${t.description}: KES ${t.amount} on ${t.date}`).join('\n')}
      
      A zombie subscription is:
      1. A service the user no longer uses
      2. Still being charged regularly
      3. Often forgotten or neglected
      4. Could be cancelled without impacting the user's lifestyle
      
      Common Kenyan zombie subscriptions:
      - Unused streaming services (Netflix, Showmax, etc.)
      - Forgotten app subscriptions
      - Gym memberships not being used
      - Software licenses no longer needed
      - Old mobile money services
      
      Analyze and respond with ONLY "ZOMBIE" or "ACTIVE" based on the evidence.
    `;

    const result = await model.generateContent(prompt);
    const response = result.response.text().trim().toUpperCase();
    
    return response === "ZOMBIE";
  } catch (error) {
    console.error("AI Analysis Error:", error);
    return false; // Default to not marking as zombie if AI fails
  }
}

function normalizeMerchantName(description) {
  if (!description) return "Unknown";
  
  // Common normalization rules for Kenyan services
  let normalized = description.toLowerCase()
    .replace(/\b(pay bill to|customer transfer to|buy goods from)\b/gi, '')
    .replace(/\d+/g, '') // Remove numbers
    .replace(/\s+/g, ' ')
    .trim();

  // Common merchant name mappings
  const merchantMappings = {
    'netflix': 'Netflix',
    'showmax': 'Showmax',
    'dstv': 'DSTV',
    'gotv': 'GOtv',
    'safaricom': 'Safaricom',
    'airtel': 'Airtel',
    'telkom': 'Telkom',
    'zuku': 'Zuku',
    'jumia': 'Jumia',
    'bolt': 'Bolt',
    'uber': 'Uber',
    'little': 'Little Cab',
  };

  for (const [key, value] of Object.entries(merchantMappings)) {
    if (normalized.includes(key)) {
      return value;
    }
  }

  return normalized.split(' ')[0]; // Return first word as merchant name
}

function analyzeRecurringPattern(transactions) {
  if (transactions.length < 2) return { isRecurring: false };

  const amounts = transactions.map(t => parseFloat(t.amount));
  const averageAmount = amounts.reduce((sum, amt) => sum + amt, 0) / amounts.length;
  const variance = amounts.reduce((sum, amt) => sum + Math.pow(amt - averageAmount, 2), 0) / amounts.length;
  const standardDeviation = Math.sqrt(variance);

  // Check if amounts are consistent (within 20% of average)
  const isConsistentAmount = standardDeviation <= (averageAmount * 0.2);

  // Analyze timing patterns
  const intervals = [];
  for (let i = 1; i < transactions.length; i++) {
    const daysDiff = Math.ceil((new Date(transactions[i].date) - new Date(transactions[i-1].date)) / (1000 * 60 * 60 * 24));
    intervals.push(daysDiff);
  }

  const averageInterval = intervals.reduce((sum, interval) => sum + interval, 0) / intervals.length;
  
  let billingCycle = "unknown";
  let confidence = 0;

  if (averageInterval >= 25 && averageInterval <= 35) {
    billingCycle = "monthly";
    confidence += 0.4;
  } else if (averageInterval >= 85 && averageInterval <= 95) {
    billingCycle = "quarterly";
    confidence += 0.3;
  } else if (averageInterval >= 350 && averageInterval <= 380) {
    billingCycle = "yearly";
    confidence += 0.2;
  } else if (averageInterval >= 6 && averageInterval <= 8) {
    billingCycle = "weekly";
    confidence += 0.3;
  }

  if (isConsistentAmount) confidence += 0.3;
  if (transactions.length >= 3) confidence += 0.2;
  if (transactions.length >= 6) confidence += 0.1;

  return {
    isRecurring: confidence >= 0.5,
    billingCycle,
    averageAmount,
    confidence: Math.min(confidence, 1.0),
  };
}

function calculateNextBilling(lastTransactionDate, billingCycle) {
  const lastDate = new Date(lastTransactionDate);
  const nextDate = new Date(lastDate);

  switch (billingCycle) {
    case "weekly":
      nextDate.setDate(nextDate.getDate() + 7);
      break;
    case "monthly":
      nextDate.setMonth(nextDate.getMonth() + 1);
      break;
    case "quarterly":
      nextDate.setMonth(nextDate.getMonth() + 3);
      break;
    case "yearly":
      nextDate.setFullYear(nextDate.getFullYear() + 1);
      break;
    default:
      nextDate.setMonth(nextDate.getMonth() + 1); // Default to monthly
  }

  return nextDate;
}

function getCategorIdForMerchant(merchant) {
  const categoryMappings = {
    'Netflix': 'Entertainment',
    'Showmax': 'Entertainment',
    'DSTV': 'Entertainment',
    'GOtv': 'Entertainment',
    'Safaricom': 'Telecommunications',
    'Airtel': 'Telecommunications',
    'Telkom': 'Telecommunications',
    'Zuku': 'Telecommunications',
    'Jumia': 'Shopping',
    'Bolt': 'Transport',
    'Uber': 'Transport',
    'Little': 'Transport',
  };

  return categoryMappings[merchant] || 'Subscriptions';
}

function getLastTransactionDate(transactions, merchantName) {
  const merchantTransactions = transactions
    .filter(txn => normalizeMerchantName(txn.description) === normalizeMerchantName(merchantName))
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  return merchantTransactions.length > 0 ? merchantTransactions[0].date : null;
}

export async function getSubscriptions() {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });
    if (!user) throw new Error("User not found");

    const subscriptions = await db.subscription.findMany({
      where: { userId: user.id },
      orderBy: { nextBilling: "asc" },
    });

    const totalMonthlyCost = subscriptions
      .filter(sub => sub.billingCycle === "monthly" && sub.isActive)
      .reduce((sum, sub) => sum + parseFloat(sub.amount), 0);

    const totalAnnualCost = subscriptions.reduce((sum, sub) => {
      const amount = parseFloat(sub.amount);
      switch (sub.billingCycle) {
        case "monthly": return sum + (amount * 12);
        case "quarterly": return sum + (amount * 4);
        case "yearly": return sum + amount;
        case "weekly": return sum + (amount * 52);
        default: return sum;
      }
    }, 0);

    const zombieSavings = subscriptions
      .filter(sub => sub.isZombie)
      .reduce((sum, sub) => sum + parseFloat(sub.amount), 0);

    return {
      success: true,
      subscriptions: subscriptions.map(sub => ({
        ...sub,
        amount: parseFloat(sub.amount),
        daysUntilBilling: Math.ceil((new Date(sub.nextBilling) - new Date()) / (1000 * 60 * 60 * 24)),
        isOverdue: new Date(sub.nextBilling) < new Date(),
      })),
      summary: {
        totalActive: subscriptions.filter(sub => sub.isActive && !sub.isZombie).length,
        totalZombies: subscriptions.filter(sub => sub.isZombie).length,
        totalMonthlyCost,
        totalAnnualCost,
        potentialZombieSavings: zombieSavings,
      },
    };

  } catch (error) {
    console.error("Get Subscriptions Error:", error);
    return { success: false, error: error.message };
  }
}

export async function updateSubscription(subscriptionId, updates) {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });
    if (!user) throw new Error("User not found");

    // Verify subscription ownership
    const subscription = await db.subscription.findUnique({
      where: { id: subscriptionId },
    });

    if (!subscription || subscription.userId !== user.id) {
      throw new Error("Subscription not found");
    }

    const updatedSubscription = await db.subscription.update({
      where: { id: subscriptionId },
      data: {
        ...updates,
        updatedAt: new Date(),
      },
    });

    revalidatePath("/subscriptions");
    return { success: true, subscription: updatedSubscription };

  } catch (error) {
    console.error("Update Subscription Error:", error);
    return { success: false, error: error.message };
  }
}

export async function cancelSubscription(subscriptionId) {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });
    if (!user) throw new Error("User not found");

    // Verify subscription ownership
    const subscription = await db.subscription.findUnique({
      where: { id: subscriptionId },
    });

    if (!subscription || subscription.userId !== user.id) {
      throw new Error("Subscription not found");
    }

    await db.subscription.update({
      where: { id: subscriptionId },
      data: {
        isActive: false,
        updatedAt: new Date(),
      },
    });

    revalidatePath("/subscriptions");
    return { 
      success: true, 
      message: `Successfully cancelled ${subscription.name}. Annual savings: KES ${(parseFloat(subscription.amount) * 12).toLocaleString()}` 
    };

  } catch (error) {
    console.error("Cancel Subscription Error:", error);
    return { success: false, error: error.message };
  }
}
