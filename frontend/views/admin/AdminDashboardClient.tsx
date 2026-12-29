"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { apiClient } from "@frontend/lib/api-client";
import {
  Users,
  ShieldCheck,
  AlertTriangle,
  CreditCard,
  Search,
  CheckCircle,
  XCircle,
  FileText,
  Clock,
  Shield,
  MessageSquare,
  Lock,
  UserCheck,
  Mail,
  Phone,
  Globe,
  Eye,
  IndianRupee,
  Edit,
  Trash2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Coins,
} from "lucide-react";
const AdminUserDetailsModal = dynamic(
  () =>
    import("@frontend/components/admin/AdminUserDetailsModal").then(
      (mod) => mod.AdminUserDetailsModal
    ),
  { ssr: false }
);
const AdminEditUserModal = dynamic(
  () =>
    import("@frontend/components/admin/AdminEditUserModal").then(
      (mod) => mod.AdminEditUserModal
    ),
  { ssr: false }
);
const AdminCreditsPanel = dynamic(
  () =>
    import("@frontend/components/admin/AdminCreditsPanel").then(
      (mod) => mod.AdminCreditsPanel
    ),
  { ssr: false }
);
const AdminDeleteUserModal = dynamic(
  () =>
    import("@frontend/components/admin/AdminDeleteUserModal").then(
      (mod) => mod.AdminDeleteUserModal
    ),
  { ssr: false }
);
import {
  PACKAGE_PURCHASE_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  type PackagePurchaseStatusValue,
  type PaymentMethodValue,
} from "@frontend/lib/payment-config";

interface AdminDashboardClientProps {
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
  initialPendingApprovals: any[];
  initialUsers: any[];
  initialReports: any[];
  initialInquiries: any[];
  initialAuditLogs: any[];
  initialPackagePayments?: any[];
  plans: any[];
  adminRole: string;
  currentAdminId?: string;
  initialTab?: string;
}

type AdminTabId =
  | "overview"
  | "approvals"
  | "payments"
  | "credits"
  | "users"
  | "moderation"
  | "reports"
  | "inquiries"
  | "audit";

const ALLOWED_ADMIN_TABS: AdminTabId[] = [
  "overview",
  "approvals",
  "payments",
  "credits",
  "users",
  "moderation",
  "reports",
  "inquiries",
  "audit",
];

function resolveInitialAdminTab(rawTab: string | undefined, adminRole: string): AdminTabId {
  if (!rawTab) return "overview";
  const normalized = rawTab.trim().toLowerCase() as AdminTabId;
  if (!ALLOWED_ADMIN_TABS.includes(normalized)) return "overview";
  if (normalized === "credits" && adminRole !== "SUPER_ADMIN") return "overview";
  return normalized;
}

const USERS_PAGE_SIZE = 10;

