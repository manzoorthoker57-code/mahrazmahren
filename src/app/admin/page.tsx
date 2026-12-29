import { redirect } from "next/navigation";
import { BRAND_NAME } from "@frontend/lib/brand";
import { getAdminPageData } from "@backend/services/admin-data";
import { AdminView } from "@frontend/views/admin/AdminView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: `Administration Desk | ${BRAND_NAME}`,
  description: "Administrative moderation and user governance portal.",
};

export default async function AdminPage({
  searchParams,
}: {
  searchParams?: Promise<{ tab?: string }>;
}) {
  const data = await getAdminPageData();
  if (!data) {
    redirect("/login");
  }

  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const initialTab =
    typeof resolvedSearchParams?.tab === "string"
      ? resolvedSearchParams.tab
      : undefined;

  return (
    <AdminView
      officerName={data.session.fullName}
      role={data.session.role}
      currentAdminId={data.session.userId}
      initialTab={initialTab}
      metrics={data.metrics}
      pendingApprovals={data.pendingApprovals}
      usersList={data.usersList}
      reportsList={data.reportsList}
      inquiriesList={data.inquiriesList}
      auditLogsList={data.auditLogsList}
      plansList={data.plansList}
      packagePaymentsList={data.packagePaymentsList}
      notificationSummary={data.notificationSummary}
    />
  );
}
