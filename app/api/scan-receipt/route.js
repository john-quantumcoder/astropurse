import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return new Response("Unauthorized", { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file");

    if (!file) {
      return NextResponse.json(
        { error: "No file provided" },
        { status: 400 }
      );
    }

    // Simulate 2-second "Analyzing..." state
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Convert file to base64 for Gemini
    const arrayBuffer = await file.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');
    const mimeType = file.type;

    // Initialize Gemini
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("Gemini API key not configured");
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    // Create the image part
    const imagePart = {
      inlineData: {
        data: base64,
        mimeType: mimeType,
      },
    };

    // Prompt for receipt analysis
    const prompt = `
      You are a receipt analyzer for a Kenyan financial app. Extract the following information from this receipt:
      
      1. Merchant/Store name
      2. Total amount (in KES/Kshs)
      3. Date of purchase
      4. Items purchased (if readable)
      5. Category (groceries, restaurant, shopping, fuel, etc.)
      
      Respond ONLY with a JSON object in this exact format:
      {
        "merchant": "Store name",
        "amount": 1234.56,
        "date": "YYYY-MM-DD",
        "items": ["item1", "item2"],
        "category": "groceries",
        "description": "Brief description of the purchase"
      }
      
      If you cannot read the receipt clearly, respond with:
      {"error": "Could not read receipt clearly"}
    `;

    const result = await model.generateContent([prompt, imagePart]);
    const response = await result.response;
    const text = response.text();

    // Extract JSON from response
    let parsedData;
    try {
      const jsonStart = text.indexOf('{');
      const jsonEnd = text.lastIndexOf('}') + 1;
      const jsonString = text.slice(jsonStart, jsonEnd);
      parsedData = JSON.parse(jsonString);
    } catch (error) {
      return NextResponse.json(
        { error: "Failed to parse receipt data" },
        { status: 500 }
      );
    }

    if (parsedData.error) {
      return NextResponse.json(
        { error: parsedData.error },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      data: parsedData
    });

  } catch (error) {
    console.error("Receipt Scanner Error:", error);
    return NextResponse.json(
      { error: "Failed to scan receipt" },
      { status: 500 }
    );
  }
}
