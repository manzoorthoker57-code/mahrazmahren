import { redirect } from "next/navigation";
import { BRAND_NAME } from "@frontend/lib/brand";
import { getCreditsCheckoutData } from "@backend/services/dashboard-data";
import { CreditsView } from "@frontend/views/dashboard/CreditsView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: `Profile Access Credits & Packages | ${BRAND_NAME}`,
  description: "Purchase profile access credits using PhonePe QR or Bank Transfer.",
};

interface CreditsPageProps {
  searchParams: Promise<{
    package?: string;
    resubmit?: string;
  }>;
}

export default async function CreditsPage({ searchParams }: CreditsPageProps) {
  const { package: selectedPackage, resubmit } = await searchParams;
  const data = await getCreditsCheckoutData(selectedPackage, resubmit);

  if (!data) {
    redirect("/login?next=/dashboard/credits");
  }

  return (
    <CreditsView
      user={data.user}
      creditSummary={data.creditSummary}
      selectedPackageSlug={data.selectedPackageSlug}
      resubmitPayment={data.resubmitPayment}
      payments={data.payments}
      ledgerEntries={data.ledgerEntries}
    />
  );
}
