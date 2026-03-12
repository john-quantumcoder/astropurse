import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

// Initialize Gemini 1.5 Flash
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Kenyan context mapping for intelligent categorization
const KENYAN_CONTEXT_MAP = {
  // Pay Bill mappings
  "888880": { category: "utilities", subcategory: "KPLC", type: "EXPENSE", merchant: "Kenya Power" },
  "222222": { category: "utilities", subcategory: "Water", type: "EXPENSE", merchant: "Nairobi Water" },
  "977777": { category: "utilities", subcategory: "Internet", type: "EXPENSE", merchant: "Safaricom Home Fibre" },
  
  // Common merchant codes
  "Safaricom": { category: "utilities", subcategory: "Airtime/Data", type: "EXPENSE" },
  "KPLC": { category: "utilities", subcategory: "Electricity", type: "EXPENSE" },
  "NCBA": { category: "banking", subcategory: "Bank Fees", type: "EXPENSE" },
  "Equity": { category: "banking", subcategory: "Bank Fees", type: "EXPENSE" },
  "Cooperative": { category: "banking", subcategory: "Bank Fees", type: "EXPENSE" },
  
  // Transaction type patterns
  "Customer Transfer": { category: "transfers", type: "EXPENSE" },
  "Customer Receive": { category: "transfers", type: "INCOME" },
  "Pay Bill": { category: "utilities", type: "EXPENSE" },
  "Buy Goods": { category: "shopping", type: "EXPENSE" },
  "Merchant Payment": { category: "shopping", type: "EXPENSE" },
  "Funds Transfer": { category: "fees", type: "EXPENSE" },
  "Withdraw": { category: "transfers", type: "EXPENSE" },
  "Deposit": { category: "transfers", type: "INCOME" },
};

export async function POST(req) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return new Response("Unauthorized", { status: 401 });
    }

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
      include: {
        categories: {
          where: { isActive: true }
        }
      },
    });

    if (!user) throw new Error("User not found");

    const formData = await req.formData();
    const file = formData.get("file");
    const scanType = formData.get("type") || "receipt"; // "receipt" or "mpesa"

    if (!file) {
      return NextResponse.json(
        { error: "No file provided" },
        { status: 400 }
      );
    }

    // Convert file to base64 for Gemini
    const arrayBuffer = await file.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');
    const mimeType = file.type;

    // Initialize Gemini 1.5 Flash model
    const model = genAI.getGenerativeModel({ 
      model: "gemini-1.5-flash",
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.1, // Low temperature for consistent results
      },
    });

    // Build context-aware prompt
    const prompt = buildScanPrompt(scanType, user.categories);

    // Create image part
    const imagePart = {
      inlineData: {
        data: base64,
        mimeType: mimeType,
      },
    };

    // Generate content
    const result = await model.generateContent([prompt, imagePart]);
    const response = await result.response;
    const text = response.text();

    // Parse AI response
    let parsedData;
    try {
      const jsonStart = text.indexOf('{');
      const jsonEnd = text.lastIndexOf('}') + 1;
      const jsonString = text.slice(jsonStart, jsonEnd);
      parsedData = JSON.parse(jsonString);
    } catch (error) {
      console.error("Failed to parse AI response:", error);
      return NextResponse.json(
        { error: "Failed to parse scan results" },
        { status: 500 }
      );
    }

    if (parsedData.error) {
      return NextResponse.json(
        { error: parsedData.error },
        { status: 400 }
      );
    }

    // Apply Kenyan context mapping
    const enrichedData = applyKenyanContext(parsedData, scanType);

    // Check for new category suggestions
    const categorySuggestion = await checkCategorySuggestion(enrichedData, user);

    return NextResponse.json({
      success: true,
      data: enrichedData,
      categorySuggestion,
      scanType,
    });

  } catch (error) {
    console.error("Scanner API Error:", error);
    return NextResponse.json(
      { error: "Scanning failed. Please try again." },
      { status: 500 }
    );
  }
}

