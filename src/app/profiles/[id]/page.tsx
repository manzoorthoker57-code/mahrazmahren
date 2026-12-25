import { notFound } from "next/navigation";
import { getProfileDetailPageData } from "@backend/services/discovery-data";
import { ProfileDetailView } from "@frontend/views/profiles/ProfileDetailView";
import { ProfileUnlockScreen } from "@frontend/views/profiles/ProfileUnlockScreen";
import type { PackagePurchasePaymentSummary } from "@frontend/components/payments/PackagePaymentCheckout";

export const dynamic = "force-dynamic";

export default async function ProfileDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getProfileDetailPageData(id);

  if (!data) {
    notFound();
  }

  if (!data.accessGranted) {
    return (
      <ProfileUnlockScreen
        basicProfile={data.basicProfile}
        isAuthenticated={data.isAuthenticated}
        availableCredits={data.availableCredits}
        totalCreditsPurchased={data.totalCreditsPurchased}
        latestPayment={
          (data.latestPayment as PackagePurchasePaymentSummary | null) || null
        }
      />
    );
  }

  return (
    <ProfileDetailView
      profile={data.profile}
      age={data.age}
      isMutualMatch={data.isMutualMatch}
      compatibility={data.compatibility}
      isAuthenticated={data.isAuthenticated}
      isOwnProfile={data.isOwnProfile}
      hasApprovedUnlock={data.hasApprovedUnlock}
      isAdmin={data.isAdmin}
      photoPrivacyRestricted={data.photoPrivacyRestricted}
      hasShortlisted={data.hasShortlisted}
      interestSummary={data.interestSummary}
    />
  );
}
