import arcjet, { tokenBucket, shield, detectBot } from "@arcjet/next";

/**
 * AstroPurse Security Configuration
 * Configures Rate Limiting, Bot Detection, and WAF Shielding
 */
const aj = arcjet({
  key: process.env.ARCJET_KEY,
  // We use Clerk's userId to ensure limits follow the user across devices
  characteristics: ["userId"], 
  rules: [
    // 1. Shield: Protects against common attacks like SQLi, XSS, and CSRF
    shield({ mode: "LIVE" }),

    // 2. Bot Detection: Prevents automated scripts from scraping financial data
    detectBot({
      mode: "LIVE",
      // Allow known search engines but block headless browsers/scripts
      allow: ["CATEGORY:SEARCH_ENGINE"], 
    }),

    // 3. Token Bucket: Rate limiting (Current: 10 requests per hour)
    tokenBucket({
      mode: "LIVE",
      refillRate: 10,
      interval: "1h", // Using string-based interval for better readability
      capacity: 10,
    }),
  ],
});

export default aj;