"use server";

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { randomUUID } from "crypto";

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export async function initiateChat() {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
      include: {
        accounts: true,
        transactions: {
          orderBy: { date: "desc" },
          take: 50,
        },
        budgets: true,
        goals: true,
      },
    });
    if (!user) throw new Error("User not found");

    // Create new chat session
    const sessionId = randomUUID();
    
    const chatSession = await db.chatSession.create({
      data: {
        userId: user.id,
        sessionId,
      },
    });

    // Generate personalized welcome message
    const welcomeMessage = await generatePersonalizedWelcome(user);

    // Save welcome message
    await db.chatMessage.create({
      data: {
        sessionId: chatSession.id,
        role: "assistant",
        content: welcomeMessage.content,
        context: welcomeMessage.context,
      },
    });

    return {
      success: true,
      sessionId,
      welcomeMessage,
    };

  } catch (error) {
    console.error("Initiate Chat Error:", error);
    return { success: false, error: error.message };
  }
}

export async function sendMessage(sessionId, message) {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
      include: {
        accounts: true,
        transactions: {
          orderBy: { date: "desc" },
          take: 100,
        },
        budgets: true,
        goals: true,
        debts: true,
        subscriptions: true,
      },
    });
    if (!user) throw new Error("User not found");

    // Verify session ownership
    const session = await db.chatSession.findUnique({
      where: { 
        id: sessionId,
        userId: user.id,
      },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
          take: 20, // Last 20 messages for context
        },
      },
    });

    if (!session) {
      throw new Error("Chat session not found");
    }

    // Save user message
    await db.chatMessage.create({
      data: {
        sessionId: session.id,
        role: "user",
        content: message,
      },
    });

    // Generate AI response with financial context
    const aiResponse = await generateAIResponse(message, user, session.messages);

    // Save AI response
    await db.chatMessage.create({
      data: {
        sessionId: session.id,
        role: "assistant",
        content: aiResponse.content,
        context: aiResponse.context,
      },
    });

    // Update session timestamp
    await db.chatSession.update({
      where: { id: sessionId },
      data: { updatedAt: new Date() },
    });

    return {
      success: true,
      response: aiResponse,
    };

  } catch (error) {
    console.error("Send Message Error:", error);
    return { success: false, error: error.message };
  }
}

export async function getChatHistory(sessionId) {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });
    if (!user) throw new Error("User not found");

    const session = await db.chatSession.findUnique({
      where: { 
        id: sessionId,
        userId: user.id,
      },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!session) {
      throw new Error("Chat session not found");
    }

    return {
      success: true,
      messages: session.messages,
    };

  } catch (error) {
    console.error("Get Chat History Error:", error);
    return { success: false, error: error.message };
  }
}

export async function getChatSessions() {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });
    if (!user) throw new Error("User not found");

    const sessions = await db.chatSession.findMany({
      where: { userId: user.id },
      include: {
        _count: {
          select: {
            messages: true,
          },
        },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1, // Get last message for preview
        },
      },
      orderBy: { updatedAt: "desc" },
      take: 10, // Last 10 sessions
    });

    return {
      success: true,
      sessions: sessions.map(session => ({
        id: session.id,
        sessionId: session.sessionId,
        messageCount: session._count.messages,
        lastMessage: session.messages[0]?.content || null,
        lastMessageTime: session.messages[0]?.createdAt || session.createdAt,
        createdAt: session.createdAt,
        updatedAt: session.updatedAt,
      })),
    };

  } catch (error) {
    console.error("Get Chat Sessions Error:", error);
    return { success: false, error: error.message };
  }
}

async function generatePersonalizedWelcome(user) {
  const totalBalance = user.accounts.reduce((sum, acc) => sum + parseFloat(acc.balance), 0);
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  
  // Calculate monthly spending
  const monthlyTransactions = user.transactions.filter(t => {
    const date = new Date(t.date);
    return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
  });

  const monthlyExpenses = monthlyTransactions
    .filter(t => t.type === "EXPENSE")
    .reduce((sum, t) => sum + parseFloat(t.amount), 0);

  const monthlyIncome = monthlyTransactions
    .filter(t => t.type === "INCOME")
    .reduce((sum, t) => sum + parseFloat(t.amount), 0);

  const netSavings = monthlyIncome - monthlyExpenses;

  const context = {
    totalBalance,
    monthlyIncome,
    monthlyExpenses,
    netSavings,
    accountCount: user.accounts.length,
    activeGoals: user.goals.filter(g => !g.isCompleted).length,
    currency: user.currency || "KES",
  };

  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
  
  const prompt = `
    You are Astro, a friendly and intelligent Kenyan financial assistant. 
    Generate a warm, personalized welcome message for a user with the following financial context:
    
    - Total Balance: KES ${totalBalance.toLocaleString()}
    - Monthly Income: KES ${monthlyIncome.toLocaleString()}
    - Monthly Expenses: KES ${monthlyExpenses.toLocaleString()}
    - Net Monthly Savings: KES ${netSavings.toLocaleString()}
    - Number of Accounts: ${user.accounts.length}
    - Active Financial Goals: ${user.goals.filter(g => !g.isCompleted).length}
    
    Guidelines:
    - Be encouraging and supportive
    - Speak in a friendly, professional tone
    - Reference their current financial situation
    - Offer 1-2 specific, actionable insights
    - Keep it concise (under 150 words)
    - Use Kenyan context where appropriate
    - End with an open question about their financial goals
    
    Example: "Habari! I can see you've built a solid foundation with KES X across your accounts. 
    Your monthly savings of KES Y shows great discipline. Have you considered..."
  `;

  const result = await model.generateContent(prompt);
  const content = result.response.text().trim();

  return { content, context: JSON.stringify(context) };
}

