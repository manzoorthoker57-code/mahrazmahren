import { BRAND_NAME } from "@frontend/lib/brand";
import { PrivacyView } from "@frontend/views/legal/PrivacyView";

export const metadata = {
  title: `Privacy Policy | ${BRAND_NAME}`,
  description: `Learn how ${BRAND_NAME} safeguards personal data, photographs, and contact information.`,
};

export default function Page() {
  return <PrivacyView />;
}
