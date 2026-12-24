import { BRAND_NAME } from "@frontend/lib/brand";
import { getPricingPageData } from "@backend/services/site-data";
import { PricingView } from "@frontend/views/pricing/PricingView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: `Membership Plans | ${BRAND_NAME}`,
  description: "Explore transparent membership plans for verified Kashmiri matchmaking.",
};

export default async function PricingPage() {
  const { session, plans } = await getPricingPageData();
  return <PricingView isSignedIn={!!session} plans={plans} />;
}
