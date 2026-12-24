import { redirect } from "next/navigation";
import { BRAND_NAME } from "@frontend/lib/brand";
import { getMatchesPageData } from "@backend/services/dashboard-data";
import { MatchesView } from "@frontend/views/dashboard/MatchesView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: `Mutual Matches | ${BRAND_NAME}`,
  description: "Connected Kashmiri matches with mutual consent.",
};

export default async function MatchesPage() {
  const data = await getMatchesPageData();
  if (!data) {
    redirect("/login");
  }

  return <MatchesView matches={data.matches} />;
}
