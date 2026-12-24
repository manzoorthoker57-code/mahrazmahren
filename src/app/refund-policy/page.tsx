import { BRAND_NAME } from "@frontend/lib/brand";
import { RefundPolicyView } from "@frontend/views/legal/RefundPolicyView";

export const metadata = {
  title: `Refund & Cancellation Policy | ${BRAND_NAME}`,
  description: "Terms governing membership fees, renewals, and refund requests.",
};

export default function Page() {
  return <RefundPolicyView />;
}
