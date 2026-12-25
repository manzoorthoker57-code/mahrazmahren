import { redirect } from "next/navigation";
import { BRAND_NAME } from "@frontend/lib/brand";
import { getDashboardPageData } from "@backend/services/dashboard-data";
import { DashboardView } from "@frontend/views/dashboard/DashboardView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: `Member Dashboard | ${BRAND_NAME}`,
  description: "Personalized Kashmiri matrimonial hub and match activity.",
};

export default async function DashboardPage() {
  const data = await getDashboardPageData();
  if (!data) {
    redirect("/login");
  }

  return (
    <DashboardView
      user={data.user}
      userAge={data.userAge}
      receivedInterestsCount={data.receivedInterestsCount}
      mutualMatchesCount={data.mutualMatchesCount}
      shortlistsCount={data.shortlistsCount}
      unreadMessagesCount={data.unreadMessagesCount}
      creditSummary={data.creditSummary}
      unlockedProfiles={data.unlockedProfiles}
      packagePaymentHistory={data.packagePaymentHistory}
      recentReceivedInterests={data.recentReceivedInterests}
    />
  );
}
