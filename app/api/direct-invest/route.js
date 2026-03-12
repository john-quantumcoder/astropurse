import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";

export async function POST() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return Response.json({ error: "Not authenticated" }, { status: 401 });
    }

    console.log("Direct Invest - User ID:", userId);

    // Get user from database
    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
      include: { accounts: true },
    });
    
    if (!user) {
      return Response.json({ error: "User not found in database" }, { status: 404 });
    }

    console.log("Direct Invest - Found user:", user.id);
    console.log("Direct Invest - User accounts:", user.accounts);

    if (user.accounts.length === 0) {
      return Response.json({ error: "No accounts found - please create an account first" }, { status: 400 });
    }

    const account = user.accounts[0];
    const investmentAmount = 1000; // Smaller amount for testing

    console.log("Direct Invest - Using account:", account.name, "Balance:", account.balance);

    // Create transaction first
    const transaction = await db.transaction.create({
      data: {
        userId: user.id,
        accountId: account.id,
        type: "EXPENSE",
        amount: investmentAmount,
        description: "Direct Test Investment - Kenya Power Rights Issue",
        category: "INVESTMENT",
        date: new Date(),
        status: "COMPLETED",
      },
    });

    console.log("Direct Invest - Created transaction:", transaction.id);

    // Update account balance
    await db.account.update({
      where: { id: account.id },
      data: {
        balance: {
          decrement: investmentAmount,
        },
      },
    });

    console.log("Direct Invest - Updated account balance");

    // Create investment
    const investment = await db.investment.create({
      data: {
        userId: user.id,
        opportunityId: 1, // Kenya Power Rights Issue
        amount: investmentAmount,
        transactionId: transaction.id,
        status: "ACTIVE",
        createdAt: new Date(),
      },
    });

    console.log("Direct Invest - Created investment:", investment.id);

    // Get updated account balance
    const updatedAccount = await db.account.findUnique({
      where: { id: account.id },
    });

    return Response.json({
      success: true,
      message: "Direct investment created successfully",
      investment: {
        id: investment.id,
        opportunityId: investment.opportunityId,
        amount: investment.amount,
        status: investment.status,
        createdAt: investment.createdAt,
      },
      account: {
        id: account.id,
        name: account.name,
        oldBalance: parseFloat(account.balance),
        newBalance: parseFloat(updatedAccount.balance),
      },
    });

  } catch (error) {
    console.error("Direct Invest Error:", error);
    return Response.json({ 
      error: error.message,
      stack: error.stack 
    }, { status: 500 });
  }
}
