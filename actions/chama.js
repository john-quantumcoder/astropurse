"use server";

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";

export async function createChama(formData) {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });
    if (!user) throw new Error("User not found");

    const { name, description, goalAmount, targetDate } = Object.fromEntries(formData);

    // Generate unique invite code
    const inviteCode = generateInviteCode();

    const chama = await db.chama.create({
      data: {
        name,
        description: description || null,
        goalAmount: parseFloat(goalAmount),
        targetDate: targetDate ? new Date(targetDate) : null,
        inviteCode,
        createdBy: user.id,
      },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                imageUrl: true,
              },
            },
          },
        },
      },
    });

    // Add creator as admin member
    await db.chamaMember.create({
      data: {
        chamaId: chama.id,
        userId: user.id,
        role: "admin",
        contribution: 0,
      },
    });

    revalidatePath("/chamas");
    return { success: true, chama };

  } catch (error) {
    console.error("Create Chama Error:", error);
    return { success: false, error: error.message };
  }
}

export async function joinChama(inviteCode) {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });
    if (!user) throw new Error("User not found");

    // Find chama by invite code
    const chama = await db.chama.findUnique({
      where: { inviteCode },
      include: {
        members: true,
      },
    });

    if (!chama) {
      throw new Error("Invalid invite code");
    }

    if (!chama.isActive) {
      throw new Error("This Chama is no longer active");
    }

    // Check if user is already a member
    const existingMember = chama.members.find(member => member.userId === user.id);
    if (existingMember) {
      throw new Error("You are already a member of this Chama");
    }

    // Add user as member
    await db.chamaMember.create({
      data: {
        chamaId: chama.id,
        userId: user.id,
        role: "member",
        contribution: 0,
      },
    });

    revalidatePath(`/chamas/${chama.id}`);
    return { success: true, chama };

  } catch (error) {
    console.error("Join Chama Error:", error);
    return { success: false, error: error.message };
  }
}

export async function contributeToChama(chamaId, amount, description) {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
      include: {
        accounts: true,
      },
    });
    if (!user) throw new Error("User not found");

    // Check if user is a member
    const member = await db.chamaMember.findUnique({
      where: {
        chamaId_userId: {
          chamaId,
          userId: user.id,
        },
      },
    });

    if (!member) {
      throw new Error("You are not a member of this Chama");
    }

    const contributionAmount = parseFloat(amount);

    // Create contribution transaction
    const defaultAccount = user.accounts.find(acc => acc.isDefault) || user.accounts[0];
    if (!defaultAccount) {
      throw new Error("You need an account to make contributions");
    }

    // Start transaction to update both account balance and chama
    const result = await db.$transaction(async (tx) => {
      // Update account balance
      await tx.account.update({
        where: { id: defaultAccount.id },
        data: {
          balance: {
            decrement: contributionAmount,
          },
        },
      });

      // Update member contribution
      await tx.chamaMember.update({
        where: {
          chamaId_userId: {
            chamaId,
            userId: user.id,
          },
        },
        data: {
          contribution: {
            increment: contributionAmount,
          },
        },
      });

      // Update chama current amount
      await tx.chama.update({
        where: { id: chamaId },
        data: {
          currentAmount: {
            increment: contributionAmount,
          },
        },
      });

      // Create transaction record
      const transaction = await tx.transaction.create({
        data: {
          userId: user.id,
          accountId: defaultAccount.id,
          type: "EXPENSE",
          amount: contributionAmount,
          description: `Chama contribution: ${description || "Regular contribution"}`,
          category: "Chama",
          date: new Date(),
          status: "COMPLETED",
        },
      });

      return transaction;
    });

    revalidatePath(`/chamas/${chamaId}`);
    revalidatePath("/dashboard");
    
    return { 
      success: true, 
      transaction: result,
      message: `Successfully contributed KES ${contributionAmount.toLocaleString()} to Chama`
    };

  } catch (error) {
    console.error("Chama Contribution Error:", error);
    return { success: false, error: error.message };
  }
}

