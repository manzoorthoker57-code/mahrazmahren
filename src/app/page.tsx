import { getHomePageData } from "@backend/services/site-data";
import { HomeView } from "@frontend/views/home/HomeView";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const featuredProfiles = await getHomePageData();
  return <HomeView featuredProfiles={featuredProfiles} />;
}
