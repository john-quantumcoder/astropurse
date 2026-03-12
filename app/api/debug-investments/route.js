import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return Response.json({ error: "Not authenticated" }, { status: 401 });
    }

    console.log("Debug API - User ID:", userId);

    // Get user from database
    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });
    
    if (!user) {
      return Response.json({ error: "User not found in database" }, { status: 404 });
    }

    console.log("Debug API - Found user:", user.id);

    // Get all accounts
    const accounts = await db.account.findMany({
      where: { userId: user.id },
    });

    console.log("Debug API - User accounts:", accounts);

    // Get all investments
    const investments = await db.investment.findMany({
      where: { userId: user.id },
      include: {
        transaction: true,
      },
    });

    console.log("Debug API - Raw investments:", investments);

    // Get all transactions
    const transactions = await db.transaction.findMany({
      where: { userId: user.id },
      take: 10,
      orderBy: { createdAt: 'desc' },
    });

    console.log("Debug API - Recent transactions:", transactions);

    return Response.json({
      success: true,
      userId: user.id,
      accountsCount: accounts.length,
      accounts: accounts.map(acc => ({
        id: acc.id,
        name: acc.name,
        balance: acc.balance,
        type: acc.type,
      })),
      investmentsCount: investments.length,
      investments: investments.map(inv => ({
        id: inv.id,
        opportunityId: inv.opportunityId,
        amount: inv.amount,
        status: inv.status,
        createdAt: inv.createdAt,
        hasTransaction: !!inv.transaction,
        transactionAccountId: inv.transaction?.accountId,
      })),
      transactionsCount: transactions.length,
      recentTransactions: transactions.map(tx => ({
        id: tx.id,
        type: tx.type,
        amount: tx.amount,
        description: tx.description,
        category: tx.category,
        date: tx.date,
      })),
    });

  } catch (error) {
    console.error("Debug API Error:", error);
    return Response.json({ 
      error: error.message,
      stack: error.stack 
    }, { status: 500 });
  }
}
