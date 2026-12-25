import { BRAND_NAME } from "@frontend/lib/brand";
import { getDiscoverPageData } from "@backend/services/discovery-data";
import { DiscoverView } from "@frontend/views/discover/DiscoverView";

export const dynamic = "force-dynamic";

interface DiscoverPageProps {
  searchParams: Promise<{
    gender?: string;
    minAge?: string;
    maxAge?: string;
    district?: string;
    education?: string;
    profession?: string;
  }>;
}

export const metadata = {
  title: `Find Your Matches | ${BRAND_NAME}`,
  description: "Browse verified Kashmiri profiles across Srinagar, South & North Kashmir, and the global diaspora.",
};

export default async function DiscoverPage({ searchParams }: DiscoverPageProps) {
  const params = await searchParams;
  const { currentUserId, creditSummary, items } = await getDiscoverPageData(params);
  return (
    <DiscoverView
      currentUserId={currentUserId}
      creditSummary={creditSummary}
      items={items}
      params={params}
    />
  );
}
