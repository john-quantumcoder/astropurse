import Header from "@/components/header";
import "./globals.css";
import { Inter } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { Toaster } from "sonner";
import { AskAstro } from "@/components/ask-astro";

const inter = Inter({ 
  subsets: ["latin"],
  display: 'swap', // Optimization for faster font rendering
});

export const metadata = {
  title: "AstroPurse | Modern Financial Intelligence",
  description: "Your all-in-one command center for personal wealth management, automated budgeting, and AI-driven financial insights.",
  keywords: ["Finance", "Budgeting", "Wealth Management", "AstroPurse", "Kenyan Fintech"],
};

// Check if Clerk is properly configured
const isClerkConfigured = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY;

export default function RootLayout({ children }) {
  const content = (
    <html lang="en" className="scroll-smooth">
      <body
        className={`${inter.className} antialiased selection:bg-indigo-100 selection:text-indigo-900`}
      >
        {/* Header Navigation */}
        <Header />

        {/* Main Application Shell */}
        <main className="min-h-screen relative">
          {/* Subtle global background glow */}
          <div className="fixed inset-0 -z-10 h-full w-full bg-white bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:16px_16px] opacity-[0.4]" />
          
          {children}
        </main>

        {/* Floating AI Financial Assistant */}
        <AskAstro />

        <Toaster richColors closeButton position="top-right" />
        
        {/* Footer: Professional Tier */}
        <footer className="border-t border-slate-100 bg-slate-50/50 py-12 mt-auto">
          <div className="container mx-auto px-6">
            <div className="flex flex-col md:flex-row justify-between items-center gap-6">
              <div className="flex flex-col items-center md:items-start gap-2">
                <span className="text-xl font-black tracking-tighter text-slate-900">
                  Astro<span className="text-indigo-600">Purse</span>.
                </span>
                <p className="text-xs font-medium text-slate-500">
                  Precision wealth management for the modern era.
                </p>
              </div>

              <div className="flex flex-col items-center md:items-end gap-2">
                <p className="text-sm font-bold text-slate-700">
                  Designed & Engineered by <span className="text-indigo-600">John Mungai</span>
                </p>
                <div className="flex gap-4 text-[10px] font-black uppercase tracking-widest text-slate-400">
                  <span>© {new Date().getFullYear()} AstroPurse</span>
                  <span className="hover:text-indigo-600 cursor-pointer transition-colors">Privacy</span>
                  <span className="hover:text-indigo-600 cursor-pointer transition-colors">Terms</span>
                </div>
              </div>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );

  // Only wrap with ClerkProvider if keys are configured
  if (isClerkConfigured) {
    return <ClerkProvider>{content}</ClerkProvider>;
  }

  // Return content without ClerkProvider in development/demo mode
  return content;
}