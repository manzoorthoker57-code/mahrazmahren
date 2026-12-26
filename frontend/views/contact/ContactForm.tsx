"use client";

import { useRef, useState } from "react";
import { apiClient } from "@frontend/lib/api-client";
import { BRAND_NAME } from "@frontend/lib/brand";
import { Send, CheckCircle2, AlertCircle } from "lucide-react";

export function ContactForm() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "Guardian Verification Assistance",
    message: "",
  });
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const submitLockRef = useRef(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current) return;
    submitLockRef.current = true;
    setStatus("loading");
    setErrorMessage("");

    try {
      const res = await apiClient.post("/api/contact", formData);
      if (!res.ok) {
        setStatus("error");
        setErrorMessage(res.error || "Failed to submit inquiry.");
        return;
      }

      setStatus("success");
      setFormData({
        name: "",
        email: "",
        phone: "",
        subject: "General Inquiry",
        message: "",
      });
    } finally {
      submitLockRef.current = false;
    }
  };

  if (status === "success") {
    return (
      <div className="p-8 text-center bg-emerald-50 border border-emerald-200 rounded-2xl space-y-4">
        <CheckCircle2 className="w-12 h-12 text-emerald-800 mx-auto" />
        <h4 className="font-serif text-xl font-bold text-emerald-950">
          Inquiry Received Successfully
        </h4>
        <p className="text-stone-700 text-sm max-w-md mx-auto">
          Thank you for reaching out to {BRAND_NAME}. Our team has received your message and will respond to your email or telephone promptly.
        </p>
        <button
          onClick={() => setStatus("idle")}
          className="mt-2 px-6 py-2.5 rounded-xl text-sm font-semibold text-emerald-950 bg-white border border-emerald-300 hover:bg-emerald-100 transition-colors"
        >
          Send Another Message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {status === "error" && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3 text-red-800 text-sm">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div>
        <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
          Your Full Name *
        </label>
        <input
          type="text"
          required
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="e.g. Altaf Ahmad Mir"
          className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 focus:bg-white outline-hidden"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
            Email Address *
          </label>
          <input
            type="email"
            required
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            placeholder="altaf@example.com"
            className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 focus:bg-white outline-hidden"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
            Contact Number
          </label>
          <input
            type="tel"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            placeholder="+91 94190XXXXX"
            className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 focus:bg-white outline-hidden"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
          Inquiry Subject *
        </label>
        <select
          value={formData.subject}
          onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
          className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 focus:bg-white outline-hidden"
        >
          <option value="Guardian Verification Assistance">Guardian Verification Assistance</option>
          <option value="Profile Correction / Editing">Profile Correction / Editing</option>
          <option value="Membership & Subscription Inquiry">Membership & Subscription Inquiry</option>
          <option value="Report Inappropriate Profile / Safety Concern">Report Inappropriate Profile / Safety Concern</option>
          <option value="General Question">General Question</option>
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
          Your Message *
        </label>
        <textarea
          required
          rows={4}
          value={formData.message}
          onChange={(e) => setFormData({ ...formData, message: e.target.value })}
          placeholder="Please describe how we can assist you..."
          className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-800 focus:bg-white outline-hidden"
        />
      </div>

      <button
        type="submit"
        disabled={status === "loading"}
        className="w-full py-3.5 px-6 rounded-xl font-bold text-white bg-[#0F382A] hover:bg-[#164E3A] disabled:opacity-70 transition-all flex items-center justify-center gap-2 shadow-md"
      >
        <Send className="w-4 h-4 text-amber-400" />
        {status === "loading" ? "Submitting Inquiry..." : "Submit Inquiry"}
      </button>
    </form>
  );
}
