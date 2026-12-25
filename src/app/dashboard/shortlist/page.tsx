import { redirect } from "next/navigation";
import { BRAND_NAME } from "@frontend/lib/brand";
import { getShortlistPageData } from "@backend/services/dashboard-data";
import { ShortlistView } from "@frontend/views/dashboard/ShortlistView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: `Shortlisted Candidates | ${BRAND_NAME}`,
  description: "Your saved Kashmiri matrimonial profiles.",
};

export default async function ShortlistPage() {
  const data = await getShortlistPageData();
  if (!data) {
    redirect("/login");
  }

  return (
    <ShortlistView
      currentUserId={data.currentUserId}
      availableCredits={data.availableCredits}
      items={data.items}
    />
  );
}
