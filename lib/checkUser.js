import { currentUser, auth } from "@clerk/nextjs/server";
import { db } from "./prisma";

/**
 * Checks if a Clerk user exists in the local database.
 * If not, creates a new user profile and initializes a default account.
 */
export const checkUser = async () => {
  try {
    // 1. Check for basic auth session first
    const { userId } = await auth();
    if (!userId) {
      return null;
    }

    // 2. Fetch full user details from Clerk
    const user = await currentUser();
    if (!user) {
      return null;
    }

    // 3. Check for existing user in our DB
    const loggedInUser = await db.user.findUnique({
      where: {
        clerkUserId: user.id,
      },
    });

    if (loggedInUser) {
      return loggedInUser;
    }

    // 4. Prepare user data
    const name = `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim();
    const email = user.emailAddresses[0]?.emailAddress;

    if (!email) {
      throw new Error("User does not have a primary email address.");
    }

    // 5. Create new user with a "Main Account" in a single transaction
    // This ensures a user is NEVER created without a default wallet.
    const newUser = await db.user.create({
      data: {
        clerkUserId: user.id,
        name: name || email.split("@")[0] || "AstroUser",
        imageUrl: user.imageUrl,
        email: email,
        // Initialize the first account automatically
        accounts: {
          create: {
            name: "Main Account",
            type: "CURRENT",
            balance: 0,
            isDefault: true,
          },
        },
      },
      include: {
        accounts: true,
      },
    });

    return newUser;
  } catch (error) {
    // Detailed logging to pinpoint where the sync is failing
    console.error("[CHECK_USER_ERROR]:", {
      message: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : undefined,
    });
    return null; 
  }
};