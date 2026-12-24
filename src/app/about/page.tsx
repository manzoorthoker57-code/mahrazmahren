import { BRAND_NAME } from "@frontend/lib/brand";
import { AboutView } from "@frontend/views/about/AboutView";

export const metadata = {
  title: `About Us | ${BRAND_NAME} — Kashmiri Matrimonial`,
  description: `Learn about the mission, cultural values, and heritage roots of ${BRAND_NAME}.`,
};

export default function Page() {
  return <AboutView />;
}
