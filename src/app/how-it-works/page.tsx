import { BRAND_NAME } from "@frontend/lib/brand";
import { HowItWorksView } from "@frontend/views/how-it-works/HowItWorksView";

export const metadata = {
  title: `How It Works | ${BRAND_NAME}`,
  description: `Learn how registration, matching, mutual acceptance, and communications work on ${BRAND_NAME}.`,
};

export default function Page() {
  return <HowItWorksView />;
}
