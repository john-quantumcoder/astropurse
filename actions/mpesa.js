"use server";

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } from "@google/generative-ai";
import * as pdfParse from "pdf-parse";
import { revalidatePath } from "next/cache";

/**
 * 1. Read PDF Buffer and extract raw text using pdf-parse.
 * 2. Send text to Gemini to map Safaricom terms to categories.
 * 3. Save to Prisma and skip duplicates.
 */
export async function parseMPesaStatement(formData) {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");
    
    // Check if Prisma client is properly initialized
    if (!db || !db.statement) {
      throw new Error("Database client not properly initialized. Statement model not found.");
    }
    
    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });

    if (!user) throw new Error("User not found");

    const file = formData.get("file");
    const accountId = formData.get("accountId");

    if (!file || !accountId) {
      throw new Error("File and Account ID are required");
    }

    // 1. Initial State: Track Statement Upload
    const statementRecord = await db.statement.create({
      data: {
        userId: user.id,
        fileName: file.name,
        status: "PROCESSING"
      }
    });

    try {
      // 2. Read PDF using pdf-parse
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      
      // pdf-parse is much simpler: one function call
      const pdfData = await pdfParse.default(buffer);
      const rawText = pdfData.text.trim();

      if (!rawText) {
        throw new Error("Could not extract any text from this PDF.");
      }

      // Ensure API Key exists
      if (!process.env.GEMINI_API_KEY) {
        throw new Error("Google Gemini API Key is missing");
      }

      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({ 
        model: "gemini-1.5-flash",
        safetySettings: [
          { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
          { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
          { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
          { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
        ]
      });

      // 3. Enhanced Prompt Engineering for M-Pesa extraction with Kenyan context
      const prompt = `
        You are a financial data extraction expert for Kenyan M-Pesa statements.
        Extract ALL transactions from the following M-Pesa statement text with enhanced categorization.

        Statement Format Analysis:
        - Date format: DD/MM/YYYY (e.g., 01/10/2024)
        - Receipt Numbers: Format like "QG82D8F92L"
        - Transaction Details include: "Customer Transfer to", "Pay Bill to", "Buy Goods", "Customer Receive from"
        - Phone numbers are in format: 07XXXXXXXX
        - Business names appear after transaction types

        Enhanced Extraction Rules:
        1. "Customer Transfer to" -> "EXPENSE" (Category: Transfers)
        2. "Pay Bill to" -> "EXPENSE" (Smart categorization):
           - KPLC, KENYA POWER -> Utilities
           - ZUKU, SAFARICOM, AIRTEL -> Telecommunications  
           - NAIROBI WATER, WASREB -> Utilities
           - GOtv, DSTV, SHOWMAX -> Entertainment
           - UBER, BOLT -> Transport
           - JUMIA FOOD, GLOVO, BOLT FOOD -> Food Delivery
           - NAIVAS, TUSKYS, CARREFOUR -> Groceries
           - KENYA AIRWAYS, JAMBOJET -> Travel
        3. "Buy Goods" -> "EXPENSE" (Category: Shopping/Groceries)
        4. "Customer Receive from" -> "INCOME" (Category: Income)
        5. "Funds Transfer Charges" -> "EXPENSE" (Category: Fees)
        6. "Withdraw Charges" -> "EXPENSE" (Category: Fees)
        7. "Customer Deposit of Funds" -> "INCOME" (Category: Deposits)
        8. Extract the exact Receipt Number from the "Receipt No:" column
        9. Convert DD/MM/YYYY to ISO format (YYYY-MM-DDTHH:mm:ssZ)
        10. Use amounts from "Paid In" column for INCOME, "Withdrawn" column for EXPENSE
        11. Balance column shows running balance - ignore for amount calculation
        12. Identify recurring patterns for subscription detection

        Kenyan Business Intelligence:
        - Common utility providers: KPLC, Nairobi Water, Safaricom, Airtel
        - Popular retailers: Naivas, Tuskys, Carrefour, Quickmart
        - Transport services: Uber, Bolt, Little Cab
        - Entertainment: Showmax, DSTV, GOtv, Netflix
        - Food delivery: Jumia Food, Glovo, Bolt Food

        Examples:
        - "Customer Transfer to 0712345678 - John Doe" -> EXPENSE, Transfers
        - "Pay Bill to KPLC 123456" -> EXPENSE, Utilities  
        - "Buy Goods 654321" -> EXPENSE, Shopping
        - "Customer Receive from 0723456789 - Jane Smith" -> INCOME, Income
        - "Pay Bill to SAFARICOM 543210" -> EXPENSE, Telecommunications

        Respond ONLY with a valid JSON array of objects.
        Format:
        [
          {
            "amount": 1050.00,
            "type": "EXPENSE",
            "description": "Customer Transfer to 0712345678 - John Doe",
            "category": "Transfers",
            "date": "2024-10-01T14:30:00Z",
            "mpesaReceiptNumber": "QG82D8F92L",
            "isRecurring": false,
            "possibleSubscription": false
          }
        ]

        M-Pesa Statement Text:
        ${rawText.substring(0, 20000)}
      `;

      const result = await model.generateContent(prompt);
      const textResponse = result.response.text().trim();
      
      // Sanitize JSON response from AI
      const jsonStart = textResponse.indexOf('[');
      const jsonEnd = textResponse.lastIndexOf(']') + 1;
      const jsonString = textResponse.slice(jsonStart, jsonEnd);

      const parsedTransactions = JSON.parse(jsonString);
      
      if (!Array.isArray(parsedTransactions)) {
        throw new Error("Gemini failed to return a valid transaction list.");
      }

      // Helper function to convert DD/MM/YYYY to ISO date
      function convertMpesaDate(dateString) {
        try {
          // Handle DD/MM/YYYY format
          if (dateString.includes('/')) {
            const [day, month, year] = dateString.split('/');
            const date = new Date(`${year}-${month}-${day}T12:00:00Z`);
            return date.toISOString();
          }
          // Fallback to regular date parsing
          return new Date(dateString).toISOString();
        } catch (error) {
          console.warn("Date parsing error:", dateString, error);
          return new Date().toISOString(); // Fallback to current date
        }
      }

      // 4. Batch Insert into Database
      let importedCount = 0;
      let skippedCount = 0;

      for (const t of parsedTransactions) {
        // Validation check
        if (!t.mpesaReceiptNumber) continue;

        // Duplicate Check
        const existingTx = await db.transaction.findUnique({
          where: { mpesaReceiptNumber: t.mpesaReceiptNumber }
        });

        if (existingTx) {
          skippedCount++;
          continue;
        }

        // Convert date properly
        const isoDate = convertMpesaDate(t.date);

        await db.transaction.create({
          data: {
            userId: user.id,
            accountId: accountId,
            type: t.type === "INCOME" ? "INCOME" : "EXPENSE",
            amount: Math.abs(parseFloat(t.amount)) || 0,
            description: t.description,
            category: t.category || "Uncategorized",
            date: new Date(isoDate),
            mpesaReceiptNumber: t.mpesaReceiptNumber,
            transactionSource: "MPESA_STATEMENT",
            status: "COMPLETED",
            isRecurring: t.isRecurring || false,
            // Set recurring interval if subscription detected
            ...(t.possibleSubscription && {
              isRecurring: true,
              recurringInterval: "MONTHLY"
            })
          }
        });
        
        importedCount++;
      }

      // 5. Update Status
      await db.statement.update({
        where: { id: statementRecord.id },
        data: { status: "COMPLETED" }
      });

      revalidatePath(`/account/${accountId}`);

      return { 
        success: true, 
        importedCount,
        skippedCount,
        message: `Imported ${importedCount} transactions. Skipped ${skippedCount} duplicates.`
      };

    } catch (parseError) {
      await db.statement.update({
        where: { id: statementRecord.id },
        data: { status: "FAILED", parsedData: parseError.message }
      });
      throw parseError;
    }

  } catch (error) {
    console.error("M-Pesa Action Error:", error);
    return { success: false, error: error.message };
  }
}