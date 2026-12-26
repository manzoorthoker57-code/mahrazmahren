import { z } from "zod";
import { prisma } from "@backend/lib/prisma";
import {
  ADMIN_ROLES,
  jsonError,
  jsonSuccess,
  parseSafeJsonObject,
  withApiAuth,
} from "@backend/lib/api-auth";
import {
  AdminUserError,
  adminUserEditSchema,
  deleteAdminUser,
  editAdminUser,
  getAdminUserDetails,
} from "@backend/lib/admin-user-service";
import {
  notifyAccountApprovalDecision,
  scheduleBackgroundNotification,
} from "@backend/lib/outbound-notifications";

export const GET = withApiAuth<{ params: Promise<{ id: string }> }>(
  async (_req, { params }) => {
    const { id } = await params;
    const user = await getAdminUserDetails(id);

    if (!user) {
      return jsonError("User not found.", 404);
    }

    return jsonSuccess({ user });
  },
  { roles: ADMIN_ROLES }
);

export const PATCH = withApiAuth<{ params: Promise<{ id: string }> }>(
  async (req, { params }, { session, ip }) => {
    const parsedBody = await parseSafeJsonObject(req, 16384);
    if (!parsedBody.ok) {
      return parsedBody.response;
    }

    const { id } = await params;
    const validated = adminUserEditSchema.parse(parsedBody.data);

    try {
      const result = await editAdminUser({
        targetUserId: id,
        adminId: session.userId,
        adminRole: session.role,
        adminName: session.fullName,
        ip,
        data: validated,
      });

      return jsonSuccess({
        success: true,
        message:
          result.modifiedFields.length > 0
            ? `Updated details for ${validated.fullName}.`
            : "User record checked with no changes.",
        user: result.user,
        modifiedFields: result.modifiedFields,
      });
    } catch (error) {
      if (error instanceof AdminUserError) {
        return jsonError(error.message, error.status);
      }
      throw error;
    }
  },
  { roles: ADMIN_ROLES }
);

export const DELETE = withApiAuth<{ params: Promise<{ id: string }> }>(
  async (_req, { params }, { session, ip }) => {
    const { id } = await params;

    try {
      const result = await deleteAdminUser({
        targetUserId: id,
        adminId: session.userId,
        adminRole: session.role,
        adminName: session.fullName,
        ip,
      });

      const message =
        result.mode === "DELETED"
          ? `Account for ${result.deletedUserName} has been permanently deleted.`
          : `Account for ${result.deletedUserName} was disabled and cleared while preserving ${result.preservedFinancialRecords} financial audit record(s).`;

      return jsonSuccess({
        success: true,
        message,
        ...result,
      });
    } catch (error) {
      if (error instanceof AdminUserError) {
        return jsonError(error.message, error.status);
      }
      throw error;
    }
  },
  { roles: ADMIN_ROLES }
);

