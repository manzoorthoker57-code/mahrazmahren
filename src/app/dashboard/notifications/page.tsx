import { redirect } from "next/navigation";
import { BRAND_NAME } from "@frontend/lib/brand";
import { getNotificationsPageData } from "@backend/services/dashboard-data";
import { NotificationsView } from "@frontend/views/dashboard/NotificationsView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: `Notifications | ${BRAND_NAME}`,
  description: "Matrimonial notifications, interest alerts, and messages.",
};

export default async function NotificationsPage() {
  const data = await getNotificationsPageData();
  if (!data) {
    redirect("/login");
  }

  return <NotificationsView notifications={data.notifications} />;
}