async function generateAIResponse(message, user, chatHistory) {
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  // Build comprehensive financial context
  const totalBalance = user.accounts.reduce((sum, acc) => sum + parseFloat(acc.balance), 0);
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  
  const monthlyTransactions = user.transactions.filter(t => {
    const date = new Date(t.date);
    return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
  });

  const monthlyExpenses = monthlyTransactions
    .filter(t => t.type === "EXPENSE")
    .reduce((sum, t) => sum + parseFloat(t.amount), 0);

  const monthlyIncome = monthlyTransactions
    .filter(t => t.type === "INCOME")
    .reduce((sum, t) => sum + parseFloat(t.amount), 0);

  // Recent transaction patterns
  const recentTransactions = user.transactions.slice(0, 10);
  const topSpendingCategories = monthlyTransactions
    .filter(t => t.type === "EXPENSE")
    .reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + parseFloat(t.amount);
      return acc;
    }, {});

  const sortedCategories = Object.entries(topSpendingCategories)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 3);

  const context = {
    userProfile: {
      totalBalance,
      monthlyIncome,
      monthlyExpenses,
      netSavings: monthlyIncome - monthlyExpenses,
      accountCount: user.accounts.length,
      activeGoals: user.goals.filter(g => !g.isCompleted).length,
      activeDebts: user.debts.filter(d => !d.isPaidOff).length,
      subscriptions: user.subscriptions.filter(s => s.isActive).length,
      currency: user.currency || "KES",
    },
    spendingPatterns: {
      topCategories: sortedCategories,
      recentTransactions: recentTransactions.slice(0, 5).map(t => ({
        description: t.description,
        amount: parseFloat(t.amount),
        category: t.category,
        date: t.date,
      })),
    },
    goals: user.goals.filter(g => !g.isCompleted).map(g => ({
      name: g.name,
      targetAmount: parseFloat(g.targetAmount),
      currentAmount: parseFloat(g.currentAmount),
      progress: Math.round((parseFloat(g.currentAmount) / parseFloat(g.targetAmount)) * 100),
    })),
  };

  // Build chat history context
  const chatHistoryText = chatHistory
    .slice(-10) // Last 10 messages
    .map(msg => `${msg.role}: ${msg.content}`)
    .join('\n');

  const prompt = `
    You are Astro, a knowledgeable Kenyan financial assistant powered by AI. 
    You have access to the user's complete financial data and conversation history.
    
    USER'S FINANCIAL CONTEXT:
    ${JSON.stringify(context, null, 2)}
    
    RECENT CONVERSATION HISTORY:
    ${chatHistoryText}
    
    USER'S CURRENT MESSAGE:
    ${message}
    
    GUIDELINES:
    1. Provide specific, actionable advice based on their actual financial data
    2. Reference their spending patterns, goals, and account balances
    3. Use Kenyan financial context (M-Pesa, KES, local banking, KRA taxes, etc.)
    4. Be encouraging but realistic about financial decisions
    5. If they ask about specific transactions, reference their actual data
    6. For investment questions, focus on Kenyan market options (Saccos, Treasury bills, etc.)
    7. Keep responses concise but comprehensive (2-4 paragraphs max)
    8. Always maintain privacy and never share sensitive account details
    9. If you don't have enough information, ask clarifying questions
    
    EXAMPLE TOPICS TO HANDLE:
    - Budget optimization based on their spending categories
    - Savings strategies for their specific goals
    - Debt reduction using their actual debt information
    - Investment advice suitable for Kenyan market
    - Tax planning for their income level
    - Subscription management based on their active subscriptions
    
    Respond naturally and conversationally while being financially intelligent.
  `;

  const result = await model.generateContent(prompt);
  const content = result.response.text().trim();

  return { 
    content, 
    context: JSON.stringify({
      userMessage: message,
      financialSnapshot: context.userProfile,
      timestamp: new Date().toISOString(),
    }),
  };
}
