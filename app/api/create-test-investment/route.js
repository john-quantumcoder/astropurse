import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";

export async function POST() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return Response.json({ error: "Not authenticated" }, { status: 401 });
    }

    console.log("Test Investment - User ID:", userId);

    // Get user from database
    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
      include: { accounts: true },
    });
    
    if (!user) {
      return Response.json({ error: "User not found in database" }, { status: 404 });
    }

    if (user.accounts.length === 0) {
      return Response.json({ error: "No accounts found" }, { status: 400 });
    }

    const account = user.accounts[0];
    const investmentAmount = 2500;

    // Check if account has sufficient balance
    if (parseFloat(account.balance) < investmentAmount) {
      return Response.json({ 
        error: "Insufficient funds",
        required: investmentAmount,
        available: parseFloat(account.balance)
      }, { status: 400 });
    }

    console.log("Test Investment - Using account:", account.name, "Balance:", account.balance);

    // Create transaction first
    const transaction = await db.transaction.create({
      data: {
        userId: user.id,
        accountId: account.id,
        type: "EXPENSE",
        amount: investmentAmount,
        description: "Test Investment - Kenya Power Rights Issue",
        category: "INVESTMENT",
        date: new Date(),
        status: "COMPLETED",
      },
    });

    console.log("Test Investment - Created transaction:", transaction.id);

    // Update account balance
    await db.account.update({
      where: { id: account.id },
      data: {
        balance: {
          decrement: investmentAmount,
        },
      },
    });

    console.log("Test Investment - Updated account balance");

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

    console.log("Test Investment - Created investment:", investment.id);

    // Get updated account balance
    const updatedAccount = await db.account.findUnique({
      where: { id: account.id },
    });

    return Response.json({
      success: true,
      message: "Test investment created successfully",
      investment: {
        id: investment.id,
        opportunityId: investment.opportunityId,
        amount: investment.amount,
        status: investment.status,
        createdAt: investment.createdAt,
      },
      transaction: {
        id: transaction.id,
        amount: transaction.amount,
        description: transaction.description,
      },
      account: {
        id: account.id,
        name: account.name,
        oldBalance: parseFloat(account.balance),
        newBalance: parseFloat(updatedAccount.balance),
      },
    });

  } catch (error) {
    console.error("Test Investment Error:", error);
    return Response.json({ 
      error: error.message,
      stack: error.stack 
    }, { status: 500 });
  }
}
