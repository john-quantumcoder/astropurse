"use server";

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { revalidatePath } from "next/cache";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Common Kenyan Saccos with their typical dividend ranges
const KENYAN_SACCOS = {
  "STAWI": { averageDividend: 0.12, risk: "low", description: "Digital credit Sacco" },
  "M-CREDIT": { averageDividend: 0.10, risk: "low", description: "Mobile-based Sacco" },
  "KENYA WOMEN": { averageDividend: 0.11, risk: "low", description: "Women-focused Sacco" },
  "HARAMBEE": { averageDividend: 0.09, risk: "medium", description: "General purpose Sacco" },
  "TRANSNATIONAL": { averageDividend: 0.13, risk: "medium", description: "Large Sacco with diverse portfolio" },
  "IMMIGRATION": { averageDividend: 0.10, risk: "low", description: "Civil servants Sacco" },
  "TEACHERS": { averageDividend: 0.11, risk: "low", description: "Teachers Sacco" },
  "POLICE": { averageDividend: 0.10, risk: "low", description: "Police officers Sacco" },
  "KENYA POWER": { averageDividend: 0.12, risk: "low", description: "Kenya Power employees Sacco" },
  "MASS MEDIA": { averageDividend: 0.09, risk: "medium", description: "Media professionals Sacco" },
};

export async function addSaccoInvestment(formData) {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });
    if (!user) throw new Error("User not found");

    const { saccoName, shareCount, purchasePrice, purchaseDate } = Object.fromEntries(formData);

    // Get AI-powered dividend prediction
    const prediction = await predictDividendReturns(saccoName, parseFloat(shareCount), parseFloat(purchasePrice));

    const investment = await db.saccoInvestment.create({
      data: {
        userId: user.id,
        saccoName: saccoName.toUpperCase(),
        shareCount: parseFloat(shareCount),
        purchasePrice: parseFloat(purchasePrice),
        purchaseDate: new Date(purchaseDate),
        currentPrice: parseFloat(purchasePrice), // Initially same as purchase price
        lastDividend: prediction.lastDividend,
        dividendYield: prediction.dividendYield,
        projectedReturn: prediction.projectedAnnualReturn,
      },
    });

    revalidatePath("/saccos");
    return { 
      success: true, 
      investment,
      prediction,
    };

  } catch (error) {
    console.error("Add Sacco Investment Error:", error);
    return { success: false, error: error.message };
  }
}

export async function getSaccoInvestments() {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });
    if (!user) throw new Error("User not found");

    const investments = await db.saccoInvestment.findMany({
      where: { userId: user.id },
      orderBy: { purchaseDate: "desc" },
    });

    // Calculate portfolio metrics
    const totalInvestment = investments.reduce((sum, inv) => 
      sum + (parseFloat(inv.shareCount) * parseFloat(inv.purchasePrice)), 0
    );

    const currentValue = investments.reduce((sum, inv) => 
      sum + (parseFloat(inv.shareCount) * (parseFloat(inv.currentPrice) || parseFloat(inv.purchasePrice))), 0
    );

    const totalDividends = investments.reduce((sum, inv) => 
      sum + (parseFloat(inv.lastDividend) || 0), 0
    );

    const portfolioReturn = totalInvestment > 0 ? ((currentValue - totalInvestment) / totalInvestment) * 100 : 0;

    // Update current prices with AI predictions
    const investmentsWithUpdates = await Promise.all(
      investments.map(async (investment) => {
        const priceUpdate = await updateSaccoPrice(investment);
        return {
          ...investment,
          ...priceUpdate,
          totalInvested: parseFloat(investment.shareCount) * parseFloat(investment.purchasePrice),
          currentValue: parseFloat(investment.shareCount) * (parseFloat(priceUpdate.currentPrice) || parseFloat(investment.purchasePrice)),
          annualDividendEstimate: parseFloat(investment.shareCount) * (parseFloat(priceUpdate.currentPrice) || parseFloat(investment.purchasePrice)) * (parseFloat(priceUpdate.dividendYield) || 0),
        };
      })
    );

    return {
      success: true,
      investments: investmentsWithUpdates,
      portfolioSummary: {
        totalInvestment,
        currentValue,
        totalDividends,
        portfolioReturn: Math.round(portfolioReturn * 100) / 100,
        totalSaccos: investments.length,
        averageYield: investments.length > 0 
          ? investments.reduce((sum, inv) => sum + (parseFloat(inv.dividendYield) || 0), 0) / investments.length 
          : 0,
      },
    };

  } catch (error) {
    console.error("Get Sacco Investments Error:", error);
    return { success: false, error: error.message };
  }
}

