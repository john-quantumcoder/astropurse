import { sendEmail } from "@/actions/send-email";
import { db } from "../prisma";
import { inngest } from "./client";
import EmailTemplate from "@/emails/template";
import FinancialPulseEmail from "@/emails/financial-pulse";
import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } from "@google/generative-ai";
import { formatKshs } from "../utils";

/* -------------------------------------------------------------------------- */
/* BUDGET ALERTS FUNCTION                                                     */
/* -------------------------------------------------------------------------- */

/**
 * Runs every 6 hours to check if users have exceeded their budget thresholds.
 * Updated with testing logic (1% threshold) and development email overrides.
 */
export const checkBudgetAlerts = inngest.createFunction(
  { name: "Check Budget Alerts", id: "check-budget-alerts" },
  { cron: "0 */6 * * *" }, // Runs every 6 hours
  async ({ step }) => {
    // 1. Fetch all budgets with their user and default account details
    const budgets = await step.run("fetch-budget", async () => {
      return await db.budget.findMany({
        include: {
          user: {
            include: {
              accounts: {
                where: { isDefault: true },
              },
            },
          },
        },
      });
    });

    // 2. Iterate through each budget to calculate current month's spending
    for (const budget of budgets) {
      const defaultAccount = budget.user.accounts[0];
      if (!defaultAccount) continue;

      await step.run(`check-budget-${budget.id}`, async () => {
        const startDate = new Date();
        startDate.setDate(1);
        startDate.setHours(0, 0, 0, 0);

        // Aggregate all expenses for the current month
        const expenses = await db.transaction.aggregate({
          where: {
            userId: budget.userId,
            accountId: defaultAccount.id,
            type: "EXPENSE",
            date: { gte: startDate },
          },
          _sum: { amount: true },
        });

        const totalExpenses = Number(expenses._sum.amount || 0);
        const budgetAmount = Number(budget.amount || 0); 
        
        if (budgetAmount === 0) return { skipped: "Budget is zero" }; 

        const percentageUsed = (totalExpenses / budgetAmount) * 100;

        // UPDATED: Temporary Testing Logic
        // Threshold set to 1% for verification; monthly check commented out for force-testing
        if (percentageUsed >= 1) {
          try {
            // Using triple-x email for development testing consistency
            const recipientEmail = process.env.NODE_ENV === "development" 
              ? "johnmungaixxxl@gmail.com" 
              : budget.user.email;

            const emailResponse = await sendEmail({
              to: recipientEmail,
              subject: `⚠️ Budget Alert for ${defaultAccount.name}`,
              react: EmailTemplate({
                userName: budget.user.name || "User",
                type: "budget-alert",
                data: {
                  percentageUsed,
                  budgetAmount: budgetAmount.toFixed(1),
                  totalExpenses: totalExpenses.toFixed(1),
                  accountName: defaultAccount.name,
                },
              }),
            });

            // Update record to track alert timing
            await db.budget.update({
              where: { id: budget.id },
              data: { lastAlertSent: new Date() },
            });

            return { 
              status: "success", 
              recipient: recipientEmail, 
              response: emailResponse 
            };
          } catch (error) {
            console.error("Budget Email Error:", error);
            return { error: error.message, status: "failed" };
          }
        }
        return { status: "under_threshold", usage: percentageUsed.toFixed(2) + "%" };
      });
    }

    return { processed: budgets.length };
  }
);

/* -------------------------------------------------------------------------- */
/* MONTHLY REPORTS FUNCTION                                                   */
/* -------------------------------------------------------------------------- */

/**
 * Generates AI-powered financial reports on the 1st of every month.
 */
