import { redirect } from "next/navigation";
import { BRAND_NAME } from "@frontend/lib/brand";
import { getMessagesPageData } from "@backend/services/dashboard-data";
import { MessagesView } from "@frontend/views/dashboard/MessagesView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: `Matrimonial Messages | ${BRAND_NAME}`,
  description: "Respectful, private communications between mutually connected members.",
};

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ conversationId?: string }>;
}) {
  const data = await getMessagesPageData();
  if (!data) {
    redirect("/login");
  }

  const { conversationId } = await searchParams;
  return (
    <MessagesView
      currentUserId={data.currentUserId}
      conversations={data.conversations}
      defaultConversationId={conversationId}
    />
  );
}
