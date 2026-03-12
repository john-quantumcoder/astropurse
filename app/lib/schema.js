import { z } from "zod";

// --- ACCOUNT SCHEMA ---
export const accountSchema = z.object({
  name: z
    .string()
    .min(1, "Account name is required")
    .max(50, "Name must be under 50 characters"),

  type: z.enum(["CURRENT", "SAVINGS"], {
    errorMap: () => ({ message: "Please select a valid account type" }),
  }),

  balance: z
    .string()
    .min(1, "Initial balance is required")
    .regex(/^-?\d*\.?\d{0,2}$/, "Invalid format (max 2 decimal places)")
    .refine((val) => !isNaN(parseFloat(val)), "Balance must be a valid number"),

  isDefault: z.boolean().default(false),
});

// --- TRANSACTION SCHEMA ---
export const transactionSchema = z
  .object({
    type: z.enum(["INCOME", "EXPENSE"]),
    
    amount: z
      .string()
      .min(1, "Amount is required")
      .refine((val) => parseFloat(val) > 0, "Amount must be greater than 0"),
      
    description: z.string().max(100, "Description too long").optional(),
    
    date: z.date({ 
      required_error: "Please select a date",
      invalid_type_error: "That's not a valid date",
    }),
    
    accountId: z.string().min(1, "Please select an account"),
    
    category: z.string().min(1, "Please select a category"),
    
    isRecurring: z.boolean().default(false),
    
    // Allow null, undefined, or empty string for the initial/off state
    recurringInterval: z
      .enum(["DAILY", "WEEKLY", "MONTHLY", "YEARLY"])
      .nullish() 
      .or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    // Improved check: only error if recurring is true AND interval is missing/empty
    if (data.isRecurring && (data.recurringInterval === null || data.recurringInterval === "")) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Please specify how often this repeats",
        path: ["recurringInterval"],
      });
    }
  });