import { MapPin, Phone, Mail, Clock, ShieldAlert } from "lucide-react";
import {
  BRAND_CONTACT_EMAIL,
  BRAND_CONTACT_LOCATION,
  BRAND_CONTACT_PHONES,
  BRAND_NAME,
} from "@frontend/lib/brand";
import { ContactForm } from "./ContactForm";

export function ContactView() {
  return (
    <div className="py-16 space-y-16 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="text-center space-y-4">
        <span className="text-xs font-bold uppercase tracking-widest text-emerald-900 bg-emerald-100 px-3.5 py-1 rounded-full">
          Assistance & Inquiries
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl font-bold text-emerald-950">
          Reach Our Team
        </h1>
        <p className="text-stone-600 max-w-2xl mx-auto text-base">
          Have questions regarding guardian verification, matrimonial assistance, or safety concerns? Our team is at your service.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Contact Info Column */}
        <div className="lg:col-span-5 space-y-8">
          <div className="bg-[#0F382A] text-white p-8 rounded-3xl border border-amber-500/30 space-y-6">
            <h3 className="font-serif text-2xl font-bold text-amber-200">
              {BRAND_NAME}
            </h3>
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
              Dedicated to serving Kashmiri families across Jammu &amp; Kashmir and around the world with total confidentiality.
            </p>

            <div className="space-y-4 pt-2 text-sm text-stone-200">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">{BRAND_NAME}</p>
                  <p className="text-stone-300 text-xs">{BRAND_CONTACT_LOCATION}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Phone (10 AM - 6 PM IST)</p>
                  <div className="flex flex-col space-y-1 text-stone-300 text-xs mt-0.5">
                    {BRAND_CONTACT_PHONES.map((phone) => (
                      <a
                        key={phone}
                        href={`tel:${phone}`}
                        className="hover:text-amber-300 underline-offset-4 hover:underline transition-colors"
                      >
                        {phone}
                      </a>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Email</p>
                  <a
                    href={`mailto:${BRAND_CONTACT_EMAIL}`}
                    className="text-stone-300 text-xs hover:text-amber-300 underline-offset-4 hover:underline transition-colors break-all"
                  >
                    {BRAND_CONTACT_EMAIL}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Office Timings</p>
                  <p className="text-stone-300 text-xs">Monday to Saturday: 10:00 AM – 6:00 PM</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-amber-50 border border-amber-200 p-6 rounded-2xl flex items-start gap-3.5 text-xs text-amber-950">
            <ShieldAlert className="w-5 h-5 text-amber-800 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-sm">Report Abuse or Suspicious Activity</p>
              <p className="mt-1 text-stone-700">
                If you encounter any member acting inappropriately or violating community dignity, you can also report them directly from their profile card or via this helpline.
              </p>
            </div>
          </div>
        </div>

        {/* Contact Form Column */}
        <div className="lg:col-span-7">
          <div className="bg-white p-8 sm:p-10 rounded-3xl border border-stone-200 shadow-sm">
            <h3 className="font-serif text-2xl font-bold text-emerald-950 mb-2">
              Send an Inquiry
            </h3>
            <p className="text-stone-600 text-sm mb-6">
              Fill in your details below. A representative will contact you within 24 business hours.
            </p>

            <ContactForm />
          </div>
        </div>
      </div>
    </div>
  );
}