async function predictDividendReturns(saccoName, shareCount, purchasePrice) {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    
    // Get known Sacco data or use defaults
    const saccoInfo = KENYAN_SACCOS[saccoName.toUpperCase()] || {
      averageDividend: 0.10, // 10% default
      risk: "medium",
      description: "General Sacco"
    };

    const prompt = `
      You are a Kenyan financial analyst specializing in Sacco investments.
      Analyze and predict dividend returns for this Sacco investment:
      
      Sacco Name: ${saccoName}
      Share Count: ${shareCount}
      Purchase Price per Share: KES ${purchasePrice}
      Total Investment: KES ${(shareCount * purchasePrice).toLocaleString()}
      
      Known Sacco Data:
      - Average Historical Dividend: ${(saccoInfo.averageDividend * 100).toFixed(1)}%
      - Risk Level: ${saccoInfo.risk}
      - Description: ${saccoInfo.description}
      
      Current Kenyan Economic Context (2024):
      - Inflation rate: ~5-6%
      - Central Bank Rate: ~13%
      - Sacco sector growth: ~8-12% annually
      - Average Sacco dividend yields: 8-15%
      
      Analysis Requirements:
      1. Predict next 12-month dividend yield based on:
         - Historical performance of similar Saccos
         - Current economic conditions
         - Sacco size and stability
         - Market trends in Kenyan financial sector
      
      2. Estimate last dividend payment amount
      
      3. Project annual return including both dividend yield and capital appreciation
      
      4. Consider risk factors:
         - Regulatory changes
         - Economic conditions
         - Sacco-specific factors
      
      Respond with ONLY a JSON object:
      {
        "lastDividend": 0.00,
        "dividendYield": 0.0000,
        "projectedAnnualReturn": 0.0000,
        "confidence": 0.00,
        "riskFactors": ["factor1", "factor2"],
        "recommendation": "BUY/HOLD/SELL"
      }
      
      Guidelines:
      - Be realistic but slightly optimistic (Kenyan Saccos generally perform well)
      - Consider current economic conditions
      - Account for Sacco-specific factors
      - Provide conservative estimates for newer/smaller Saccos
    `;

    const result = await model.generateContent(prompt);
    const textResponse = result.response.text().trim();
    
    // Extract JSON from response
    const jsonStart = textResponse.indexOf('{');
    const jsonEnd = textResponse.lastIndexOf('}') + 1;
    const jsonString = textResponse.slice(jsonStart, jsonEnd);
    
    const prediction = JSON.parse(jsonString);
    
    return {
      lastDividend: prediction.lastDividend || (shareCount * purchasePrice * saccoInfo.averageDividend / 12),
      dividendYield: prediction.dividendYield || saccoInfo.averageDividend,
      projectedAnnualReturn: prediction.projectedAnnualReturn || (saccoInfo.averageDividend + 0.02), // Add 2% capital appreciation
      confidence: prediction.confidence || 0.75,
      riskFactors: prediction.riskFactors || ["Market volatility", "Regulatory changes"],
      recommendation: prediction.recommendation || "HOLD",
    };

  } catch (error) {
    console.error("Dividend Prediction Error:", error);
    
    // Fallback to basic calculation
    const saccoInfo = KENYAN_SACCOS[saccoName.toUpperCase()] || {
      averageDividend: 0.10,
    };

    return {
      lastDividend: (shareCount * purchasePrice * saccoInfo.averageDividend / 12),
      dividendYield: saccoInfo.averageDividend,
      projectedAnnualReturn: saccoInfo.averageDividend + 0.02,
      confidence: 0.5,
      riskFactors: ["Limited data"],
      recommendation: "HOLD",
    };
  }
}

async function updateSaccoPrice(investment) {
  try {
    // For demo purposes, we'll simulate price updates
    // In production, this would integrate with real Sacco data APIs
    const daysSincePurchase = Math.floor((new Date() - new Date(investment.purchaseDate)) / (1000 * 60 * 60 * 24));
    const priceChangeRate = 0.0001; // 0.01% daily growth rate
    const volatility = 0.02; // 2% volatility
    
    const baseGrowth = 1 + (priceChangeRate * daysSincePurchase);
    const randomFactor = 1 + (Math.random() - 0.5) * volatility;
    const currentPrice = parseFloat(investment.purchasePrice) * baseGrowth * randomFactor;
    
    // Update AI prediction periodically
    let newPrediction = null;
    if (daysSincePurchase % 30 === 0) { // Update monthly
      newPrediction = await predictDividendReturns(
        investment.saccoName, 
        parseFloat(investment.shareCount), 
        parseFloat(investment.purchasePrice)
      );
    }

    // Update database with new price and prediction
    const updateData = {
      currentPrice,
    };

    if (newPrediction) {
      updateData.lastDividend = newPrediction.lastDividend;
      updateData.dividendYield = newPrediction.dividendYield;
      updateData.projectedReturn = newPrediction.projectedAnnualReturn;
    }

    await db.saccoInvestment.update({
      where: { id: investment.id },
      data: updateData,
    });

    return {
      currentPrice,
      lastDividend: newPrediction?.lastDividend || investment.lastDividend,
      dividendYield: newPrediction?.dividendYield || investment.dividendYield,
      projectedReturn: newPrediction?.projectedAnnualReturn || investment.projectedReturn,
    };

  } catch (error) {
    console.error("Update Sacco Price Error:", error);
    return {
      currentPrice: investment.currentPrice || investment.purchasePrice,
      lastDividend: investment.lastDividend,
      dividendYield: investment.dividendYield,
      projectedReturn: investment.projectedReturn,
    };
  }
}

