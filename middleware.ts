import arcjet, { detectBot, shield } from "@arcjet/next";
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// 1. Define protected routes
const isProtectedRoute = createRouteMatcher([
  "/dashboard(.*)",
  "/account(.*)",
  "/transaction(.*)",
]);

// 2. Configure Arcjet
const aj = arcjet({
  key: process.env.ARCJET_KEY!, 
  rules: [
    shield({
      mode: "DRY_RUN", 
    }),
    detectBot({
      mode: "DRY_RUN", 
      allow: ["CATEGORY:SEARCH_ENGINE", "GO_HTTP"],
    }),
  ],
});

// 3. Define Combined Middleware
export default clerkMiddleware(async (auth, req) => {
  // Skip middleware if Clerk keys are not properly configured
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || !process.env.CLERK_SECRET_KEY) {
    console.warn("Clerk keys not configured - skipping auth middleware");
    return;
  }

  // Run Arcjet security check first
  const decision = await aj.protect(req);
  
  if (decision.isDenied()) {
    console.warn("Arcjet threat detected:", decision.reason);
    
    if (process.env.NODE_ENV === "production") {
      return new Response("Forbidden", { status: 403 });
    }
  }

  // 4. Handle Auth and Redirects
  try {
    const { userId, redirectToSignIn } = await auth();

    if (!userId && isProtectedRoute(req)) {
      // Adding returnBackUrl is the key to stopping the infinite loop
      return redirectToSignIn({ returnBackUrl: req.url });
    }
  } catch (error) {
    console.error("Clerk auth error:", error);
    // In development, allow requests to proceed if Clerk is misconfigured
    if (process.env.NODE_ENV !== "production") {
      return;
    }
    return new Response("Authentication Error", { status: 500 });
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
};