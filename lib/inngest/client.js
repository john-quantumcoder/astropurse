import { Inngest } from "inngest";

// Create a client to send and receive events
export const inngest = new Inngest({
  id: "astropurse",
  name: "AstroPurse",
  
  // Custom retry strategy
  retryFunction: async (attempt) => ({
    // Exponential backoff: 1s, 2s, 4s...
    delay: Math.pow(2, attempt) * 1000, 
    maxAttempts: 3, // Increased to 3 for better resilience in network-heavy tasks
  }),

  // Advanced Configuration
  schemas: {
    // You can define types for your events here later for better DX
  },
});

/**
 * Common Event Types for AstroPurse:
 * - 'transaction.created': To trigger budget checks
 * - 'report.generate': For monthly PDF/Email generation
 * - 'user.synced': To initialize default categories for new users
 */