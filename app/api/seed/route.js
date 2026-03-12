import { seedTransactions } from "@/actions/seed";

export async function GET() {
  // SECURITY CHECK: Prevent accidental seeding in Production
  // You can set this in your .env file
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_SEEDING !== "true") {
    return Response.json(
      { 
        success: false, 
        error: "Seeding is disabled in production for safety." 
      }, 
      { status: 403 }
    );
  }

  try {
    const result = await seedTransactions();
    
    // Success Response
    return Response.json({
      ...result,
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV
    });

  } catch (error) {
    console.error("Critical Seeding Error:", error);
    
    // Specific check for Prisma/Database timeouts
    const isTimeout = error.message?.includes("timeout") || error.code === "P2024";

    return Response.json(
      { 
        success: false, 
        error: isTimeout 
          ? "Database timeout: The seeding operation exceeded the allowed duration." 
          : "Internal Server Error during data injection.",
        details: process.env.NODE_ENV === "development" ? error.message : undefined
      }, 
      { status: isTimeout ? 504 : 500 }
    );
  }
}