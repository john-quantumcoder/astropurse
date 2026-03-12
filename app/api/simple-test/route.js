import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";

export async function GET() {
  try {
    console.log("=== SIMPLE TEST START ===");
    
    // Test 1: Authentication
    const { userId } = await auth();
    console.log("Auth userId:", userId);
    
    if (!userId) {
      return Response.json({ error: "Not authenticated" }, { status: 401 });
    }

    // Test 2: Database connection
    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });
    
    console.log("Database user:", user);
    
    if (!user) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    // Test 3: Check accounts
    const accounts = await db.account.findMany({
      where: { userId: user.id },
    });
    
    console.log("Accounts:", accounts);

    // Test 4: Check investments
    const investments = await db.investment.findMany({
      where: { userId: user.id },
    });
    
    console.log("Investments:", investments);

    // Test 5: Create a test investment directly
    if (accounts.length > 0 && investments.length === 0) {
      console.log("Creating test investment...");
      
      const account = accounts[0];
      
      // Create transaction
      const transaction = await db.transaction.create({
        data: {
          userId: user.id,
          accountId: account.id,
          type: "EXPENSE",
          amount: 500,
          description: "Simple Test Investment",
          category: "INVESTMENT",
          date: new Date(),
          status: "COMPLETED",
        },
      });

      // Create investment
      const investment = await db.investment.create({
        data: {
          userId: user.id,
          opportunityId: 1,
          amount: 500,
          transactionId: transaction.id,
          status: "ACTIVE",
        },
      });

      console.log("Created investment:", investment.id);
      
      return Response.json({
        success: true,
        message: "Test investment created",
        investment: investment,
        transaction: transaction,
        account: account,
      });
    }

    return Response.json({
      success: true,
      userId: user.id,
      accountsCount: accounts.length,
      investmentsCount: investments.length,
      accounts: accounts.map(a => ({ 
        id: a.id, 
        name: a.name, 
        balance: a.balance ? a.balance.toNumber() : 0,
        type: a.type,
        isDefault: a.isDefault
      })),
      investments: investments.map(i => ({ 
        id: i.id, 
        amount: i.amount ? i.amount.toNumber() : 0,
        status: i.status,
        opportunityId: i.opportunityId
      })),
    });

  } catch (error) {
    console.error("SIMPLE TEST ERROR:", error);
    return Response.json({ 
      error: error.message,
      stack: error.stack 
    }, { status: 500 });
  }
}
