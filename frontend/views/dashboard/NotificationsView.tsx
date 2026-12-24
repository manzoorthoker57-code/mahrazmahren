import { NotificationsClient } from "./NotificationsClient";

export function NotificationsView({ notifications }: { notifications: any[] }) {
  return (
    <div className="py-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-widest text-amber-800 bg-amber-100 px-3 py-1 rounded-full">
          Activity Alerts
        </span>
        <h1 className="font-serif text-3xl font-bold text-emerald-950 mt-1">
          Notification Center
        </h1>
      </div>

      <NotificationsClient initialNotifications={notifications} />
    </div>
  );
}
