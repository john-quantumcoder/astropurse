"use server";

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { defaultCategories } from "@/data/categories";

export async function initializeUserCategories() {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
      include: {
        categories: true,
      },
    });

    if (!user) throw new Error("User not found");

    // Only initialize if user has no categories
    if (user.categories.length === 0) {
      const categoriesToCreate = defaultCategories.map(cat => ({
        name: cat.name,
        type: cat.type,
        color: cat.color,
        icon: cat.icon,
        isDefault: true,
        userId: user.id,
      }));

      await db.category.createMany({
        data: categoriesToCreate,
      });

      revalidatePath("/dashboard");
      revalidatePath("/transaction/create");
    }

    return { success: true };

  } catch (error) {
    console.error("Initialize Categories Error:", error);
    return { success: false, error: error.message };
  }
}

export async function getUserCategories() {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const categories = await db.category.findMany({
      where: { 
        userId,
        isActive: true 
      },
      orderBy: [
        { isDefault: 'desc' }, // Default categories first
        { name: 'asc' }
      ],
    });

    return { success: true, categories };

  } catch (error) {
    console.error("Get Categories Error:", error);
    return { success: false, error: error.message };
  }
}

export async function createCategory(name, type, color, icon, description) {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });

    if (!user) throw new Error("User not found");

    // Check if category already exists
    const existingCategory = await db.category.findFirst({
      where: {
        userId: user.id,
        name: {
          equals: name,
          mode: 'insensitive'
        }
      }
    });

    if (existingCategory) {
      throw new Error("Category already exists");
    }

    const category = await db.category.create({
      data: {
        name,
        type,
        color: color || "#64748b",
        icon: icon || "MoreHorizontal",
        description,
        isDefault: false,
        userId: user.id,
      },
    });

    revalidatePath("/dashboard");
    revalidatePath("/transaction/create");

    return { success: true, category };

  } catch (error) {
    console.error("Create Category Error:", error);
    return { success: false, error: error.message };
  }
}

export async function approveSuggestedCategory(name, type, reason) {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    // Auto-generate color and icon based on category type
    const color = type === "INCOME" ? "#22c55e" : "#ef4444";
    const icon = type === "INCOME" ? "Wallet" : "Shopping";

    const result = await createCategory(name, type, color, icon, `Auto-approved from scan: ${reason}`);
    
    if (result.success) {
      return {
        success: true,
        category: result.category,
        message: `Category "${name}" has been created and approved`
      };
    }

    return result;

  } catch (error) {
    console.error("Approve Category Error:", error);
    return { success: false, error: error.message };
  }
}

export async function updateTransactionCategory(transactionId, categoryId) {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const transaction = await db.transaction.findFirst({
      where: {
        id: transactionId,
        userId: userId,
      },
    });

    if (!transaction) {
      throw new Error("Transaction not found");
    }

    const category = await db.category.findFirst({
      where: {
        id: categoryId,
        userId: userId,
      },
    });

    if (!category) {
      throw new Error("Category not found");
    }

    const updatedTransaction = await db.transaction.update({
      where: { id: transactionId },
      data: {
        categoryId: categoryId,
        category: category.name, // Keep backward compatibility
      },
    });

    revalidatePath("/dashboard");
    revalidatePath("/transaction/create");

    return { success: true, transaction: updatedTransaction };

  } catch (error) {
    console.error("Update Transaction Category Error:", error);
    return { success: false, error: error.message };
  }
}

export async function getCategoriesByType(type) {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const categories = await db.category.findMany({
      where: { 
        userId,
        type,
        isActive: true 
      },
      orderBy: { name: 'asc' },
    });

    return { success: true, categories };

  } catch (error) {
    console.error("Get Categories by Type Error:", error);
    return { success: false, error: error.message };
  }
}