export async function getSaccoMarketData() {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    
    const prompt = `
      Provide current market analysis for Kenyan Saccos as of ${new Date().toLocaleDateString()}.
      
      Include:
      1. Top 10 performing Saccos by dividend yield
      2. Market trends and outlook
      3. Regulatory updates affecting Saccos
      4. Economic factors impacting returns
      5. Investment recommendations
      
      Focus on real, verifiable information about the Kenyan Sacco sector.
      
      Respond with JSON format:
      {
        "topPerformers": [
          {
            "name": "SACCO_NAME",
            "dividendYield": 0.0000,
            "sharePrice": 0.00,
            "marketCap": "large/medium/small"
          }
        ],
        "marketTrends": ["trend1", "trend2"],
        "regulatoryUpdates": ["update1", "update2"],
        "economicFactors": ["factor1", "factor2"],
        "outlook": "positive/neutral/cautious"
      }
    `;

    const result = await model.generateContent(prompt);
    const textResponse = result.response.text().trim();
    
    const jsonStart = textResponse.indexOf('{');
    const jsonEnd = textResponse.lastIndexOf('}') + 1;
    const jsonString = textResponse.slice(jsonStart, jsonEnd);
    
    const marketData = JSON.parse(jsonString);
    
    return {
      success: true,
      marketData,
      lastUpdated: new Date().toISOString(),
    };

  } catch (error) {
    console.error("Get Sacco Market Data Error:", error);
    
    // Fallback to static data
    return {
      success: true,
      marketData: {
        topPerformers: [
          { name: "STAWI", dividendYield: 0.12, sharePrice: 100, marketCap: "large" },
          { name: "KENYA WOMEN", dividendYield: 0.11, sharePrice: 95, marketCap: "medium" },
          { name: "TRANSNATIONAL", dividendYield: 0.13, sharePrice: 120, marketCap: "large" },
        ],
        marketTrends: ["Digital transformation", "Increased mobile banking integration"],
        regulatoryUpdates: ["New SASRA guidelines", "Enhanced capital requirements"],
        economicFactors: ["Moderate inflation", "Stable interest rates"],
        outlook: "positive",
      },
      lastUpdated: new Date().toISOString(),
    };
  }
}

export async function deleteSaccoInvestment(investmentId) {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });
    if (!user) throw new Error("User not found");

    // Verify investment ownership
    const investment = await db.saccoInvestment.findUnique({
      where: { id: investmentId },
    });

    if (!investment || investment.userId !== user.id) {
      throw new Error("Investment not found");
    }

    await db.saccoInvestment.delete({
      where: { id: investmentId },
    });

    revalidatePath("/saccos");
    return { success: true };

  } catch (error) {
    console.error("Delete Sacco Investment Error:", error);
    return { success: false, error: error.message };
  }
}

export async function getSaccoRecommendations() {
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
      },
    });
    if (!user) throw new Error("User not found");

    const totalSavings = user.accounts.reduce((sum, acc) => sum + parseFloat(acc.balance), 0);
    const monthlyIncome = user.transactions
      .filter(t => t.type === "INCOME")
      .reduce((sum, t) => sum + parseFloat(t.amount), 0);

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    
    const prompt = `
      Based on this user's financial profile, recommend suitable Sacco investments:
      
      User Profile:
      - Total Savings: KES ${totalSavings.toLocaleString()}
      - Monthly Income: KES ${monthlyIncome.toLocaleString()}
      - Current Investments: ${user.saccoInvestments?.length || 0} Saccos
      
      Available Kenyan Saccos:
      ${Object.entries(KENYAN_SACCOS).map(([name, info]) => 
        `- ${name}: ${(info.averageDividend * 100).toFixed(1)}% yield, ${info.risk} risk, ${info.description}`
      ).join('\n')}
      
      Provide 3-5 personalized recommendations with:
      1. Sacco name and why it fits their profile
      2. Recommended investment amount
      3. Expected returns
      4. Risk assessment
      
      Consider their risk tolerance, income level, and investment goals.
      
      Respond with JSON:
      {
        "recommendations": [
          {
            "saccoName": "NAME",
            "reason": "Why it fits",
            "recommendedAmount": 0.00,
            "expectedReturn": 0.0000,
            "riskLevel": "low/medium/high",
            "investmentHorizon": "short/medium/long term"
          }
        ]
      }
    `;

    const result = await model.generateContent(prompt);
    const textResponse = result.response.text().trim();
    
    const jsonStart = textResponse.indexOf('{');
    const jsonEnd = textResponse.lastIndexOf('}') + 1;
    const jsonString = textResponse.slice(jsonStart, jsonEnd);
    
    const recommendations = JSON.parse(jsonString);
    
    return {
      success: true,
      recommendations: recommendations.recommendations,
      userProfile: {
        totalSavings,
        monthlyIncome,
        riskCapacity: totalSavings > 100000 ? "medium" : "low",
      },
    };

  } catch (error) {
    console.error("Get Sacco Recommendations Error:", error);
    return { success: false, error: error.message };
  }
}
