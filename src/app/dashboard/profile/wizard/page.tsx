import { redirect } from "next/navigation";
import { BRAND_NAME } from "@frontend/lib/brand";
import { getOwnProfileWizardPageData } from "@backend/services/dashboard-data";
import ProfileWizardView from "@frontend/views/dashboard/ProfileWizardView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: `Edit My Profile | ${BRAND_NAME}`,
  description: "Update your personal details, education, family background, partner preferences, and profile photos.",
};

export default async function ProfileWizardPage() {
  const data = await getOwnProfileWizardPageData();
  if (!data) {
    redirect("/login?next=/dashboard/profile/wizard");
  }

  return (
    <ProfileWizardView
      initialUser={data.user}
      initialProfile={data.profile}
    />
  );
}
