import { BRAND_NAME } from "@frontend/lib/brand";
import { ContactView } from "@frontend/views/contact/ContactView";

export const metadata = {
  title: `Help & Contact | ${BRAND_NAME}`,
  description: `Get in touch with the ${BRAND_NAME} support and verification desk in Srinagar.`,
};

export default function Page() {
  return <ContactView />;
}
