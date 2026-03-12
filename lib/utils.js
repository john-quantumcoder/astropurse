import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Utility to merge Tailwind CSS classes efficiently.
 * - clsx: Handles conditional classes (e.g., { 'bg-red-500': isOverBudget })
 * - twMerge: Resolves Tailwind conflicts (e.g., 'px-2 px-4' becomes 'px-4')
 */
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/**
 * Formats a number to Kenyan Shillings (Kshs) with proper comma separators.
 */
export function formatKshs(amount) {
  return new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    minimumFractionDigits: 2,
  }).format(amount || 0);
}