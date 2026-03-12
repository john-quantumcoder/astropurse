import { serve } from "inngest/next";
import { inngest } from "@/lib/inngest/client";
import { 
  checkBudgetAlerts, 
  triggerRecurringTransactions, 
  processRecurringTransaction, 
  generateMonthlyReports 
} from "@/lib/inngest/functions";

/**
 * INNGEST SERVICE ROUTE
 */
export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    checkBudgetAlerts,
    triggerRecurringTransactions,
    processRecurringTransaction,
    generateMonthlyReports,
  ],
  // Streaming is great for long-running Next.js functions to avoid timeouts
  streaming: "allow", 
});