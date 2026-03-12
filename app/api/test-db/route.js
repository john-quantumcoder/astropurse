import { db } from "@/lib/prisma";

export async function GET() {
  try {
    // Test basic database connection
    const result = await db.$queryRaw`SELECT 1 as test`;
    
    // Test if models are available
    const models = Object.keys(db);
    
    return Response.json({
      success: true,
      databaseConnected: true,
      models: models,
      hasStatementModel: models.includes('statement'),
      testResult: result
    });
  } catch (error) {
    return Response.json({
      success: false,
      error: error.message,
      databaseConnected: false
    }, { status: 500 });
  }
}
