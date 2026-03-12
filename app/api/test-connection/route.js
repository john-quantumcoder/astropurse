import { db } from "@/lib/prisma";

export async function GET() {
  try {
    // Test if we can access the database
    const userCount = await db.user.count();
    const accountCount = await db.account.count();
    const transactionCount = await db.transaction.count();
    const statementCount = await db.statement.count();
    
    return Response.json({
      success: true,
      message: "Database connection successful",
      counts: {
        users: userCount,
        accounts: accountCount,
        transactions: transactionCount,
        statements: statementCount
      }
    });
  } catch (error) {
    console.error("Database test error:", error);
    return Response.json({
      success: false,
      error: error.message,
      stack: error.stack
    }, { status: 500 });
  }
}
