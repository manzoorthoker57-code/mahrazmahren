import { SettingsClient } from "./SettingsClient";

export function SettingsView({ user }: { user: any }) {
  return (
    <div className="py-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-widest text-amber-800 bg-amber-100 px-3 py-1 rounded-full">
          Confidentiality Controls
        </span>
        <h1 className="font-serif text-3xl font-bold text-emerald-950 mt-1">
          Privacy & Account Settings
        </h1>
        <p className="text-stone-600 text-sm">
          Control how your matrimonial details and photographs are displayed to members.
        </p>
      </div>

      <SettingsClient user={user} />
    </div>
  );
}