export const generateMonthlyReports = inngest.createFunction(
  {
    id: "generate-monthly-reports",
    name: "Generate Monthly Reports",
  },
  { cron: "0 0 1 * *" }, // Runs at midnight on the 1st of every month
  async ({ step }) => {
    const users = await step.run("fetch-users", async () => {
      return await db.user.findMany({
        include: { accounts: true },
      });
    });

    for (const user of users) {
      await step.run(`generate-report-${user.id}`, async () => {
        const lastMonth = new Date();
        lastMonth.setMonth(lastMonth.getMonth() - 1);

        const stats = await getMonthlyStats(user.id, lastMonth);
        const monthName = lastMonth.toLocaleString("default", {
          month: "long",
        });

        // AI insight generation triggered here
        const insights = await generateFinancialInsights(stats, monthName);

        try {
          const recipientEmail = process.env.NODE_ENV === "development" 
            ? "johnmungaixxxl@gmail.com" 
            : user.email;

          const reportResponse = await sendEmail({
            to: recipientEmail,
            subject: `📊 Your AstroPurse Monthly Report - ${monthName}`,
            react: EmailTemplate({
              userName: user.name || "User",
              type: "monthly-report",
              data: {
                stats,
                month: monthName,
                insights,
              },
            }),
          });
          
          return { 
            status: "success", 
            recipient: recipientEmail, 
            response: reportResponse 
          };
        } catch (error) {
          console.error("Monthly Report Email Error:", error);
          return { error: error.message, status: "failed" };
        }
      });
    }

    return { processed: users.length };
  }
);

/* -------------------------------------------------------------------------- */
/* RECURRING TRANSACTIONS FUNCTIONS                                           */
/* -------------------------------------------------------------------------- */

export const triggerRecurringTransactions = inngest.createFunction(
  {
    id: "trigger-recurring-transactions",
    name: "Trigger Recurring Transactions",
  },
  { cron: "0 0 * * *" }, 
  async ({ step }) => {
    const recurringTransactions = await step.run(
      "fetch-recurring-transactions",
      async () => {
        return await db.transaction.findMany({
          where: {
            isRecurring: true,
            status: "COMPLETED",
            OR: [
              { lastProcessed: null },
              { nextRecurringDate: { lte: new Date() } },
            ],
          },
        });
      }
    );

    if (recurringTransactions.length > 0) {
      const events = recurringTransactions.map((transaction) => ({
        name: "transaction.recurring.process",
        data: { transactionId: transaction.id, userId: transaction.userId },
      }));

      await inngest.send(events);
    }

    return { triggered: recurringTransactions.length };
  }
);

export const processRecurringTransaction = inngest.createFunction(
  {
    id: "process-recurring-transaction",
    throttle: {
      limit: 10,
      period: "1m",
      key: "event.data.userId",
    },
  },
  { event: "transaction.recurring.process" },
  async ({ event, step }) => {
    if (!event?.data?.transactionId || !event?.data?.userId) {
      return { error: "Missing required event data" };
    }

    await step.run("process-transaction", async () => {
      const transaction = await db.transaction.findUnique({
        where: {
          id: event.data.transactionId,
          userId: event.data.userId,
        },
        include: { account: true },
      });

      if (!transaction || !isTransactionDue(transaction)) return { skipped: "Not due" };

      return await db.$transaction(async (tx) => {
        await tx.transaction.create({
          data: {
            type: transaction.type,
            amount: transaction.amount,
            description: `${transaction.description} (Recurring)`,
            date: new Date(),
            category: transaction.category,
            userId: transaction.userId,
            accountId: transaction.accountId,
            isRecurring: false,
          },
        });

        const amountAsNumber = Number(transaction.amount);
        const balanceChange =
          transaction.type === "EXPENSE" ? -amountAsNumber : amountAsNumber;

        await tx.account.update({
          where: { id: transaction.accountId },
          data: { balance: { increment: balanceChange } },
        });

        return await tx.transaction.update({
          where: { id: transaction.id },
          data: {
            lastProcessed: new Date(),
            nextRecurringDate: calculateNextRecurringDate(
              new Date(),
              transaction.recurringInterval
            ),
          },
        });
      });
    });
  }
);

/* -------------------------------------------------------------------------- */
/* HELPERS & AI ENGINE                                                        */
/* -------------------------------------------------------------------------- */

