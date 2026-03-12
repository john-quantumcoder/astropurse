import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { formatKshs } from "@/lib/utils";
import { NextResponse } from "next/server";

// Using the older stable package to fix the textStream bug
import { streamText, tool } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';

export async function POST(req) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return new Response("Unauthorized", { status: 401 });
    }

    const { messages } = await req.json();

    // 1. Fetch User Data
    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
      include: {
        accounts: true,
      },
    });

    if (!user) {
      return new Response("User not found", { status: 404 });
    }

    // 2. Fetch trailing 30 days of transactions for context
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentTransactions = await db.transaction.findMany({
      where: {
        userId: user.id,
        date: { gte: thirtyDaysAgo },
      },
      orderBy: { date: "desc" },
    });

    // 3. Prepare Context String
    let totalBalance = user.accounts.reduce((sum, acc) => sum + parseFloat(acc.balance), 0);
    
    // Calculate category breakdown
    const categoryBreakdown = recentTransactions.reduce((acc, t) => {
      if (t.type === 'EXPENSE') {
        acc[t.category] = (acc[t.category] || 0) + parseFloat(t.amount);
      }
      return acc;
    }, {});
    
    const financialContext = `
      User Name: ${user.firstName || "User"}
      Total Combined Balance: ${formatKshs(totalBalance)}
      Number of Accounts: ${user.accounts.length}
      
      Monthly Spending by Category (Last 30 Days):
      ${Object.entries(categoryBreakdown)
        .sort(([,a], [,b]) => b - a)
        .map(([category, amount]) => `- ${category}: ${formatKshs(amount)}`)
        .join('\n')}
      
      Recent Transactions (Last 30 Days):
      ${recentTransactions.slice(0, 10).map(t => 
        `- ${t.date.toISOString().split('T')[0]}: ${t.type === 'INCOME' ? '+' : '-'}${formatKshs(t.amount)} (${t.category}) | ${t.description}`
      ).join('\n')}
    `;

    // 4. Initialize AI SDK with Google Provider
    const google = createGoogleGenerativeAI({
      apiKey: process.env.GEMINI_API_KEY,
    });

    // 5. Build System Prompt
    const systemPrompt = `
      You are Astro, an expert financial advisor for a Kenyan user.
      Their currency is Kenyan Shillings (KES/Kshs).
      
      Base your advice PURELY on the following real-time financial data:
      ${financialContext}
      
      Rules for your responses:
      1. Be concise, friendly, and direct.
      2. If they ask "can I afford X?" or about investments, analyze:
         - Their Total Balance (${formatKshs(totalBalance)})
         - Their monthly spending patterns by category
         - Whether they have sufficient emergency funds
         - Give clear "Yes/No/Maybe" with specific reasoning
      3. For investment questions (like Soko Scout), consider:
         - Available balance after monthly expenses
         - Risk tolerance based on spending habits
         - Recommend starting small if they're new to investing
      4. Format your responses with markdown (bolding numbers or key advice).
      5. DO NOT offer generic financial advice unless it specifically references their actual data.
      6. If they ask about something not in the context, politely inform them you only have access to the last 30 days of AstroPurse data.
    `;

    // 6. Stream the response back to the client using older API format
    const result = await streamText({
      model: google('gemini-1.5-flash'),
      system: systemPrompt,
      messages,
      maxTokens: 500,
      temperature: 0.7,
    });

    return result.toDataStreamResponse();

  } catch (error) {
    console.error("Chat API Error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
