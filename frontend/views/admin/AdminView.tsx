import { BRAND_NAME } from "@frontend/lib/brand";
import { AdminDashboardClient } from "./AdminDashboardClient";
import type { getNotificationProviderSummary } from "@backend/lib/outbound-notifications";

export function AdminView({
  officerName,
  role,
  currentAdminId,
  initialTab,
  metrics,
  pendingApprovals,
  usersList,
  reportsList,
  inquiriesList,
  auditLogsList,
  plansList,
  packagePaymentsList = [],
  notificationSummary,
}: {
  officerName: string;
  role: string;
  currentAdminId?: string;
  initialTab?: string;
  metrics: {
    totalUsers: number;
    pendingApprovalsCount?: number;
    publishedProfiles: number;
    pendingProfiles: number;
    suspendedUsers: number;
    pendingReports: number;
    activeSubscriptions: number;
    pendingPackagePaymentsCount?: number;
  };
  pendingApprovals: any[];
  usersList: any[];
  reportsList: any[];
  inquiriesList: any[];
  auditLogsList: any[];
  plansList: any[];
  packagePaymentsList?: any[];
  notificationSummary?: ReturnType<typeof getNotificationProviderSummary>;
}) {
  return (
    <div className="py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 kv-animate-fade-up">
      <div className="kashmiri-gradient kv-khatamband-bg text-white p-8 rounded-3xl border border-amber-500/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-amber-300 bg-emerald-950 px-3 py-1 rounded-full border border-amber-400/30">
            Administrative Governance
          </span>
          <h1 className="font-serif text-3xl font-bold text-amber-50 mt-2">
            {BRAND_NAME} Control Center
          </h1>
          <p className="text-stone-300 text-xs sm:text-sm">
            Officer: {officerName} • Role: <strong>{role}</strong>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="px-3.5 py-1.5 rounded-xl bg-amber-400 text-emerald-950 font-bold text-xs">
            Srinagar Moderation Desk Active
          </span>
        </div>
      </div>

      {notificationSummary && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div
            className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
              notificationSummary.email.configured
                ? "bg-emerald-50 border-emerald-200 text-emerald-950"
                : "bg-amber-50 border-amber-200 text-amber-950"
            }`}
          >
            <div>
              <p className="font-bold">
                Admin Email Alerts ({notificationSummary.email.adminRecipient})
              </p>
              <p className="text-[11px] opacity-80">
                {notificationSummary.email.configured
                  ? `Active via ${notificationSummary.email.provider}`
                  : `Not configured — add ${notificationSummary.email.missingVars[0]}`}
              </p>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                notificationSummary.email.configured
                  ? "bg-emerald-700 text-white"
                  : "bg-amber-200 text-amber-950"
              }`}
            >
              {notificationSummary.email.configured ? "Ready" : "Setup Required"}
            </span>
          </div>

          <div
            className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
              notificationSummary.mobile.configured
                ? "bg-emerald-50 border-emerald-200 text-emerald-950"
                : "bg-amber-50 border-amber-200 text-amber-950"
            }`}
          >
            <div>
              <p className="font-bold">
                Admin Mobile SMS/WhatsApp ({notificationSummary.mobile.adminRecipients.join(", ")})
              </p>
              <p className="text-[11px] opacity-80">
                {notificationSummary.mobile.configured
                  ? `Active (${notificationSummary.mobile.channel} via ${notificationSummary.mobile.provider})`
                  : `Not configured — add ${notificationSummary.mobile.missingVars[0]}`}
              </p>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                notificationSummary.mobile.configured
                  ? "bg-emerald-700 text-white"
                  : "bg-amber-200 text-amber-950"
              }`}
            >
              {notificationSummary.mobile.configured ? "Ready" : "Setup Required"}
            </span>
          </div>
        </div>
      )}

      <AdminDashboardClient
        metrics={metrics}
        initialPendingApprovals={pendingApprovals}
        initialUsers={usersList}
        initialReports={reportsList}
        initialInquiries={inquiriesList}
        initialAuditLogs={auditLogsList}
        initialPackagePayments={packagePaymentsList}
        plans={plansList}
        adminRole={role}
        currentAdminId={currentAdminId}
        initialTab={initialTab}
      />
    </div>
  );
}
