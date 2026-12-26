import { getLayoutUserNavData } from "@backend/services/site-data";
import { Navbar } from "./Navbar";
import { MobileNav } from "./MobileNav";

export async function LayoutHeader() {
  const navUser = await getLayoutUserNavData();
  return <Navbar user={navUser} />;
}

export async function LayoutMobileNav() {
  const navUser = await getLayoutUserNavData();
  return <MobileNav user={navUser} />;
}
