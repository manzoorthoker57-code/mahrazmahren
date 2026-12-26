"use client";

import { useState } from "react";
import { AlertTriangle, Trash2, X } from "lucide-react";
import { apiClient } from "@frontend/lib/api-client";

interface AdminDeleteUserModalProps {
  user: {
    id: string;
    fullName: string;
    email: string;
    role: string;
    status: string;
  };
  onClose: () => void;
  onDeleted: (result: {
    deletedUserId: string;
    mode: "DELETED" | "RETENTION_ARCHIVED";
  }) => void;
}

export function AdminDeleteUserModal({
  user,
  onClose,
  onDeleted,
}: AdminDeleteUserModalProps) {
  const [confirmed, setConfirmed] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const handleConfirmDelete = async () => {
    if (!confirmed) return;
    setDeleting(true);
    setError("");
    try {
      const res = await apiClient.delete<{
        success: boolean;
        mode: "DELETED" | "RETENTION_ARCHIVED";
        deletedUserId: string;
        error?: string;
      }>(`/api/admin/users/${user.id}`);

      if (!res.ok) {
        setError(res.error || "Unable to delete this user account.");
        return;
      }

      onDeleted({
        deletedUserId: user.id,
        mode: res.data?.mode || "DELETED",
      });
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 border border-red-200 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 text-red-900">
            <div className="p-2.5 rounded-xl bg-red-100">
              <AlertTriangle className="w-5 h-5 text-red-700" />
            </div>
            <div>
              <h3 className="font-serif text-lg font-bold">Delete User Account</h3>
              <p className="text-[11px] text-red-700 font-semibold">
                Administrative Retention &amp; Safety Action
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close delete dialog"
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 rounded-2xl bg-[#FAF7F0] border border-stone-200 space-y-1 text-xs">
          <p className="text-stone-500 uppercase font-bold text-[10px]">Selected Account</p>
          <p className="font-serif font-bold text-base text-emerald-950">{user.fullName}</p>
          <p className="text-stone-700 font-medium break-all">{user.email}</p>
          <p className="text-[11px] text-stone-500">
            Role: <strong>{user.role}</strong> &middot; Current Status: <strong>{user.status}</strong>
          </p>
        </div>

        <p className="text-xs text-stone-600 leading-relaxed">
          Confirming this action immediately revokes all active login sessions, prevents future sign-in, deletes uploaded profile photographs, and logs this deletion in Audit Logs. Any existing payment or credit ledger audit records will be preserved safely per data-retention requirements.
        </p>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800">
            {error}
          </div>
        )}

        <label className="flex items-start gap-2.5 p-3 rounded-xl bg-red-50/70 border border-red-200 text-xs font-semibold text-red-950 cursor-pointer">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
            className="mt-0.5 accent-red-700"
          />
          <span>
            Yes, I confirm permanently deleting/disabling {user.fullName} ({user.email}).
          </span>
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-stone-700 bg-stone-100 hover:bg-stone-200"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!confirmed || deleting}
            onClick={handleConfirmDelete}
            className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-red-700 hover:bg-red-800 disabled:opacity-40 inline-flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {deleting ? "Deleting..." : "Confirm Delete Account"}
          </button>
        </div>
      </div>
    </div>
  );
}
