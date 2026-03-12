import { db } from "@/lib/prisma";

export async function GET() {
  try {
    console.log("=== TESTING DB MODELS ===");
    
    // Test if we can access different models
    const results = {};
    
    // Test basic models
    try {
      results.user = await db.user.findFirst();
      console.log("User model works:", !!results.user);
    } catch (e) {
      results.userError = e.message;
    }
    
    try {
      results.account = await db.account.findFirst();
      console.log("Account model works:", !!results.account);
    } catch (e) {
      results.accountError = e.message;
    }
    
    try {
      results.transaction = await db.transaction.findFirst();
      console.log("Transaction model works:", !!results.transaction);
    } catch (e) {
      results.transactionError = e.message;
    }
    
    try {
      results.investment = await db.investment?.findFirst?.();
      console.log("Investment model works:", !!results.investment);
    } catch (e) {
      results.investmentError = e.message;
    }
    
    // Check what's actually in db
    results.dbKeys = Object.keys(db);
    results.dbType = typeof db;
    
    // Try to access investment directly
    try {
      results.investmentDirect = db.investment;
      console.log("Direct investment access:", results.investmentDirect);
    } catch (e) {
      results.investmentDirectError = e.message;
    }

    return Response.json({
      success: true,
      results,
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error("Test DB models error:", error);
    return Response.json({ 
      error: error.message,
      stack: error.stack 
    }, { status: 500 });
  }
}
