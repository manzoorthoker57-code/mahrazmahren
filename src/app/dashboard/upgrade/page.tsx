import { redirect } from "next/navigation";
import { BRAND_NAME } from "@frontend/lib/brand";
import { getUpgradePageData } from "@backend/services/dashboard-data";
import { UpgradeView } from "@frontend/views/dashboard/UpgradeView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: `Upgrade Membership | ${BRAND_NAME}`,
  description: "Manage and activate your matrimonial membership plan.",
};

export default async function UpgradePage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const { plan } = await searchParams;
  const data = await getUpgradePageData(plan);
  if (!data) {
    redirect("/login");
  }

  return (
    <UpgradeView
      plans={data.plans}
      selectedPlanSlug={data.selectedPlanSlug}
      currentSubscription={data.currentSubscription}
      recentPayments={data.recentPayments}
    />
  );
}
