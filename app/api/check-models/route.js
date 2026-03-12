import { db } from "@/lib/prisma";

export async function GET() {
  try {
    console.log("=== CHECKING PRISMA MODELS ===");
    
    // Check what's available in db object
    const availableModels = Object.keys(db).filter(key => typeof db[key] === 'object' && db[key] !== null);
    
    console.log("Available models:", availableModels);
    
    // Test each model
    const modelTests = {};
    for (const model of availableModels) {
      try {
        modelTests[model] = {
          exists: true,
          hasFindMany: typeof db[model].findMany === 'function',
          hasCreate: typeof db[model].create === 'function',
        };
      } catch (error) {
        modelTests[model] = {
          exists: false,
          error: error.message,
        };
      }
    }

    // Convert any Decimal values to plain numbers for JSON serialization
    const safeStringify = (obj) => {
      return JSON.stringify(obj, (key, value) => {
        // Convert Decimal objects to numbers
        if (value && typeof value === 'object' && value.toNumber) {
          return value.toNumber();
        }
        return value;
      });
    };

    return Response.json({
      success: true,
      availableModels,
      modelTests,
      dbKeys: Object.keys(db),
    });

  } catch (error) {
    console.error("Check models error:", error);
    return Response.json({ 
      error: error.message,
      stack: error.stack 
    }, { status: 500 });
  }
}
