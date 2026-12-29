"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { apiClient } from "@frontend/lib/api-client";
import {
  CheckCircle2,
  Coins,
  History,
  Search,
  Send,
  ShieldCheck,
  User,
  X,
} from "lucide-react";

interface CustomerCreditRow {
  id: string;
  fullName: string;
  email: string;
  countryCode: string;
  phone: string | null;
  role: string;
  status: string;
  profileCreditsAvailable: number;
  profileCreditsPurchased: number;
}

interface CreditTransactionRow {
  id: string;
  userId: string;
  entryType: string;
  delta: number;
  balanceAfter: number;
  description: string;
  createdAt: string | Date;
  user: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
    countryCode: string;
  };
  createdByAdmin: {
    id: string;
    fullName: string;
    email: string;
  } | null;
}

const FREE_CREDIT_REASON_PRESETS = [
  "Welcome Bonus",
  "Promotion",
  "Customer Support",
  "Special Gift",
] as const;

function generateIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `grant_${crypto.randomUUID()}`;
  }
  return `grant_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

export function AdminCreditsPanel({
  initialSelectedUser = null,
  onCustomerBalanceUpdated,
}: {
  initialSelectedUser?: CustomerCreditRow | null;
  onCustomerBalanceUpdated?: (
    userId: string,
    available: number,
    purchased: number
  ) => void;
}) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [customers, setCustomers] = useState<CustomerCreditRow[]>([]);
  const [transactions, setTransactions] = useState<CreditTransactionRow[]>([]);
  const [selectedUser, setSelectedUser] = useState<CustomerCreditRow | null>(
    initialSelectedUser
  );
  const [creditsInput, setCreditsInput] = useState("1");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmKey, setConfirmKey] = useState("");
  const [sending, setSending] = useState(false);
  const sendLockRef = useRef(false);

  const loadCreditsData = useCallback(async (searchTerm: string) => {
    setLoading(true);
    setError("");
    const encoded = encodeURIComponent(searchTerm.trim());
    const url = encoded ? `/api/admin/credits?q=${encoded}` : "/api/admin/credits";
    const res = await apiClient.get<{
      customers: CustomerCreditRow[];
      transactions: CreditTransactionRow[];
    }>(url, { toastError: false });

    if (res.ok && res.data) {
      setCustomers(res.data.customers || []);
      setTransactions(res.data.transactions || []);
      setSelectedUser((prev) => {
        if (!prev) return null;
        return res.data!.customers.find((c) => c.id === prev.id) || prev;
      });
    } else {
      setError(res.error || "Unable to load credit management data.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadCreditsData(query);
    }, query ? 250 : 0);
    return () => clearTimeout(timer);
  }, [query, loadCreditsData]);

  const parsedCredits = Number(creditsInput);
  const isValidCredits =
    Number.isInteger(parsedCredits) && parsedCredits >= 1 && parsedCredits <= 1000;
  const projectedBalance = selectedUser
    ? selectedUser.profileCreditsAvailable + (isValidCredits ? parsedCredits : 0)
    : 0;

  const openConfirmation = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!selectedUser) {
      setError("Please search and select a customer first.");
      return;
    }
    if (!isValidCredits) {
      setError("Please enter a valid whole number of credits between 1 and 1,000.");
      return;
    }
    setConfirmKey(generateIdempotencyKey());
    setConfirmOpen(true);
  };

  const handleConfirmSend = async () => {
    if (!selectedUser || !isValidCredits || sendLockRef.current) return;
    sendLockRef.current = true;
    setSending(true);
    setError("");

    try {
      const res = await apiClient.post<{
        customer: CustomerCreditRow;
        transaction: CreditTransactionRow;
      }>("/api/admin/credits", {
        userId: selectedUser.id,
        credits: parsedCredits,
        reason: reason.trim() || undefined,
        idempotencyKey: confirmKey,
      });

      if (!res.ok || !res.data) {
        setError(res.error || "Unable to send credits. Please try again.");
        setConfirmOpen(false);
        return;
      }

      const updated = res.data.customer;
      setCustomers((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setSelectedUser(updated);
      setTransactions((prev) => [res.data!.transaction, ...prev]);
      onCustomerBalanceUpdated?.(
        updated.id,
        updated.profileCreditsAvailable,
        updated.profileCreditsPurchased
      );
      setReason("");
      setCreditsInput("1");
      setConfirmOpen(false);
    } finally {
      setSending(false);
      sendLockRef.current = false;
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-stone-200 shadow-xs p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-4">
          <div>
            <h2 className="font-serif text-2xl font-bold text-emerald-950 flex items-center gap-2">
              <Coins className="w-6 h-6 text-amber-600" />
              Send Free Credits
            </h2>
            <p className="text-xs text-stone-500 mt-1">
              No payment required • Recorded as ADMIN_FREE_CREDIT • Distinct from purchased credits
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-900 text-[11px] font-bold">
            <ShieldCheck className="w-3.5 h-3.5" />
            Super Admin Verified
          </span>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Customer Search & Selection */}
          <div className="space-y-3">
            <label
              htmlFor="admin-credit-search"
              className="block text-xs font-bold uppercase tracking-wider text-stone-600"
            >
              1. Search Customer (Name, Email, or Mobile)
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
              <input
                id="admin-credit-search"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by full name, email, or phone..."
                className="w-full pl-10 pr-3 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 focus:bg-white outline-hidden"
              />
            </div>

            <div className="max-h-72 overflow-y-auto border border-stone-200 rounded-2xl divide-y divide-stone-100 bg-stone-50/40">
              {loading ? (
                <div className="p-6 text-center text-xs text-stone-500">
                  Loading customers...
                </div>
              ) : customers.length === 0 ? (
                <div className="p-6 text-center text-xs text-stone-500">
                  No matching customers found.
                </div>
              ) : (
                customers.map((c) => {
                  const isSelected = selectedUser?.id === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setSelectedUser(c);
                        setError("");
                      }}
                      className={`w-full text-left p-3.5 flex items-center justify-between gap-3 transition-colors ${
                        isSelected
                          ? "bg-emerald-50 border-l-4 border-l-emerald-800"
                          : "hover:bg-white"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-emerald-950 truncate flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          {c.fullName}
                        </p>
                        <p className="text-[11px] text-stone-500 truncate">
                          {c.email}
                          {c.phone ? ` • ${c.countryCode || "+91"} ${c.phone}` : ""}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-950 text-[11px] font-bold">
                          {c.profileCreditsAvailable} cr
                        </span>
                        <p className="text-[10px] text-stone-400 mt-0.5">
                          Total: {c.profileCreditsPurchased}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Credit Transfer Form */}
          <form
            onSubmit={openConfirmation}
            className="bg-[#FAF8F5] p-5 sm:p-6 rounded-2xl border border-stone-200 space-y-4 flex flex-col justify-between"
          >
            <div className="space-y-4">
              <h3 className="font-serif font-bold text-base text-emerald-950">
                2. Credit Allocation Details
              </h3>

              {selectedUser ? (
                <div className="p-3.5 rounded-xl bg-white border border-emerald-200 space-y-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-emerald-950">{selectedUser.fullName}</span>
                    <button
                      type="button"
                      onClick={() => setSelectedUser(null)}
                      className="text-stone-400 hover:text-stone-700"
                      aria-label="Clear selected customer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-stone-500">
                    {selectedUser.email}
                    {selectedUser.phone
                      ? ` • ${selectedUser.countryCode || "+91"} ${selectedUser.phone}`
                      : ""}
                  </p>
                  <div className="pt-2 flex flex-wrap items-center gap-3 text-xs font-semibold">
                    <span className="text-stone-600">
                      Current: <strong className="text-emerald-950">{selectedUser.profileCreditsAvailable}</strong>
                    </span>
                    <span className="text-stone-400">→</span>
                    <span className="text-emerald-800">
                      New Balance: <strong>{projectedBalance}</strong>
                    </span>
                    <span className="text-[11px] font-normal text-stone-500">
                      (Paid Purchased: {selectedUser.profileCreditsPurchased})
                    </span>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950">
                  Select a customer from the list on the left to send credits.
                </div>
              )}

              <div>
                <label
                  htmlFor="admin-credit-amount"
                  className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5"
                >
                  Number of Credits *
                </label>
                <input
                  id="admin-credit-amount"
                  type="number"
                  min={1}
                  max={1000}
                  step={1}
                  required
                  value={creditsInput}
                  onChange={(e) => setCreditsInput(e.target.value)}
                  className="w-full p-2.5 bg-white border border-stone-300 rounded-xl text-sm font-semibold focus:ring-2 focus:ring-emerald-800 outline-hidden"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-credit-reason"
                  className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5"
                >
                  Reason (Optional)
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {FREE_CREDIT_REASON_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setReason(preset)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                        reason === preset
                          ? "bg-emerald-900 text-amber-200 border-emerald-900"
                          : "bg-white text-stone-700 border-stone-300 hover:border-emerald-700"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <input
                  id="admin-credit-reason"
                  type="text"
                  maxLength={240}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Welcome Bonus, Promotion, Customer Support, or custom note"
                  className="w-full p-2.5 bg-white border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 outline-hidden"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={!selectedUser || !isValidCredits || sending}
              className="w-full py-3 px-4 rounded-xl bg-[#0F382A] hover:bg-[#164E3A] text-amber-200 font-bold text-sm disabled:opacity-50 transition-colors flex items-center justify-center gap-2 shadow-sm"
            >
              <Send className="w-4 h-4" />
              Review &amp; Send Free Credits
            </button>
          </form>
        </div>
      </div>

      {/* Permanent Credit Transaction History */}
      <div className="bg-white rounded-3xl border border-stone-200 shadow-xs overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-stone-100 flex items-center gap-2">
          <History className="w-5 h-5 text-amber-600" />
          <h3 className="font-serif text-lg font-bold text-emerald-950">
            Permanent Credit Transaction History
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-stone-50 text-stone-600 uppercase tracking-wider border-b border-stone-200">
                <th className="py-3 px-4 font-bold">Date &amp; Time</th>
                <th className="py-3 px-4 font-bold">Customer</th>
                <th className="py-3 px-4 font-bold">Type</th>
                <th className="py-3 px-4 font-bold">Credits</th>
                <th className="py-3 px-4 font-bold">Balance After</th>
                <th className="py-3 px-4 font-bold">Reason / Description</th>
                <th className="py-3 px-4 font-bold">Issued By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-stone-500">
                    No credit transactions recorded yet.
                  </td>
                </tr>
              ) : (
                transactions.map((t) => {
                  const isFree = t.entryType === "ADMIN_FREE_CREDIT";
                  return (
                    <tr key={t.id} className="hover:bg-stone-50/70">
                      <td className="py-3 px-4 whitespace-nowrap text-stone-600">
                        {new Date(t.createdAt).toLocaleString()}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-emerald-950">{t.user.fullName}</p>
                        <p className="text-[11px] text-stone-500">{t.user.email}</p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            isFree
                              ? "bg-amber-100 text-amber-950 border border-amber-300"
                              : "bg-sky-50 text-sky-900 border border-sky-200"
                          }`}
                        >
                          {isFree ? "ADMIN_FREE_CREDIT" : "PURCHASE_CREDIT"}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-bold">
                          +{t.delta}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-bold text-emerald-950 whitespace-nowrap">
                        {t.balanceAfter}
                      </td>
                      <td className="py-3 px-4 text-stone-700 max-w-xs">
                        {t.description}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-stone-600">
                        {t.createdByAdmin ? t.createdByAdmin.fullName : "Payment Approval"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirmation Modal */}
      {confirmOpen && selectedUser && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 border border-stone-200 shadow-2xl space-y-5">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-serif text-xl font-bold text-emerald-950">
                  Confirm Free Credit Transfer
                </h4>
                <p className="text-xs text-stone-500 mt-0.5">
                  No payment required — recorded permanently as <strong>ADMIN_FREE_CREDIT</strong>.
                </p>
              </div>
            </div>

            <div className="bg-[#FAF8F5] rounded-2xl p-4 border border-stone-200 space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-stone-500">Customer:</span>
                <span className="font-bold text-emerald-950">{selectedUser.fullName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-stone-500">Email:</span>
                <span className="font-medium text-stone-800 truncate">{selectedUser.email}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-stone-500">Credits to Send:</span>
                <span className="font-bold text-emerald-800">+{parsedCredits}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-stone-500">Balance Update:</span>
                <span className="font-bold text-emerald-950">
                  {selectedUser.profileCreditsAvailable} → {projectedBalance}
                </span>
              </div>
              {reason.trim() && (
                <div className="flex justify-between gap-2 pt-1 border-t border-stone-200">
                  <span className="text-stone-500">Reason:</span>
                  <span className="font-medium text-stone-800 text-right">{reason.trim()}</span>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={sending}
                onClick={() => setConfirmOpen(false)}
                className="px-4 py-2.5 rounded-xl bg-stone-200 hover:bg-stone-300 text-stone-800 text-xs font-bold disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={sending}
                onClick={handleConfirmSend}
                className="px-5 py-2.5 rounded-xl bg-[#0F382A] hover:bg-[#164E3A] text-amber-200 text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                {sending ? "Sending Free Credits..." : `Confirm & Send +${parsedCredits} Free`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
