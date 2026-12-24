import { BRAND_NAME } from "@frontend/lib/brand";
import { CommunityGuidelinesView } from "@frontend/views/legal/CommunityGuidelinesView";

export const metadata = {
  title: `Community Guidelines | ${BRAND_NAME}`,
  description: "Guidelines and code of conduct for respectful matrimonial networking.",
};

export default function Page() {
  return <CommunityGuidelinesView />;
}
