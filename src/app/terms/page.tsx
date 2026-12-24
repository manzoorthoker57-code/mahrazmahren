import { BRAND_NAME } from "@frontend/lib/brand";
import { TermsView } from "@frontend/views/legal/TermsView";

export const metadata = {
  title: `Terms of Service | ${BRAND_NAME}`,
  description: `Terms and conditions governing the use of ${BRAND_NAME} matrimonial platform.`,
};

export default function Page() {
  return <TermsView />;
}