export async function getChamas() {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });
    if (!user) throw new Error("User not found");

    const chamas = await db.chamaMember.findMany({
      where: { userId: user.id },
      include: {
        chama: {
          include: {
            members: {
              include: {
                user: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                    imageUrl: true,
                  },
                },
              },
            },
            _count: {
              select: {
                members: true,
              },
            },
          },
        },
      },
      orderBy: {
        joinedAt: "desc",
      },
    });

    // Transform data to include progress and member info
    const chamasWithProgress = chamas.map(member => {
      const chama = member.chama;
      const progress = chama.goalAmount > 0 
        ? (parseFloat(chama.currentAmount) / parseFloat(chama.goalAmount)) * 100 
        : 0;

      const daysRemaining = chama.targetDate 
        ? Math.ceil((new Date(chama.targetDate) - new Date()) / (1000 * 60 * 60 * 24))
        : null;

      return {
        id: chama.id,
        name: chama.name,
        description: chama.description,
        goalAmount: parseFloat(chama.goalAmount),
        currentAmount: parseFloat(chama.currentAmount),
        progress: Math.round(progress),
        targetDate: chama.targetDate,
        daysRemaining,
        isActive: chama.isActive,
        inviteCode: chama.inviteCode,
        memberCount: chama._count.members,
        userRole: member.role,
        userContribution: parseFloat(member.contribution),
        members: chama.members.map(m => ({
          id: m.user.id,
          name: m.user.name,
          email: m.user.email,
          imageUrl: m.user.imageUrl,
          role: m.role,
          contribution: parseFloat(m.contribution),
          joinedAt: m.joinedAt,
        })),
        createdAt: chama.createdAt,
      };
    });

    return { success: true, chamas: chamasWithProgress };

  } catch (error) {
    console.error("Get Chamas Error:", error);
    return { success: false, error: error.message };
  }
}

export async function getChamaDetails(chamaId) {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });
    if (!user) throw new Error("User not found");

    const chama = await db.chama.findUnique({
      where: { id: chamaId },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                imageUrl: true,
              },
            },
          },
          orderBy: {
            contribution: "desc",
          },
        },
      },
    });

    if (!chama) {
      throw new Error("Chama not found");
    }

    // Check if user is a member
    const isMember = chama.members.some(member => member.userId === user.id);
    if (!isMember) {
      throw new Error("You are not a member of this Chama");
    }

    const progress = chama.goalAmount > 0 
      ? (parseFloat(chama.currentAmount) / parseFloat(chama.goalAmount)) * 100 
      : 0;

    const daysRemaining = chama.targetDate 
      ? Math.ceil((new Date(chama.targetDate) - new Date()) / (1000 * 60 * 60 * 24))
      : null;

    // Calculate contribution statistics
    const totalContributions = chama.members.reduce((sum, member) => sum + parseFloat(member.contribution), 0);
    const averageContribution = chama.members.length > 0 ? totalContributions / chama.members.length : 0;
    const topContributor = chama.members.reduce((top, member) => 
      parseFloat(member.contribution) > parseFloat(top.contribution) ? member : top, 
      chama.members[0]
    );

    return {
      success: true,
      chama: {
        id: chama.id,
        name: chama.name,
        description: chama.description,
        goalAmount: parseFloat(chama.goalAmount),
        currentAmount: parseFloat(chama.currentAmount),
        progress: Math.round(progress),
        targetDate: chama.targetDate,
        daysRemaining,
        isActive: chama.isActive,
        inviteCode: chama.inviteCode,
        memberCount: chama.members.length,
        statistics: {
          totalContributions,
          averageContribution: Math.round(averageContribution),
          topContributor: {
            name: topContributor.user.name,
            contribution: parseFloat(topContributor.contribution),
          },
        },
        members: chama.members.map(member => ({
          id: member.user.id,
          name: member.user.name,
          email: member.user.email,
          imageUrl: member.user.imageUrl,
          role: member.role,
          contribution: parseFloat(member.contribution),
          contributionPercentage: totalContributions > 0 
            ? Math.round((parseFloat(member.contribution) / totalContributions) * 100)
            : 0,
          joinedAt: member.joinedAt,
        })),
        createdAt: chama.createdAt,
      },
    };

  } catch (error) {
    console.error("Get Chama Details Error:", error);
    return { success: false, error: error.message };
  }
}

// Helper function to generate unique invite codes
function generateInviteCode() {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 8; i++) {
    result += characters.charAt(Math.floor(Math.random() * characters.length));
  }
  return result;
}

export async function updateChamaSettings(chamaId, settings) {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });
    if (!user) throw new Error("User not found");

    // Check if user is admin
    const member = await db.chamaMember.findUnique({
      where: {
        chamaId_userId: {
          chamaId,
          userId: user.id,
        },
      },
    });

    if (!member || member.role !== "admin") {
      throw new Error("Only admins can update Chama settings");
    }

    const updatedChama = await db.chama.update({
      where: { id: chamaId },
      data: {
        ...settings,
        updatedAt: new Date(),
      },
    });

    revalidatePath(`/chamas/${chamaId}`);
    return { success: true, chama: updatedChama };

  } catch (error) {
    console.error("Update Chama Settings Error:", error);
    return { success: false, error: error.message };
  }
}
