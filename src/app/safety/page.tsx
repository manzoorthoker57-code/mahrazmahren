import { BRAND_NAME } from "@frontend/lib/brand";
import { SafetyView } from "@frontend/views/legal/SafetyView";

export const metadata = {
  title: `Matrimonial Safety Guidelines | ${BRAND_NAME}`,
  description: "Essential advice for safe, dignified, and family-guided matrimonial matchmaking.",
};

export default function Page() {
  return <SafetyView />;
}
