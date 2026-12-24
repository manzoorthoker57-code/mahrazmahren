import { redirect } from "next/navigation";
import { BRAND_NAME } from "@frontend/lib/brand";
import { getInterestsPageData } from "@backend/services/dashboard-data";
import { InterestsView } from "@frontend/views/dashboard/InterestsView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: `Matrimonial Interests | ${BRAND_NAME}`,
  description: "Manage received, sent, and accepted matrimonial interest requests.",
};

export default async function InterestsPage() {
  const data = await getInterestsPageData();
  if (!data) {
    redirect("/login");
  }

  return (
    <InterestsView
      receivedInterests={data.receivedInterests}
      sentInterests={data.sentInterests}
    />
  );
}
