import { BRAND_NAME } from "@frontend/lib/brand";
import { AdminDashboardClient } from "./AdminDashboardClient";

export function AdminView({
  officerName,
  role,
  currentAdminId,
  metrics,
  pendingApprovals,
  usersList,
  reportsList,
  inquiriesList,
  auditLogsList,
  plansList,
  packagePaymentsList = [],
}: {
  officerName: string;
  role: string;
  currentAdminId?: string;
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
      />
    </div>
  );
}