function buildScanPrompt(scanType, userCategories) {
  const existingCategories = userCategories.map(cat => ({
    id: cat.id,
    name: cat.name,
    type: cat.type
  }));

  if (scanType === "mpesa") {
    return `
      You are an expert M-Pesa statement analyzer for Kenyan financial data.
      Extract ALL transactions from this M-Pesa statement image.

      **EXTRACTION RULES:**
      1. Receipt No. -> Extract exactly as shown (e.g., "QG82D8F92L")
      2. Details -> Parse for merchant name and description
      3. Withdrawn -> If present, set type to "EXPENSE"
      4. Paid In -> If present, set type to "INCOME"
      5. Date -> Convert to YYYY-MM-DD format
      6. Amount -> Extract numeric value only

      **KENYAN CONTEXT RECOGNITION:**
      - Pay Bill to 888880 -> Auto-categorize as "utilities" (KPLC)
      - Pay Bill to 222222 -> Auto-categorize as "utilities" (Nairobi Water)
      - Merchant Payment -> Auto-categorize as "shopping"
      - Customer Transfer -> Auto-categorize as "transfers"
      - Transaction Fee -> Recognize and categorize as "fees"

      **EXISTING USER CATEGORIES:**
      ${JSON.stringify(existingCategories, null, 2)}

      **RESPONSE FORMAT:**
      Return JSON array:
      [
        {
          "receiptNo": "QG82D8F92L",
          "type": "EXPENSE",
          "amount": 1050.00,
          "description": "Customer Transfer to 0712345678",
          "merchant": "Customer Transfer",
          "date": "2024-12-01",
          "category": "transfers",
          "isNewCategory": false
        }
      ]

      If you suggest a category not in the user's existing list, set "isNewCategory": true.
    `;
  } else {
    return `
      You are an expert receipt analyzer for Kenyan retail receipts.
      Extract transaction details from this receipt image.

      **EXTRACTION RULES:**
      1. Merchant/Store name -> Extract business name
      2. Total amount -> Extract numeric value
      3. Date -> Convert to YYYY-MM-DD format
      4. Items -> Extract major items if readable
      5. Transaction type -> Always "EXPENSE" for receipts

      **KENYAN RETAIL CONTEXT:**
      - Common retailers: Tuskys, Naivas, Carrefour, Quickmart, Chandarana
      - Common categories: groceries, shopping, food, entertainment
      - Look for VAT registration numbers
      - Identify payment method (M-Pesa, Card, Cash)

      **EXISTING USER CATEGORIES:**
      ${JSON.stringify(existingCategories, null, 2)}

      **RESPONSE FORMAT:**
      Return JSON object:
      {
        "merchant": "Naivas Supermarket",
        "amount": 2345.67,
        "date": "2024-12-01",
        "description": "Grocery shopping at Naivas",
        "items": ["Milk", "Bread", "Vegetables"],
        "category": "groceries",
        "type": "EXPENSE",
        "isNewCategory": false,
        "confidence": 0.95
      }

      If you suggest a category not in the user's existing list, set "isNewCategory": true.
    `;
  }
}

function applyKenyanContext(data, scanType) {
  if (scanType === "mpesa" && Array.isArray(data)) {
    return data.map(transaction => {
      // Apply Kenyan context mapping
      const details = transaction.description || transaction.details || "";
      
      // Check Pay Bill numbers
      const payBillMatch = details.match(/Pay Bill to (\d+)/);
      if (payBillMatch) {
        const billNumber = payBillMatch[1];
        const context = KENYAN_CONTEXT_MAP[billNumber];
        if (context) {
          return {
            ...transaction,
            category: context.category,
            merchant: context.merchant || transaction.merchant,
            type: context.type
          };
        }
      }

      // Check merchant names
      for (const [key, context] of Object.entries(KENYAN_CONTEXT_MAP)) {
        if (details.toLowerCase().includes(key.toLowerCase())) {
          return {
            ...transaction,
            category: context.category,
            type: context.type
          };
        }
      }

      // Check transaction patterns
      for (const [pattern, context] of Object.entries(KENYAN_CONTEXT_MAP)) {
        if (details.toLowerCase().includes(pattern.toLowerCase())) {
          return {
            ...transaction,
            category: context.category,
            type: context.type
          };
        }
      }

      return transaction;
    });
  }

  return data;
}

async function checkCategorySuggestion(data, user) {
  const suggestedCategories = [];
  
  if (Array.isArray(data)) {
    // M-Pesa statement
    for (const transaction of data) {
      if (transaction.isNewCategory && transaction.category) {
        const existingCategory = user.categories.find(
          cat => cat.name.toLowerCase() === transaction.category.toLowerCase()
        );
        
        if (!existingCategory) {
          suggestedCategories.push({
            name: transaction.category,
            type: transaction.type,
            reason: "Detected in M-Pesa statement",
            confidence: 0.8
          });
        }
      }
    }
  } else if (data.isNewCategory && data.category) {
    // Single receipt
    const existingCategory = user.categories.find(
      cat => cat.name.toLowerCase() === data.category.toLowerCase()
    );
    
    if (!existingCategory) {
      suggestedCategories.push({
        name: data.category,
        type: data.type,
        reason: "Detected in receipt scanning",
        confidence: data.confidence || 0.7
      });
    }
  }

  return suggestedCategories.length > 0 ? suggestedCategories : null;
}