async function getMonthlyStats(userId, month) {
  const startDate = new Date(month.getFullYear(), month.getMonth(), 1);
  const endDate = new Date(month.getFullYear(), month.getMonth() + 1, 0);

  const transactions = await db.transaction.findMany({
    where: {
      userId,
      date: { gte: startDate, lte: endDate },
    },
  });

  return transactions.reduce(
    (stats, t) => {
      const amount = Number(t.amount); 
      if (t.type === "EXPENSE") {
        stats.totalExpenses += amount;
        stats.byCategory[t.category] = (stats.byCategory[t.category] || 0) + amount;
      } else {
        stats.totalIncome += amount;
      }
      return stats;
    },
    {
      totalExpenses: 0,
      totalIncome: 0,
      byCategory: {},
      transactionCount: transactions.length,
    }
  );
}

/**
 * HARDENED AI ENGINE: PROMPT PERSONA + JSON SANITIZATION + DYNAMIC FALLBACKS
 */
async function generateFinancialInsights(stats, month) {
  // 1. API Key Validation
  if (!process.env.GEMINI_API_KEY) {
    console.error("AI Insight Error: GEMINI_API_KEY is missing.");
    return getFallbackInsights(stats);
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  
  // 2. Safety Settings: Disable blocks that cause "Empty Content" on financial topics
  const model = genAI.getGenerativeModel({ 
    model: "gemini-1.5-flash",
    safetySettings: [
      { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
      { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
      { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
      { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
    ]
  });

  // 3. Prompt Hardening: Explicit Kenyan Persona and strict formatting
  const prompt = `
    You are an expert Kenyan Data Analyst specializing in personal finance. 
    Analyze this financial data and provide exactly 3 concise, actionable, and unique insights.
    
    Data for ${month}:
    - Income: ${formatKshs(stats.totalIncome)}
    - Expenses: ${formatKshs(stats.totalExpenses)}
    - Net Position: ${formatKshs(stats.totalIncome - stats.totalExpenses)}
    - Top Categories: ${JSON.stringify(stats.byCategory)}

    Rules:
    1. Respond ONLY as a JSON array of strings: ["insight 1", "insight 2", "insight 3"]
    2. Focus on localized spending patterns (e.g., mobile money, utilities, groceries).
    3. Be specific to the numbers provided.
    4. NO markdown, NO code blocks, NO preamble.
  `;

  try {
    const result = await model.generateContent(prompt);
    const response = await result.response;
    let text = response.text().trim();
    
    // 4. JSON Sanitization: Aggressive regex to strip any surrounding text or markdown
    const jsonMatch = text.match(/\[.*\]/s); 
    if (jsonMatch) {
      text = jsonMatch[0];
    } else {
      text = text.replace(/```json|```/g, "").trim();
    }
    
    const parsed = JSON.parse(text);
    return Array.isArray(parsed) ? parsed.slice(0, 3) : [parsed];

  } catch (error) {
    console.error("Gemini AI Engine Failed:", error.message);
    // 5. Dynamic Fallbacks: Uses real stats so the email still looks high-quality
    return getFallbackInsights(stats);
  }
}

/**
 * Reusable dynamic fallbacks to ensure unique-feeling content even if AI is down.
 */
function getFallbackInsights(stats) {
  const topCategory = Object.keys(stats.byCategory).sort((a,b) => stats.byCategory[b] - stats.byCategory[a])[0] || 'your expenses';
  const expenseRatio = stats.totalIncome > 0 ? ((stats.totalExpenses / stats.totalIncome) * 100).toFixed(0) : 0;

  return [
    `Summary: You have spent ${formatKshs(stats.totalExpenses)} this month, which is ${expenseRatio}% of your reported income.`,
    `Pattern: Your highest spending category is "${topCategory}". Consider reviewing these transactions for potential savings.`,
    "Insight: Maintaining your current net income pace is key to reaching your long-term savings goals in Kenya."
  ];
}

function isTransactionDue(transaction) {
  if (!transaction.lastProcessed) return true;
  const today = new Date();
  const nextDue = new Date(transaction.nextRecurringDate);
  return nextDue <= today;
}

function calculateNextRecurringDate(startDate, interval) {
  const date = new Date(startDate);
  switch (interval) {
    case "DAILY": date.setDate(date.getDate() + 1); break;
    case "WEEKLY": date.setDate(date.getDate() + 7); break;
    case "MONTHLY": date.setMonth(date.getMonth() + 1); break;
    case "YEARLY": date.setFullYear(date.getFullYear() + 1); break;
  }
  return date;
}

/* -------------------------------------------------------------------------- */
/* AUTOMATIC INVESTMENT RETURNS FUNCTION                                         */
/* -------------------------------------------------------------------------- */

/**
 * Automatically generates investment returns daily at midnight.
 * Calculates 1% daily returns on all active investments and credits to source accounts.
 */
export const generateInvestmentReturns = inngest.createFunction(
  { 
    name: "Generate Investment Returns", 
    id: "generate-investment-returns" 
  },
  { cron: "0 0 * * *" }, // Runs daily at midnight
  async ({ step }) => {
    const users = await step.run("fetch-users-with-investments", async () => {
      return await db.user.findMany({
        where: {
          investments: {
            some: {
              status: "ACTIVE"
            }
          }
        },
        include: {
          investments: {
            where: {
              status: "ACTIVE"
            },
            include: {
              transaction: true
            }
          },
        },
      });
    });

    let totalReturnsGenerated = 0;

    for (const user of users) {
      await step.run(`process-returns-${user.id}`, async () => {
        let userReturns = 0;
        const dailyGrowthRate = 0.01; // 1% daily

        // Process each active investment
        for (const investment of user.investments) {
          const investmentAmount = investment.amount.toNumber();
          const dailyReturn = investmentAmount * dailyGrowthRate;
          
          // Create an INCOME transaction for the return
          await db.transaction.create({
            data: {
              userId: user.id,
              accountId: investment.transaction.accountId, // Credit the same account used for investment
              type: "INCOME",
              amount: dailyReturn,
              description: `Daily Investment Return - Opportunity ${investment.opportunityId}`,
              category: "INVESTMENT_RETURN",
              date: new Date(),
              status: "COMPLETED",
            },
          });

          // Update account balance
          await db.account.update({
            where: { id: investment.transaction.accountId },
            data: {
              balance: {
                increment: dailyReturn,
              },
            },
          });

          userReturns += dailyReturn;
        }

        totalReturnsGenerated += userReturns;

        return { 
          userId: user.id,
          investmentCount: user.investments.length,
          dailyReturns: userReturns,
          returnsGenerated: userReturns > 0
        };
      });
    }

    return { 
      processed: users.length,
      totalReturnsGenerated,
      averageReturnsPerUser: users.length > 0 ? totalReturnsGenerated / users.length : 0
    };
  }
);

/* -------------------------------------------------------------------------- */
/* WEEKLY FINANCIAL PULSE FUNCTION                                              */
/* -------------------------------------------------------------------------- */

/**
 * Sends a beautifully designed weekly financial summary email every Sunday at 8 PM.
 * Provides users with insights, spending highlights, and motivational messages.
 */
export const sendWeeklyFinancialPulse = inngest.createFunction(
  { 
    name: "Send Weekly Financial Pulse", 
    id: "send-weekly-financial-pulse" 
  },
  { cron: "0 20 * * 0" }, // Sundays at 8 PM
  async ({ step }) => {
    const users = await step.run("fetch-active-users", async () => {
      return await db.user.findMany({
        include: {
          accounts: { where: { isDefault: true } },
          budgets: true,
        },
      });
    });

    for (const user of users) {
      await step.run(`generate-pulse-${user.id}`, async () => {
        // Get last 7 days of transactions
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        const weeklyTransactions = await db.transaction.findMany({
          where: {
            userId: user.id,
            date: { gte: sevenDaysAgo },
          },
          orderBy: { date: "desc" },
        });

        if (weeklyTransactions.length === 0) {
          return { skipped: "No transactions in the past week" };
        }

        // Calculate weekly metrics
        const weeklyIncome = weeklyTransactions
          .filter(t => t.type === "INCOME")
          .reduce((sum, t) => sum + Number(t.amount), 0);

        const weeklyExpenses = weeklyTransactions
          .filter(t => t.type === "EXPENSE")
          .reduce((sum, t) => sum + Number(t.amount), 0);

        const netWeekly = weeklyIncome - weeklyExpenses;
        const savingsRate = weeklyIncome > 0 ? (netWeekly / weeklyIncome) * 100 : 0;

        // Get top spending categories
        const expensesByCategory = weeklyTransactions
          .filter(t => t.type === "EXPENSE")
          .reduce((acc, t) => {
            acc[t.category] = (acc[t.category] || 0) + Number(t.amount);
            return acc;
          }, {});

        const topCategories = Object.entries(expensesByCategory)
          .sort(([,a], [,b]) => b - a)
          .slice(0, 3);

        // Get total balance across all accounts
        const totalBalance = user.accounts.reduce((sum, acc) => sum + Number(acc.balance), 0);

        // Generate AI-powered insights
        const insights = await step.run("generate-insights", async () => {
          if (!process.env.GEMINI_API_KEY) return null;

          const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
          const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

          const prompt = `
            You are Astro, a friendly financial advisor for a Kenyan user.
            Based on this user's weekly financial data, provide 2-3 short, actionable insights.
            
            Weekly Data:
            - Income: Kshs ${weeklyIncome.toFixed(2)}
            - Expenses: Kshs ${weeklyExpenses.toFixed(2)}
            - Net: Kshs ${netWeekly.toFixed(2)}
            - Savings Rate: ${savingsRate.toFixed(1)}%
            - Top Spending Categories: ${topCategories.map(([cat, amt]) => `${cat} (Kshs ${amt.toFixed(0)})`).join(', ')}
            
            Rules:
            1. Be encouraging and motivational
            2. Keep insights under 15 words each
            3. Focus on positive financial habits
            4. Use Kenyan context where relevant
            
            Return only a JSON array of strings, like:
            ["Great job keeping dining under Kshs 2,000!", "Consider increasing your savings rate to 20%"]
          `;

          try {
            const result = await model.generateContent(prompt);
            const text = result.response.text().trim();
            const cleaned = text.replace(/^```json\s*/, '').replace(/```$/, '').trim();
            return JSON.parse(cleaned);
          } catch (error) {
            console.error("AI Insights Error:", error);
            return null;
          }
        });

        // Prepare email data
        const pulseData = {
          userName: user.name || "AstroPurse User",
          weekStart: sevenDaysAgo.toLocaleDateString('en-KE', { weekday: 'long', month: 'short', day: 'numeric' }),
          weekEnd: new Date().toLocaleDateString('en-KE', { weekday: 'long', month: 'short', day: 'numeric' }),
          weeklyIncome,
          weeklyExpenses,
          netWeekly,
          savingsRate,
          totalBalance,
          topCategories,
          transactionCount: weeklyTransactions.length,
          insights: insights || ["Keep tracking your expenses for better insights!"],
        };

        try {
          const recipientEmail = process.env.NODE_ENV === "development" 
            ? "johnmungaixxxl@gmail.com" 
            : user.email;

          const emailResponse = await sendEmail({
            to: recipientEmail,
            subject: `🌟 Your Weekly Financial Pulse - AstroPurse`,
            react: FinancialPulseEmail(pulseData),
          });

          return { 
            status: "success", 
            recipient: recipientEmail, 
            weekData: {
              income: weeklyIncome,
              expenses: weeklyExpenses,
              net: netWeekly,
            }
          };
        } catch (error) {
          console.error("Financial Pulse Email Error:", error);
          return { error: error.message, status: "failed" };
        }
      });
    }

    return { processed: users.length };
  }
);