const adminUserUpdateSchema = z
  .object({
    status: z
      .enum(["ACTIVE", "SUSPENDED", "DEACTIVATED", "PENDING_APPROVAL", "REJECTED"])
      .optional(),
    verifyProfile: z.boolean().optional(),
    approveSignup: z.boolean().optional(),
    rejectionReason: z.string().trim().max(500).optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.status !== undefined ||
      data.verifyProfile !== undefined ||
      data.approveSignup !== undefined,
    {
      message: "No valid user update fields provided.",
    }
  );

export const PUT = withApiAuth<{ params: Promise<{ id: string }> }>(
  async (req, { params }, { session, ip }) => {
    const parsedBody = await parseSafeJsonObject(req);
    if (!parsedBody.ok) {
      return parsedBody.response;
    }

    const { id } = await params;
    const { status, verifyProfile, approveSignup, rejectionReason } =
      adminUserUpdateSchema.parse(parsedBody.data);

    const user = await prisma.user.findUnique({
      where: { id },
      include: { profile: true },
    });

    if (!user) {
      return jsonError("User not found.", 404);
    }

    const targetStatus =
      approveSignup === true ? "ACTIVE" : approveSignup === false ? "REJECTED" : status;

    if (id === session.userId && targetStatus && targetStatus !== "ACTIVE") {
      return jsonError("You cannot suspend, reject, or deactivate your own administrative account.", 400);
    }

    if (user.role === "SUPER_ADMIN" && session.role !== "SUPER_ADMIN") {
      return jsonError("Forbidden. Only a Super Admin can modify a Super Admin account.", 403);
    }

    const isSignupDecision = approveSignup !== undefined || user.status === "PENDING_APPROVAL";
    const isApprovalAction =
      approveSignup === true || (isSignupDecision && targetStatus === "ACTIVE");
    const isRejectionAction =
      approveSignup === false || (isSignupDecision && targetStatus === "REJECTED") || targetStatus === "REJECTED";

    const decisionRecord = await prisma.$transaction(async (tx) => {
      if (isApprovalAction) {
        await tx.user.update({
          where: { id },
          data: {
            status: "ACTIVE",
            isEmailVerified: true,
          },
        });

        if (user.profile) {
          await tx.matrimonialProfile.update({
            where: { id: user.profile.id },
            data: {
              profileStatus: "PUBLISHED",
              isVerified: true,
              verifiedAt: new Date(),
              rejectionReason: null,
            },
          });
        }

        const modAction = await tx.moderationAction.create({
          data: {
            adminId: session.userId,
            targetUserId: id,
            actionType: "APPROVE_SIGNUP",
            details: `Signup verified and approved by ${session.fullName}`,
          },
          select: { id: true, createdAt: true },
        });

        await tx.adminAuditLog.create({
          data: {
            adminId: session.userId,
            action: "SIGNUP_APPROVED",
            targetResource: id,
            ipAddress: ip,
            details: `Admin ${session.fullName} approved signup for ${user.fullName}`,
          },
        });

        await tx.notification.create({
          data: {
            userId: id,
            type: "ACCOUNT_APPROVED",
            title: "Account Verified & Approved!",
            message:
              "Welcome! Your account has been verified and approved by our administration team. You can now sign in and connect with matches.",
            link: "/dashboard",
          },
        });
        return { id: modAction.id, approved: true, reason: null, at: modAction.createdAt };
      }

      if (isRejectionAction) {
        const cleanReason =
          rejectionReason || "Account verification requirements could not be confirmed.";

        await tx.user.update({
          where: { id },
          data: { status: "REJECTED" },
        });

        await tx.session.deleteMany({
          where: { userId: id },
        });

        if (user.profile) {
          await tx.matrimonialProfile.update({
            where: { id: user.profile.id },
            data: {
              profileStatus: "REJECTED",
              isVerified: false,
              rejectionReason: cleanReason,
            },
          });
        }

        const modAction = await tx.moderationAction.create({
          data: {
            adminId: session.userId,
            targetUserId: id,
            actionType: "REJECT_SIGNUP",
            reason: cleanReason,
            details: `Signup declined by ${session.fullName}`,
          },
          select: { id: true, createdAt: true },
        });

        await tx.adminAuditLog.create({
          data: {
            adminId: session.userId,
            action: "SIGNUP_REJECTED",
            targetResource: id,
            ipAddress: ip,
            details: `Admin ${session.fullName} rejected signup for ${user.fullName}`,
          },
        });

        await tx.notification.create({
          data: {
            userId: id,
            type: "ACCOUNT_REJECTED",
            title: "Registration Verification Update",
            message: cleanReason,
            link: "/contact",
          },
        });
        return { id: modAction.id, approved: false, reason: cleanReason, at: modAction.createdAt };
      }

      if (targetStatus) {
        await tx.user.update({
          where: { id },
          data: { status: targetStatus },
        });

        if (targetStatus !== "ACTIVE") {
          await tx.session.deleteMany({
            where: { userId: id },
          });
        }

        await tx.adminAuditLog.create({
          data: {
            adminId: session.userId,
            action: `USER_STATUS_CHANGE_TO_${targetStatus}`,
            targetResource: id,
            ipAddress: ip,
            details: `Admin ${session.fullName} changed user status to ${targetStatus}`,
          },
        });
      }

      if (verifyProfile && user.profile) {
        await tx.matrimonialProfile.update({
          where: { id: user.profile.id },
          data: {
            isVerified: true,
            verifiedAt: new Date(),
          },
        });

        await tx.adminAuditLog.create({
          data: {
            adminId: session.userId,
            action: "PROFILE_VERIFIED",
            targetResource: user.profile.id,
            ipAddress: ip,
            details: `Admin ${session.fullName} verified profile for ${user.fullName}`,
          },
        });
      }

      return null;
    });

    if (decisionRecord && user.status !== (decisionRecord.approved ? "ACTIVE" : "REJECTED")) {
      scheduleBackgroundNotification(() =>
        notifyAccountApprovalDecision({
          decisionId: decisionRecord.id,
          userId: user.id,
          userFullName: user.fullName,
          userEmail: user.email,
          approved: decisionRecord.approved,
          rejectionReason: decisionRecord.reason,
          reviewedByName: session.fullName,
          reviewedAt: decisionRecord.at,
        })
      );
    }

    const message =
      approveSignup === true || (isSignupDecision && targetStatus === "ACTIVE")
        ? `Account verified and approved for ${user.fullName}. They can now sign in.`
        : approveSignup === false || targetStatus === "REJECTED"
          ? `Registration request declined for ${user.fullName}.`
          : verifyProfile
            ? `Verified badge granted to ${user.fullName}.`
            : `User status updated to ${targetStatus?.toLowerCase()}.`;

    return jsonSuccess({ success: true, message });
  },
  { roles: ADMIN_ROLES }
);
