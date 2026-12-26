import { z } from "zod";
import { prisma } from "@backend/lib/prisma";
import { jsonSuccess, parseSafeJsonObject, withPublicApi } from "@backend/lib/api-auth";
import {
  notifyAdminInquiryOrMessage,
  scheduleBackgroundNotification,
} from "@backend/lib/outbound-notifications";

const contactSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
    email: z.string().trim().toLowerCase().email("Invalid email address").max(254),
    phone: z.string().trim().max(30).optional(),
    subject: z.string().trim().min(3, "Subject must be at least 3 characters").max(200),
    message: z.string().trim().min(10, "Message must be at least 10 characters").max(2000),
  })
  .strict();

export const POST = withPublicApi(
  async (req) => {
    const parsedBody = await parseSafeJsonObject(req);
    if (!parsedBody.ok) {
      return parsedBody.response;
    }

    const validated = contactSchema.parse(parsedBody.data);

    const inquiry = await prisma.contactInquiry.create({
      data: {
        name: validated.name,
        email: validated.email,
        phone: validated.phone || null,
        subject: validated.subject,
        message: validated.message,
        status: "NEW",
      },
    });

    scheduleBackgroundNotification(() =>
      notifyAdminInquiryOrMessage({
        sourceType: "INQUIRY",
        eventId: inquiry.id,
        senderName: inquiry.name,
        senderContact: [inquiry.email, inquiry.phone].filter(Boolean).join(" / "),
        subject: inquiry.subject,
        previewText: inquiry.message,
        createdAt: inquiry.createdAt,
        adminPath: "/admin?tab=inquiries",
      })
    );

    return jsonSuccess({
      success: true,
      id: inquiry.id,
      message: "Your inquiry has been submitted. Our team will respond shortly.",
    });
  },
  {
    rateLimit: {
      prefix: "contact",
      maxRequests: 5,
      windowMs: 60 * 1000,
      errorMessage: "Too many contact submissions. Please wait a moment.",
    },
  }
);