export function AdminDashboardClient({
  metrics,
  initialPendingApprovals,
  initialUsers,
  initialReports,
  initialInquiries,
  initialAuditLogs,
  initialPackagePayments = [],
  plans,
  adminRole,
  currentAdminId,
  initialTab,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTabId>(() =>
    resolveInitialAdminTab(initialTab, adminRole)
  );
  const [preselectedCreditUser, setPreselectedCreditUser] = useState<any | null>(null);

  const [pendingApprovals, setPendingApprovals] = useState(initialPendingApprovals);
  const [packagePayments, setPackagePayments] = useState(initialPackagePayments);
  const [users, setUsers] = useState(initialUsers);
  const [reports, setReports] = useState(initialReports);
  const [inquiries, setInquiries] = useState(initialInquiries);
  const [userSearch, setUserSearch] = useState("");
  const [userStatusFilter, setUserStatusFilter] = useState<string>("ALL");
  const [userVerificationFilter, setUserVerificationFilter] = useState<string>("ALL");
  const [userPage, setUserPage] = useState(1);
  const [actionMenuState, setActionMenuState] = useState<{
    user: any;
    top: number;
    left: number;
  } | null>(null);
  const actionMenuRef = useRef<HTMLDivElement>(null);
  const [viewDetailUserId, setViewDetailUserId] = useState<string | null>(null);
  const [editUserId, setEditUserId] = useState<string | null>(null);
  const [deleteModalUser, setDeleteModalUser] = useState<any | null>(null);
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [rejectModalUser, setRejectModalUser] = useState<any | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [rejectModalPayment, setRejectModalPayment] = useState<any | null>(null);
  const [paymentRejectionReason, setPaymentRejectionReason] = useState("");
  const [previewScreenshotPayment, setPreviewScreenshotPayment] = useState<any | null>(null);

  useEffect(() => {
    if (!actionMenuState) return;
    function onDocMouseDown(e: MouseEvent) {
      if (actionMenuRef.current && !actionMenuRef.current.contains(e.target as Node)) {
        setActionMenuState(null);
      }
    }
    function onEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setActionMenuState(null);
    }
    document.addEventListener("mousedown", onDocMouseDown);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("mousedown", onDocMouseDown);
      document.removeEventListener("keydown", onEscape);
    };
  }, [actionMenuState]);

  const pendingPackagePayments = packagePayments.filter(
    (p) => p.status === "PENDING_VERIFICATION"
  );

  const handleSignupApproval = async (userId: string, approve: boolean, reason?: string) => {
    setLoadingAction(userId);
    try {
      const res = await apiClient.put(`/api/admin/users/${userId}`, {
        approveSignup: approve,
        ...(approve ? {} : { rejectionReason: reason?.trim() || undefined }),
      });
      if (res.ok) {
        const nextStatus = approve ? "ACTIVE" : "REJECTED";
        setPendingApprovals((prev) => prev.filter((u) => u.id !== userId));
        setUsers((prev) =>
          prev.map((u) =>
            u.id === userId
              ? {
                  ...u,
                  status: nextStatus,
                  isEmailVerified: approve ? true : u.isEmailVerified,
                  profile: u.profile
                    ? {
                        ...u.profile,
                        isVerified: approve,
                        profileStatus: approve ? "PUBLISHED" : "REJECTED",
                      }
                    : u.profile,
                }
              : u
          )
        );
        setRejectModalUser(null);
        setRejectionReason("");
        router.refresh();
      }
    } finally {
      setLoadingAction(null);
    }
  };

  const handleInquiryStatus = async (
    inquiryId: string,
    status: "NEW" | "IN_PROGRESS" | "RESOLVED"
  ) => {
    setLoadingAction(inquiryId);
    try {
      const res = await apiClient.put(`/api/admin/inquiries/${inquiryId}`, {
        status,
      });
      if (res.ok) {
        setInquiries((prev) =>
          prev.map((inq) => (inq.id === inquiryId ? { ...inq, status } : inq))
        );
        router.refresh();
      }
    } finally {
      setLoadingAction(null);
    }
  };

  // User Actions: Suspend / Reactivate / Verify
  const handleUserStatusChange = async (userId: string, newStatus: string) => {
    setLoadingAction(userId);
    try {
      const res = await apiClient.put(`/api/admin/users/${userId}`, { status: newStatus });
      if (res.ok) {
        setUsers((prev) =>
          prev.map((u) => (u.id === userId ? { ...u, status: newStatus } : u))
        );
        router.refresh();
      }
    } finally {
      setLoadingAction(null);
    }
  };

  const handleVerifyProfile = async (userId: string) => {
    setLoadingAction(userId);
    try {
      const res = await apiClient.put(`/api/admin/users/${userId}`, { verifyProfile: true });
      if (res.ok) {
        setUsers((prev) =>
          prev.map((u) =>
            u.id === userId && u.profile
              ? { ...u, profile: { ...u.profile, isVerified: true } }
              : u
          )
        );
        router.refresh();
      }
    } finally {
      setLoadingAction(null);
    }
  };

  // Profile Moderation Action (uses clean non-blocking modal reason on rejection)
  const [moderationPromptTarget, setModerationPromptTarget] = useState<{
    profileId: string;
  } | null>(null);
  const [moderationReasonInput, setModerationReasonInput] = useState(
    "Profile does not meet community guidelines"
  );
  const [reportPromptTarget, setReportPromptTarget] = useState<{
    reportId: string;
    status: "RESOLVED" | "DISMISSED";
  } | null>(null);
  const [reportNotesInput, setReportNotesInput] = useState("Reviewed by admin desk");

  const handleModeration = async (
    profileId: string,
    status: "PUBLISHED" | "REJECTED",
    reasonOverride?: string
  ) => {
    if (status === "REJECTED" && reasonOverride === undefined) {
      setModerationReasonInput("Profile does not meet community guidelines");
      setModerationPromptTarget({ profileId });
      return;
    }

    setLoadingAction(profileId);
    const rejectionReason =
      status === "REJECTED"
        ? (reasonOverride?.trim() || "Profile does not meet community guidelines")
        : "";
    try {
      const res = await apiClient.put("/api/admin/moderation", {
        profileId,
        status,
        rejectionReason: status === "REJECTED" ? rejectionReason : undefined,
      });
      if (res.ok) {
        setModerationPromptTarget(null);
        setUsers((prev) =>
          prev.map((u) =>
            u.profile?.id === profileId
              ? { ...u, profile: { ...u.profile, profileStatus: status } }
              : u
          )
        );
        router.refresh();
      }
    } finally {
      setLoadingAction(null);
    }
  };

  // Report Resolution (non-blocking admin notes dialog)
  const handleReportAction = async (
    reportId: string,
    status: "RESOLVED" | "DISMISSED",
    notesOverride?: string
  ) => {
    if (notesOverride === undefined) {
      setReportNotesInput("Reviewed by admin desk");
      setReportPromptTarget({ reportId, status });
      return;
    }

    setLoadingAction(reportId);
    const adminNotes = notesOverride.trim() || "Reviewed by admin desk";
    try {
      const res = await apiClient.put(`/api/admin/reports/${reportId}`, {
        status,
        adminNotes,
      });
      if (res.ok) {
        setReportPromptTarget(null);
        setReports((prev) =>
          prev.map((r) => (r.id === reportId ? { ...r, status, adminNotes } : r))
        );
        router.refresh();
      }
    } finally {
      setLoadingAction(null);
    }
  };

  const handlePaymentReview = async (
    paymentId: string,
    status: "APPROVED" | "REJECTED",
    reason?: string
  ) => {
    setLoadingAction(paymentId);
    try {
      const res = await apiClient.put<{ success: boolean; payment: any }>(
        `/api/admin/package-payments/${paymentId}`,
        {
          status,
          ...(status === "REJECTED" ? { rejectionReason: reason?.trim() || "" } : {}),
        }
      );
      if (res.ok && res.data?.payment) {
        setPackagePayments((prev) =>
          prev.map((p) => (p.id === paymentId ? { ...p, ...res.data!.payment } : p))
        );
        setRejectModalPayment(null);
        setPaymentRejectionReason("");
        router.refresh();
      }
    } finally {
      setLoadingAction(null);
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      u.fullName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.phone || "").toLowerCase().includes(q) ||
      (u.profile?.district || "").toLowerCase().includes(q);
    const matchesStatus =
      userStatusFilter === "ALL" || u.status === userStatusFilter;
    const isVerified = Boolean(u.profile?.isVerified);
    const matchesVerification =
      userVerificationFilter === "ALL" ||
      (userVerificationFilter === "VERIFIED" && isVerified) ||
      (userVerificationFilter === "UNVERIFIED" && !isVerified);
    return matchesQuery && matchesStatus && matchesVerification;
  });

  const totalUserPages = Math.max(1, Math.ceil(filteredUsers.length / USERS_PAGE_SIZE));
  const safeUserPage = Math.min(userPage, totalUserPages);
  const paginatedUsers = filteredUsers.slice(
    (safeUserPage - 1) * USERS_PAGE_SIZE,
    safeUserPage * USERS_PAGE_SIZE
  );

  const openRowActionMenu = (
    event: React.MouseEvent<HTMLButtonElement>,
    targetUser: any
  ) => {
    if (actionMenuState?.user.id === targetUser.id) {
      setActionMenuState(null);
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const menuWidth = 196;
    const estimatedMenuHeight = 200;
    const openUpward =
      window.innerHeight - rect.bottom < estimatedMenuHeight &&
      rect.top > estimatedMenuHeight;
    const left = Math.max(12, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 12));
    const top = openUpward ? Math.max(12, rect.top - estimatedMenuHeight) : rect.bottom + 6;
    setActionMenuState({ user: targetUser, top, left });
  };

  const handleUserEditedSync = (updatedDetail: any) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.id === updatedDetail.id
          ? {
              ...u,
              fullName: updatedDetail.fullName,
              email: updatedDetail.email,
              phone: updatedDetail.phone,
              countryCode: updatedDetail.countryCode,
              dateOfBirth: updatedDetail.dateOfBirth,
              gender: updatedDetail.gender,
              status: updatedDetail.status,
              isEmailVerified: updatedDetail.isEmailVerified,
              profile: updatedDetail.profile
                ? {
                    ...(u.profile || {}),
                    ...updatedDetail.profile,
                    photos: updatedDetail.profile.photos?.slice(0, 1) || u.profile?.photos || [],
                  }
                : u.profile,
            }
          : u
      )
    );
    if (updatedDetail.status !== "PENDING_APPROVAL") {
      setPendingApprovals((prev) => prev.filter((p) => p.id !== updatedDetail.id));
    }
    router.refresh();
  };

  const handleUserDeletedSync = ({
    deletedUserId,
    mode,
  }: {
    deletedUserId: string;
    mode: "DELETED" | "RETENTION_ARCHIVED";
  }) => {
    setPendingApprovals((prev) => prev.filter((u) => u.id !== deletedUserId));
    if (mode === "DELETED") {
      setUsers((prev) => prev.filter((u) => u.id !== deletedUserId));
    } else {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === deletedUserId
            ? {
                ...u,
                status: "DELETION_REQUESTED",
                profile: u.profile
                  ? {
                      ...u.profile,
                      isVerified: false,
                      profileStatus: "SUSPENDED",
                      photos: [],
                    }
                  : u.profile,
              }
            : u
        )
      );
    }
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {/* Top Tabs Bar */}
      <div className="flex flex-wrap items-center border-b border-stone-200 gap-1.5 sm:gap-2 pb-1">
        {[
          { id: "overview", label: "Overview & Metrics" },
          { id: "approvals", label: `Approval Queue (${pendingApprovals.length})` },
          { id: "payments", label: `Payment Verifications (${pendingPackagePayments.length})` },
          ...(adminRole === "SUPER_ADMIN"
            ? [{ id: "credits", label: "Send Free Credits", highlight: true }]
            : []),
          { id: "users", label: `User Directory (${users.length})` },
          { id: "moderation", label: "Profile Moderation Desk" },
          { id: "reports", label: `Reports (${reports.length})` },
          { id: "inquiries", label: `Inquiries (${inquiries.length})` },
          { id: "audit", label: "Audit Logs" },
        ].map((tab) => {
          const isHighlight = "highlight" in tab && Boolean(tab.highlight);
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as AdminTabId)}
              className={`py-2.5 px-3.5 sm:px-4 text-xs font-bold whitespace-nowrap transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                isHighlight
                  ? isActive
                    ? "rounded-xl bg-[#0F382A] text-amber-300 border border-amber-400/50 shadow-xs"
                    : "rounded-xl bg-amber-50 text-emerald-950 border border-amber-300 hover:bg-amber-100"
                  : isActive
                  ? "border-b-2 border-[#0F382A] text-emerald-950 font-serif text-sm"
                  : "border-b-2 border-transparent text-stone-500 hover:text-stone-900"
              }`}
            >
              {isHighlight && <Coins className="w-3.5 h-3.5 text-amber-600" />}
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === "overview" && (
        <div className="space-y-8">
          {adminRole === "SUPER_ADMIN" && (
            <div className="bg-amber-50/90 border border-amber-300 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
              <div className="flex items-start gap-3">
                <Coins className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-serif font-bold text-base text-emerald-950">
                    Send Free Credits to Any Customer
                  </p>
                  <p className="text-xs text-stone-600">
                    Grant complimentary profile unlock credits immediately without payment. Recorded as{" "}
                    <strong>ADMIN_FREE_CREDIT</strong> in the ledger.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("credits")}
                className="px-5 py-2.5 rounded-xl font-bold text-xs text-amber-200 bg-[#0A2A1E] hover:bg-[#144634] transition-colors whitespace-nowrap inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Coins className="w-3.5 h-3.5" />
                Open Send Free Credits
              </button>
            </div>
          )}
          {pendingPackagePayments.length > 0 && (
            <div className="bg-emerald-50 border border-emerald-300 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
              <div className="flex items-start gap-3">
                <IndianRupee className="w-5 h-5 text-emerald-800 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-serif font-bold text-base text-emerald-950">
                    {pendingPackagePayments.length} Package Credit Payment
                    {pendingPackagePayments.length === 1 ? "" : "s"} Pending Verification
                  </p>
                  <p className="text-xs text-stone-600">
                    Verify PhonePe QR (IRFAN YOUSOUF) and J&amp;K Bank Transfer (Manzoor Yousuf) UTR receipts before crediting accounts.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("payments")}
                className="px-5 py-2.5 rounded-xl font-bold text-xs text-amber-50 bg-[#0A2A1E] hover:bg-[#144634] transition-colors whitespace-nowrap"
              >
                Review Payments
              </button>
            </div>
          )}

          {pendingApprovals.length > 0 && (
            <div className="bg-amber-50 border border-amber-300 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-serif font-bold text-base text-emerald-950">
                    {pendingApprovals.length} New Signup
                    {pendingApprovals.length === 1 ? "" : "s"} Awaiting Admin Verification
                  </p>
                  <p className="text-xs text-stone-600">
                    Pending members cannot sign in until reviewed and approved by an administrator.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("approvals")}
                className="px-5 py-2.5 rounded-xl font-bold text-xs text-amber-50 bg-[#0A2A1E] hover:bg-[#144634] transition-colors whitespace-nowrap"
              >
                Open Approval Queue
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
            <div className="bg-emerald-50/70 p-5 rounded-2xl border border-emerald-200 shadow-xs">
              <span className="text-[11px] font-bold text-emerald-900 uppercase tracking-wider">
                Pending Payments
              </span>
              <p className="font-serif text-3xl font-bold text-emerald-800 mt-2">
                {pendingPackagePayments.length}
              </p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs">
              <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider">
                Total Users
              </span>
              <p className="font-serif text-3xl font-bold text-emerald-950 mt-2">
                {metrics.totalUsers}
              </p>
            </div>

            <div className="bg-amber-50/70 p-5 rounded-2xl border border-amber-200 shadow-xs">
              <span className="text-[11px] font-bold text-amber-900 uppercase tracking-wider">
                Signup Queue
              </span>
              <p className="font-serif text-3xl font-bold text-amber-700 mt-2">
                {pendingApprovals.length}
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs">
              <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider">
                Published
              </span>
              <p className="font-serif text-3xl font-bold text-emerald-800 mt-2">
                {metrics.publishedProfiles}
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs">
              <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider">
                Drafts
              </span>
              <p className="font-serif text-3xl font-bold text-amber-700 mt-2">
                {metrics.pendingProfiles}
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs">
              <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider">
                Pending Reports
              </span>
              <p className="font-serif text-3xl font-bold text-red-700 mt-2">
                {metrics.pendingReports}
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs">
              <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider">
                Active Plans
              </span>
              <p className="font-serif text-3xl font-bold text-emerald-950 mt-2">
                {metrics.activeSubscriptions}
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs">
              <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider">
                Suspended
              </span>
              <p className="font-serif text-3xl font-bold text-stone-600 mt-2">
                {metrics.suspendedUsers}
              </p>
            </div>
          </div>

          {/* Quick Recent Activity preview */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-xs space-y-4">
              <h3 className="font-serif font-bold text-base text-emerald-950">
                Recent Inquiries Desk
              </h3>
              <div className="space-y-3">
                {inquiries.slice(0, 4).map((inq) => (
                  <div key={inq.id} className="p-3 bg-stone-50 rounded-xl text-xs space-y-1">
                    <div className="flex justify-between font-bold text-stone-800">
                      <span>{inq.name}</span>
                      <span className="text-[10px] text-amber-800 font-normal">{inq.subject}</span>
                    </div>
                    <p className="text-stone-600 line-clamp-1">{inq.message}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-xs space-y-4">
              <h3 className="font-serif font-bold text-base text-emerald-950">
                Platform Subscription Tiers
              </h3>
              <div className="space-y-2.5">
                {plans.map((p) => (
                  <div key={p.id} className="flex items-center justify-between p-3 bg-stone-50 rounded-xl text-xs">
                    <div>
                      <p className="font-bold text-emerald-950">{p.name}</p>
                      <p className="text-stone-500 text-[10px]">{p.durationMonths} Months Duration</p>
                    </div>
                    <span className="font-bold text-amber-700">
                      {p.price === 0 ? "Free" : `₹${p.price.toLocaleString("en-IN")}`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SIGNUP APPROVAL QUEUE TAB */}
      {activeTab === "approvals" && (
        <div className="bg-white rounded-3xl border border-stone-200 shadow-xs p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="font-serif font-bold text-lg text-emerald-950">
                New Member Signup Verification Queue
              </h3>
              <p className="text-xs text-stone-500">
                Verify applicant credentials before enabling platform sign-in and discovery visibility.
              </p>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 self-start sm:self-auto">
              {pendingApprovals.length} Pending
            </span>
          </div>

          {pendingApprovals.length === 0 ? (
            <div className="p-12 text-center bg-[#FAF7F0] rounded-2xl border border-stone-200 space-y-2">
              <CheckCircle className="w-8 h-8 text-emerald-700 mx-auto" />
              <p className="font-serif font-bold text-base text-emerald-950">
                All Signups Verified
              </p>
              <p className="text-xs text-stone-500">
                There are currently no pending registrations awaiting approval.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {pendingApprovals.map((applicant) => (
                <div
                  key={applicant.id}
                  className="p-5 rounded-2xl border border-amber-200/80 bg-[#FAF7F0] flex flex-col lg:flex-row lg:items-center justify-between gap-4 kv-animate-fade-up"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-serif font-bold text-lg text-emerald-950">
                        {applicant.fullName}
                      </span>
                      <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                        {applicant.gender}
                      </span>
                      <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-full bg-emerald-100 text-emerald-900">
                        Created By: {applicant.profile?.profileCreatedBy || "SELF"}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-stone-600">
                      <span className="inline-flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5 text-emerald-800" />
                        {applicant.email}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 text-emerald-800" />
                        {applicant.countryCode} {applicant.phone || "Not supplied"}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Globe className="w-3.5 h-3.5 text-emerald-800" />
                        {applicant.currentCountry}
                      </span>
                      <span>
                        DOB: {new Date(applicant.dateOfBirth).toLocaleDateString()} • Applied{" "}
                        {new Date(applicant.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      disabled={loadingAction === applicant.id}
                      onClick={() => {
                        setRejectModalUser(applicant);
                        setRejectionReason("");
                      }}
                      className="px-4 py-2 rounded-xl text-xs font-bold text-red-700 bg-white border border-red-200 hover:bg-red-50 flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <XCircle className="w-4 h-4" />
                      Reject
                    </button>
                    <button
                      type="button"
                      disabled={loadingAction === applicant.id}
                      onClick={() => handleSignupApproval(applicant.id, true)}
                      className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-[#0A2A1E] hover:bg-[#144634] flex items-center gap-1.5 shadow-xs disabled:opacity-50"
                    >
                      <UserCheck className="w-4 h-4 text-amber-300" />
                      {loadingAction === applicant.id ? "Processing..." : "Verify & Approve"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* USERS DIRECTORY TAB */}
      {activeTab === "users" && (
        <div className="bg-white rounded-3xl border border-stone-200 shadow-xs overflow-hidden space-y-5 p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h3 className="font-serif font-bold text-lg text-emerald-950">
                Registered Kashmiri Accounts
              </h3>
              <p className="text-xs text-stone-500">
                Inspect full member profiles, edit account records, manage status, and audit account retention.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search name, email, mobile, district..."
                  value={userSearch}
                  onChange={(e) => {
                    setUserSearch(e.target.value);
                    setUserPage(1);
                  }}
                  className="w-full pl-9 pr-3 py-2 bg-stone-50 border border-stone-300 rounded-xl text-xs focus:ring-2 focus:ring-emerald-800 outline-hidden"
                />
              </div>

              <select
                aria-label="Filter by account status"
                value={userStatusFilter}
                onChange={(e) => {
                  setUserStatusFilter(e.target.value);
                  setUserPage(1);
                }}
                className="px-3 py-2 bg-stone-50 border border-stone-300 rounded-xl text-xs font-medium text-stone-700"
              >
                <option value="ALL">All Statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="PENDING_APPROVAL">Pending Approval</option>
                <option value="SUSPENDED">Suspended</option>
                <option value="REJECTED">Rejected</option>
                <option value="DEACTIVATED">Deactivated</option>
                <option value="DELETION_REQUESTED">Deleted / Archived</option>
              </select>

              <select
                aria-label="Filter by verification status"
                value={userVerificationFilter}
                onChange={(e) => {
                  setUserVerificationFilter(e.target.value);
                  setUserPage(1);
                }}
                className="px-3 py-2 bg-stone-50 border border-stone-300 rounded-xl text-xs font-medium text-stone-700"
              >
                <option value="ALL">All Verification</option>
                <option value="VERIFIED">Verified Only</option>
                <option value="UNVERIFIED">Unverified Only</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF8F5] text-stone-600 uppercase tracking-wider text-[10px] border-y border-stone-200">
                <tr>
                  <th className="p-3">Member &amp; Photo</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">District</th>
                  <th className="p-3">Verification</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {paginatedUsers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-stone-500">
                      No matching registered users found for your current search/filter criteria.
                    </td>
                  </tr>
                ) : (
                  paginatedUsers.map((u) => {
                    const primaryPhotoUrl = u.profile?.photos?.[0]?.url || null;
                    const initials = u.fullName
                      .split(" ")
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((part: string) => part[0]?.toUpperCase())
                      .join("");

                    return (
                      <tr key={u.id} className="hover:bg-stone-50/80">
                        <td className="p-3">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full overflow-hidden border border-amber-300/70 bg-emerald-950 text-amber-300 flex items-center justify-center text-[11px] font-bold shrink-0">
                              {primaryPhotoUrl ? (
                                <img
                                  src={primaryPhotoUrl}
                                  alt={u.fullName}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <span>{initials || "KV"}</span>
                              )}
                            </div>
                            <div>
                              <p className="font-bold text-emerald-950">{u.fullName}</p>
                              <p className="text-stone-500 text-[11px]">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-stone-100 text-stone-700">
                            {u.role}
                          </span>
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              u.status === "ACTIVE"
                                ? "bg-emerald-100 text-emerald-900"
                                : u.status === "SUSPENDED" ||
                                  u.status === "REJECTED" ||
                                  u.status === "DELETION_REQUESTED"
                                ? "bg-red-100 text-red-900"
                                : "bg-amber-100 text-amber-900"
                            }`}
                          >
                            {u.status}
                          </span>
                        </td>
                        <td className="p-3 text-stone-700">
                          {u.profile?.district || "Not set"}
                        </td>
                        <td className="p-3">
                          {u.profile?.isVerified ? (
                            <span className="text-emerald-800 font-bold flex items-center gap-1">
                              <CheckCircle className="w-3.5 h-3.5" /> Verified
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={loadingAction === u.id || !u.profile}
                              onClick={() => handleVerifyProfile(u.id)}
                              className="px-2 py-1 text-[10px] font-bold text-amber-900 bg-amber-50 hover:bg-amber-100 rounded-lg border border-amber-200 disabled:opacity-40"
                            >
                              Verify Badge
                            </button>
                          )}
                        </td>
                        <td className="p-3 text-right">
                          <button
                            type="button"
                            aria-haspopup="menu"
                            aria-expanded={actionMenuState?.user.id === u.id}
                            aria-label={`Manage ${u.email}`}
                            onClick={(e) => openRowActionMenu(e, u)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-emerald-900 hover:text-amber-200 text-emerald-950 font-bold text-[11px] border border-stone-200 transition-colors cursor-pointer"
                          >
                            <span>Actions</span>
                            <ChevronDown className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          <div className="pt-3 border-t border-stone-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-600">
            <span>
              Showing{" "}
              <strong>
                {filteredUsers.length === 0 ? 0 : (safeUserPage - 1) * USERS_PAGE_SIZE + 1}
              </strong>
              –
              <strong>
                {Math.min(safeUserPage * USERS_PAGE_SIZE, filteredUsers.length)}
              </strong>{" "}
              of <strong>{filteredUsers.length}</strong> registered user
              {filteredUsers.length === 1 ? "" : "s"}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safeUserPage <= 1}
                onClick={() => setUserPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 font-bold inline-flex items-center gap-1 disabled:opacity-40"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Previous
              </button>
              <span className="font-semibold text-emerald-950 px-2">
                Page {safeUserPage} of {totalUserPages}
              </span>
              <button
                type="button"
                disabled={safeUserPage >= totalUserPages}
                onClick={() => setUserPage((p) => Math.min(totalUserPages, p + 1))}
                className="px-3 py-1.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 font-bold inline-flex items-center gap-1 disabled:opacity-40"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Floating Actions Menu */}
          {actionMenuState && (
            <div
              ref={actionMenuRef}
              role="menu"
              style={{ top: actionMenuState.top, left: actionMenuState.left }}
              className="fixed z-50 w-48 bg-white border border-stone-300 rounded-2xl shadow-xl py-1.5 text-xs"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  const target = actionMenuState.user;
                  setActionMenuState(null);
                  setViewDetailUserId(target.id);
                }}
                className="w-full px-3.5 py-2 text-left hover:bg-stone-50 font-semibold text-emerald-950 flex items-center gap-2 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-amber-600" />
                View Details
              </button>

              <button
                type="button"
                role="menuitem"
                disabled={
                  actionMenuState.user.role === "SUPER_ADMIN" &&
                  adminRole !== "SUPER_ADMIN"
                }
                onClick={() => {
                  const target = actionMenuState.user;
                  setActionMenuState(null);
                  setEditUserId(target.id);
                }}
                className="w-full px-3.5 py-2 text-left hover:bg-stone-50 font-semibold text-emerald-950 flex items-center gap-2 disabled:opacity-40 cursor-pointer"
              >
                <Edit className="w-3.5 h-3.5 text-emerald-800" />
                Edit User
              </button>

              {adminRole === "SUPER_ADMIN" && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    const target = actionMenuState.user;
                    setActionMenuState(null);
                    setPreselectedCreditUser({
                      id: target.id,
                      fullName: target.fullName,
                      email: target.email,
                      countryCode: target.countryCode || "+91",
                      phone: target.phone || null,
                      role: target.role,
                      status: target.status,
                      profileCreditsAvailable: target.profileCreditsAvailable ?? 0,
                      profileCreditsPurchased: target.profileCreditsPurchased ?? 0,
                    });
                    setActiveTab("credits");
                  }}
                  className="w-full px-3.5 py-2 text-left hover:bg-amber-50 font-semibold text-amber-900 flex items-center gap-2 cursor-pointer"
                >
                  <Coins className="w-3.5 h-3.5 text-amber-600" />
                  Send Free Credits
                </button>
              )}

              {actionMenuState.user.status === "PENDING_APPROVAL" ? (
                <button
                  type="button"
                  role="menuitem"
                  disabled={loadingAction === actionMenuState.user.id}
                  onClick={() => {
                    const target = actionMenuState.user;
                    setActionMenuState(null);
                    handleSignupApproval(target.id, true);
                  }}
                  className="w-full px-3.5 py-2 text-left hover:bg-emerald-50 font-semibold text-emerald-800 flex items-center gap-2 cursor-pointer"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  Approve Signup
                </button>
              ) : actionMenuState.user.status === "ACTIVE" ? (
                <button
                  type="button"
                  role="menuitem"
                  disabled={
                    loadingAction === actionMenuState.user.id ||
                    actionMenuState.user.role === "SUPER_ADMIN" ||
                    actionMenuState.user.id === currentAdminId
                  }
                  onClick={() => {
                    const target = actionMenuState.user;
                    setActionMenuState(null);
                    handleUserStatusChange(target.id, "SUSPENDED");
                  }}
                  className="w-full px-3.5 py-2 text-left hover:bg-amber-50 font-semibold text-amber-900 flex items-center gap-2 disabled:opacity-40 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  Suspend
                </button>
              ) : (
                <button
                  type="button"
                  role="menuitem"
                  disabled={loadingAction === actionMenuState.user.id}
                  onClick={() => {
                    const target = actionMenuState.user;
                    setActionMenuState(null);
                    handleUserStatusChange(target.id, "ACTIVE");
                  }}
                  className="w-full px-3.5 py-2 text-left hover:bg-emerald-50 font-semibold text-emerald-800 flex items-center gap-2 cursor-pointer"
                >
                  <CheckCircle className="w-3.5 h-3.5" />
                  Reactivate
                </button>
              )}

              <div className="my-1 border-t border-stone-100" />

              <button
                type="button"
                role="menuitem"
                disabled={
                  actionMenuState.user.role === "SUPER_ADMIN" ||
                  actionMenuState.user.id === currentAdminId ||
                  ((actionMenuState.user.role === "ADMIN" ||
                    actionMenuState.user.role === "MODERATOR") &&
                    adminRole !== "SUPER_ADMIN")
                }
                onClick={() => {
                  const target = actionMenuState.user;
                  setActionMenuState(null);
                  setDeleteModalUser(target);
                }}
                className="w-full px-3.5 py-2 text-left hover:bg-red-50 font-semibold text-red-700 flex items-center gap-2 disabled:opacity-40 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Account
              </button>
            </div>
          )}
        </div>
      )}

      {viewDetailUserId && (
        <AdminUserDetailsModal
          userId={viewDetailUserId}
          onClose={() => setViewDetailUserId(null)}
          onOpenEdit={(detail) => {
            setViewDetailUserId(null);
            setEditUserId(detail.id);
          }}
        />
      )}

      {editUserId && (
        <AdminEditUserModal
          userId={editUserId}
          onClose={() => setEditUserId(null)}
          onSaved={handleUserEditedSync}
        />
      )}

      {deleteModalUser && (
        <AdminDeleteUserModal
          user={deleteModalUser}
          onClose={() => setDeleteModalUser(null)}
          onDeleted={handleUserDeletedSync}
        />
      )}

      {/* PROFILE MODERATION DESK TAB */}
      {activeTab === "moderation" && (
        <div className="bg-white rounded-3xl border border-stone-200 shadow-xs p-6 space-y-6">
          <div>
            <h3 className="font-serif font-bold text-lg text-emerald-950">
              Profile Review Desk
            </h3>
            <p className="text-xs text-stone-500">
              Approve, reject, or request changes on member profiles
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {users.map((u) => {
              if (!u.profile) return null;
              return (
                <div
                  key={u.id}
                  className="p-5 rounded-2xl border border-stone-200 bg-[#FAF8F5] space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="font-serif font-bold text-base text-emerald-950">
                        {u.fullName}
                      </h4>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-stone-200 text-stone-800">
                        {u.profile.profileStatus}
                      </span>
                    </div>
                    <p className="text-xs text-stone-600">
                      {u.profile.district}, Kashmir • {u.profile.highestEducation} • {u.profile.profession}
                    </p>
                    <p className="text-xs text-stone-700 italic bg-white p-2.5 rounded-xl border border-stone-200">
                      &ldquo;{u.profile.headline || u.profile.bio}&rdquo;
                    </p>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-200">
                    <button
                      type="button"
                      disabled={loadingAction === u.profile.id}
                      onClick={() => handleModeration(u.profile.id, "REJECTED")}
                      className="px-3 py-1.5 text-xs font-bold text-red-700 bg-red-50 hover:bg-red-100 rounded-xl border border-red-200"
                    >
                      Reject Profile
                    </button>
                    <button
                      type="button"
                      disabled={loadingAction === u.profile.id}
                      onClick={() => handleModeration(u.profile.id, "PUBLISHED")}
                      className="px-4 py-1.5 text-xs font-bold text-white bg-[#0F382A] hover:bg-[#164E3A] rounded-xl shadow-xs"
                    >
                      Approve & Publish
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* REPORTS TAB */}
      {activeTab === "reports" && (
        <div className="bg-white rounded-3xl border border-stone-200 shadow-xs p-6 space-y-6">
          <div>
            <h3 className="font-serif font-bold text-lg text-emerald-950">
              Safety & Abuse Reports
            </h3>
            <p className="text-xs text-stone-500">
              Investigate member complaints and enforce community standards
            </p>
          </div>

          {reports.length === 0 ? (
            <div className="p-12 text-center text-xs text-stone-500">
              No reports filed yet. The community is operating peacefully.
            </div>
          ) : (
            <div className="space-y-4">
              {reports.map((r) => (
                <div
                  key={r.id}
                  className="p-5 rounded-2xl border border-stone-200 bg-[#FAF8F5] flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-red-900">
                        Reason: {r.reason}
                      </span>
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-stone-200 text-stone-700">
                        Status: {r.status}
                      </span>
                    </div>
                    <p className="text-xs text-stone-600">
                      Filed by: <strong>{r.reporter?.fullName}</strong> ({r.reporter?.email})
                    </p>
                    {r.reportedUser && (
                      <p className="text-xs text-stone-600">
                        Reported User: <strong>{r.reportedUser?.fullName}</strong> ({r.reportedUser?.email})
                      </p>
                    )}
                    {r.adminNotes && (
                      <p className="text-[11px] text-emerald-900 italic">
                        Admin Note: {r.adminNotes}
                      </p>
                    )}
                  </div>

                  {r.status === "PENDING" && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleReportAction(r.id, "DISMISSED")}
                        className="px-3 py-1.5 text-xs font-bold text-stone-600 bg-stone-100 hover:bg-stone-200 rounded-xl"
                      >
                        Dismiss
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReportAction(r.id, "RESOLVED")}
                        className="px-4 py-1.5 text-xs font-bold text-white bg-red-700 hover:bg-red-800 rounded-xl shadow-xs"
                      >
                        Resolve & Escalate
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* INQUIRIES TAB */}
      {activeTab === "inquiries" && (
        <div className="bg-white rounded-3xl border border-stone-200 shadow-xs p-6 space-y-4">
          <h3 className="font-serif font-bold text-lg text-emerald-950">
            Contact &amp; Support Inquiries Desk
          </h3>
          <div className="space-y-3">
            {inquiries.map((inq) => (
              <div
                key={inq.id}
                className="p-4 bg-[#FAF8F5] rounded-2xl border border-stone-200 text-xs space-y-2"
              >
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-emerald-950 text-sm">
                      {inq.name} ({inq.email})
                    </p>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        inq.status === "RESOLVED"
                          ? "bg-emerald-100 text-emerald-900"
                          : inq.status === "IN_PROGRESS"
                          ? "bg-amber-100 text-amber-900"
                          : "bg-stone-200 text-stone-700"
                      }`}
                    >
                      {inq.status}
                    </span>
                  </div>
                  <span className="text-[10px] text-stone-400">
                    {new Date(inq.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-amber-800 font-semibold">{inq.subject}</p>
                <p className="text-stone-700 leading-relaxed">{inq.message}</p>
                {inq.phone && <p className="text-stone-500 text-[11px]">Phone: {inq.phone}</p>}
                {inq.status !== "RESOLVED" && (
                  <div className="flex items-center gap-2 pt-1">
                    {inq.status === "NEW" && (
                      <button
                        type="button"
                        disabled={loadingAction === inq.id}
                        onClick={() => handleInquiryStatus(inq.id, "IN_PROGRESS")}
                        className="px-3 py-1.5 rounded-xl font-bold text-[11px] bg-amber-100 text-amber-900 hover:bg-amber-200"
                      >
                        Mark In Progress
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={loadingAction === inq.id}
                      onClick={() => handleInquiryStatus(inq.id, "RESOLVED")}
                      className="px-3 py-1.5 rounded-xl font-bold text-[11px] bg-emerald-800 text-white hover:bg-emerald-900"
                    >
                      Resolve Inquiry
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Reject Signup Modal */}
      {rejectModalUser && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 border border-red-200 shadow-2xl kv-animate-scale">
            <h3 className="font-serif text-lg font-bold text-red-950">
              Decline Signup — {rejectModalUser.fullName}
            </h3>
            <p className="text-xs text-stone-600">
              Optionally provide a reason for declining this application. The applicant account will remain
              disabled from sign-in.
            </p>
            <textarea
              rows={3}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Unable to verify applicant contact information..."
              className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-xs outline-hidden"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectModalUser(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-stone-600 bg-stone-100 hover:bg-stone-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={loadingAction === rejectModalUser.id}
                onClick={() =>
                  handleSignupApproval(rejectModalUser.id, false, rejectionReason)
                }
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-red-700 hover:bg-red-800"
              >
                {loadingAction === rejectModalUser.id ? "Declining..." : "Confirm Reject"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PAYMENT VERIFICATIONS TAB */}
      {activeTab === "payments" && (
        <div className="bg-white rounded-3xl border border-stone-200 shadow-xs p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-100 pb-4">
            <div>
              <h3 className="font-serif font-bold text-xl text-emerald-950">
                Profile Access Package Payment Verifications
              </h3>
              <p className="text-xs text-stone-500">
                Verify PhonePe QR and Bank Transfer screenshots before allocating profile unlock credits.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold">
                {pendingPackagePayments.length} Pending
              </span>
              <span className="px-3 py-1 rounded-full bg-stone-100 text-stone-700 text-xs font-bold">
                {packagePayments.length} Total
              </span>
            </div>
          </div>

          {packagePayments.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <CreditCard className="w-10 h-10 text-stone-300 mx-auto" />
              <p className="font-serif font-bold text-emerald-950">No Package Payments Submitted Yet</p>
              <p className="text-xs text-stone-500">
                Package credit purchases (₹89 / ₹499 / ₹799) submitted via PhonePe QR or Bank Transfer will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {packagePayments.map((payment) => (
                <div
                  key={payment.id}
                  className="p-5 rounded-2xl border border-stone-200 bg-[#FAF7F0]/70 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                >
                  <div className="space-y-3 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          payment.status === "PENDING_VERIFICATION"
                            ? "bg-amber-100 text-amber-900 border border-amber-300"
                            : payment.status === "APPROVED"
                              ? "bg-emerald-100 text-emerald-900 border border-emerald-300"
                              : "bg-red-100 text-red-900 border border-red-300"
                        }`}
                      >
                        {PACKAGE_PURCHASE_STATUS_LABELS[
                          payment.status as PackagePurchaseStatusValue
                        ] || payment.status}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-950 text-amber-300 text-xs font-bold">
                        {payment.packageName} &middot; ₹{payment.amount} &middot; {payment.creditsRequested} Credit
                        {payment.creditsRequested === 1 ? "" : "s"}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-white border border-stone-300 text-emerald-950 text-xs font-bold">
                        {PAYMENT_METHOD_LABELS[payment.paymentMethod as PaymentMethodValue] ||
                          payment.paymentMethod}
                      </span>
                      <span className="text-xs text-stone-500">
                        Submitted: {new Date(payment.createdAt).toLocaleString()}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs pt-1">
                      <div>
                        <p className="text-stone-500 uppercase tracking-wider text-[10px] font-bold">
                          User Name &amp; Email
                        </p>
                        <p className="font-bold text-emerald-950 text-sm">
                          {payment.user?.fullName}
                        </p>
                        <p className="text-stone-500 break-all">{payment.user?.email}</p>
                      </div>

                      <div>
                        <p className="text-stone-500 uppercase tracking-wider text-[10px] font-bold">
                          Package &amp; Credits
                        </p>
                        <p className="font-bold text-emerald-950 text-sm">
                          {payment.packageName}
                        </p>
                        <p className="text-stone-600">
                          ₹{payment.amount} &middot;{" "}
                          <strong>{payment.creditsRequested} Profile Credit{payment.creditsRequested === 1 ? "" : "s"}</strong>
                        </p>
                      </div>

                      <div>
                        <p className="text-stone-500 uppercase tracking-wider text-[10px] font-bold">
                          Payment Method &amp; Recipient
                        </p>
                        <p className="font-bold text-emerald-950 text-sm">
                          {PAYMENT_METHOD_LABELS[payment.paymentMethod as PaymentMethodValue] ||
                            payment.paymentMethod}
                        </p>
                        <p className="text-stone-600">
                          Recipient: <strong>{payment.recipientName}</strong>
                        </p>
                      </div>

                      <div>
                        <p className="text-stone-500 uppercase tracking-wider text-[10px] font-bold">
                          UTR / Transaction Reference
                        </p>
                        <p className="font-mono font-bold text-emerald-950 text-sm">
                          {payment.transactionReference}
                        </p>
                        {payment.bankName && (
                          <p className="text-stone-500">
                            {payment.bankName} ({payment.accountNumber})
                          </p>
                        )}
                      </div>
                    </div>

                    {payment.reviewedAt && (
                      <div className="text-xs text-stone-600 bg-white px-3 py-2 rounded-xl border border-stone-200 inline-flex flex-wrap items-center gap-2">
                        <span>
                          Admin Decision by{" "}
                          <strong>{payment.reviewedBy?.fullName || "Administrator"}</strong> on{" "}
                          {new Date(payment.reviewedAt).toLocaleString()}
                        </span>
                        {payment.creditsAllocated && (
                          <span className="text-emerald-800 font-bold">
                            (+{payment.creditsRequested} credits allocated)
                          </span>
                        )}
                        {payment.rejectionReason && (
                          <span className="text-red-700 font-semibold">
                            — Reason: {payment.rejectionReason}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => setPreviewScreenshotPayment(payment)}
                      className="px-3.5 py-2 rounded-xl bg-white border border-stone-300 text-xs font-bold text-emerald-950 hover:bg-stone-50 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-amber-700" />
                      View Screenshot
                    </button>

                    {payment.status === "PENDING_VERIFICATION" && (
                      <>
                        <button
                          type="button"
                          disabled={loadingAction === payment.id}
                          onClick={() => handlePaymentReview(payment.id, "APPROVED")}
                          className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          Approve Payment
                        </button>
                        <button
                          type="button"
                          disabled={loadingAction === payment.id}
                          onClick={() => {
                            setRejectModalPayment(payment);
                            setPaymentRejectionReason("");
                          }}
                          className="px-4 py-2 rounded-xl bg-red-700 hover:bg-red-800 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Reject Payment
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Payment Rejection Modal */}
      {rejectModalPayment && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 border border-red-200 shadow-2xl kv-animate-scale">
            <h3 className="font-serif text-lg font-bold text-red-950">
              Reject Payment — {rejectModalPayment.user?.fullName}
            </h3>
            <p className="text-xs text-stone-600">
              Provide a clear reason so the user can submit corrected transaction details for{" "}
              <strong>{rejectModalPayment.packageName}</strong> (UTR{" "}
              <strong className="font-mono">{rejectModalPayment.transactionReference}</strong>).
            </p>
            <textarea
              rows={3}
              required
              value={paymentRejectionReason}
              onChange={(e) => setPaymentRejectionReason(e.target.value)}
              placeholder="e.g. UTR not reflected or screenshot cropped..."
              className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-xs outline-hidden"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectModalPayment(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-stone-600 bg-stone-100 hover:bg-stone-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  loadingAction === rejectModalPayment.id ||
                  paymentRejectionReason.trim().length < 3
                }
                onClick={() =>
                  handlePaymentReview(
                    rejectModalPayment.id,
                    "REJECTED",
                    paymentRejectionReason
                  )
                }
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-red-700 hover:bg-red-800 disabled:opacity-50"
              >
                {loadingAction === rejectModalPayment.id
                  ? "Rejecting..."
                  : "Confirm Reject Payment"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payment Screenshot Preview Modal */}
      {previewScreenshotPayment && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 space-y-4 border border-stone-200 shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div>
                <h3 className="font-serif text-lg font-bold text-emerald-950">
                  Payment Receipt Screenshot
                </h3>
                <p className="text-xs text-stone-500">
                  {previewScreenshotPayment.packageName} &middot; ₹{previewScreenshotPayment.amount} &middot;{" "}
                  {PAYMENT_METHOD_LABELS[
                    previewScreenshotPayment.paymentMethod as PaymentMethodValue
                  ] || previewScreenshotPayment.paymentMethod}{" "}
                  ({previewScreenshotPayment.recipientName}) &middot; UTR:{" "}
                  <span className="font-mono font-bold">
                    {previewScreenshotPayment.transactionReference}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewScreenshotPayment(null)}
                className="px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-xs font-bold text-stone-700 cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="max-h-[70vh] overflow-auto rounded-2xl bg-stone-100 border border-stone-200 flex items-center justify-center p-2">
              <img
                src={previewScreenshotPayment.screenshotUrl}
                alt={`Payment screenshot for UTR ${previewScreenshotPayment.transactionReference}`}
                className="max-w-full max-h-[64vh] object-contain rounded-xl"
              />
            </div>
          </div>
        </div>
      )}

      {/* AUDIT LOGS TAB */}
      {activeTab === "audit" && (
        <div className="bg-white rounded-3xl border border-stone-200 shadow-xs p-6 space-y-4">
          <h3 className="font-serif font-bold text-lg text-emerald-950">
            Administrative Audit Trail
          </h3>
          <div className="space-y-2">
            {initialAuditLogs.map((log) => (
              <div key={log.id} className="p-3 bg-stone-50 rounded-xl border border-stone-200 text-xs flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
                <div>
                  <p className="font-bold text-emerald-950">{log.action}</p>
                  <p className="text-stone-600 text-[11px]">{log.details}</p>
                </div>
                <span className="text-[10px] text-stone-400 shrink-0">
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Non-blocking Profile Moderation Rejection Modal */}
      {moderationPromptTarget && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 border border-stone-200 shadow-2xl">
            <h3 className="font-serif text-lg font-bold text-emerald-950">
              Reject Profile Listing
            </h3>
            <p className="text-xs text-stone-600">
              Provide a brief reason for rejecting this profile submission.
            </p>
            <textarea
              rows={3}
              value={moderationReasonInput}
              onChange={(e) => setModerationReasonInput(e.target.value)}
              className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-xs focus:ring-2 focus:ring-emerald-800 outline-hidden"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModerationPromptTarget(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-stone-600 bg-stone-100 hover:bg-stone-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={loadingAction === moderationPromptTarget.profileId}
                onClick={() =>
                  handleModeration(
                    moderationPromptTarget.profileId,
                    "REJECTED",
                    moderationReasonInput
                  )
                }
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-red-700 hover:bg-red-800 disabled:opacity-50"
              >
                {loadingAction === moderationPromptTarget.profileId
                  ? "Submitting..."
                  : "Confirm Reject"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUPER ADMIN SEND CREDITS TAB */}
      {activeTab === "credits" && adminRole === "SUPER_ADMIN" && (
        <AdminCreditsPanel
          key={preselectedCreditUser?.id || "default"}
          initialSelectedUser={preselectedCreditUser}
          onCustomerBalanceUpdated={(userId, available, purchased) => {
            setUsers((prev) =>
              prev.map((u) =>
                u.id === userId
                  ? {
                      ...u,
                      profileCreditsAvailable: available,
                      profileCreditsPurchased: purchased,
                    }
                  : u
              )
            );
          }}
        />
      )}

      {/* Non-blocking Report Resolution Modal */}
      {reportPromptTarget && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 border border-stone-200 shadow-2xl">
            <h3 className="font-serif text-lg font-bold text-emerald-950">
              {reportPromptTarget.status === "RESOLVED"
                ? "Resolve Member Report"
                : "Dismiss Member Report"}
            </h3>
            <p className="text-xs text-stone-600">
              Record concise internal review notes for the audit log.
            </p>
            <textarea
              rows={3}
              value={reportNotesInput}
              onChange={(e) => setReportNotesInput(e.target.value)}
              className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-xs focus:ring-2 focus:ring-emerald-800 outline-hidden"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportPromptTarget(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-stone-600 bg-stone-100 hover:bg-stone-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={loadingAction === reportPromptTarget.reportId}
                onClick={() =>
                  handleReportAction(
                    reportPromptTarget.reportId,
                    reportPromptTarget.status,
                    reportNotesInput
                  )
                }
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#0F382A] hover:bg-[#164E3A] disabled:opacity-50"
              >
                {loadingAction === reportPromptTarget.reportId
                  ? "Saving..."
                  : `Confirm ${reportPromptTarget.status}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
