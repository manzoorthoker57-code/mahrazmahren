import { redirect } from "next/navigation";
import { BRAND_NAME } from "@frontend/lib/brand";
import { getSettingsPageData } from "@backend/services/dashboard-data";
import { SettingsView } from "@frontend/views/dashboard/SettingsView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: `Account & Privacy Settings | ${BRAND_NAME}`,
  description: "Manage photo shielding, contact visibility, notification preferences, and data export.",
};

export default async function SettingsPage() {
  const data = await getSettingsPageData();
  if (!data) {
    redirect("/login");
  }

  return <SettingsView user={data.user} />;
}
