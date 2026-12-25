/**
 * Single source of truth for the platform's brand identity.
 * Changing `BRAND_NAME` updates the name across UI components, metadata,
 * API responses, export filenames, support email, and domain URLs.
 */
export const BRAND_NAME = "Kashmir Vivah";

/** Lowercase hyphenated slug derived from BRAND_NAME (e.g. "kashmir-vivah"). */
export const BRAND_SLUG = BRAND_NAME.trim()
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-|-$/g, "");

/** Compact alphanumeric domain label derived from BRAND_NAME (e.g. "kashmirvivah"). */
export const BRAND_DOMAIN_NAME = BRAND_NAME.trim()
  .toLowerCase()
  .replace(/[^a-z0-9]/g, "");

export const BRAND_DOMAIN = `${BRAND_DOMAIN_NAME}.com`;
export const BRAND_URL = `https://${BRAND_DOMAIN}`;
export const BRAND_SUPPORT_EMAIL = `support@${BRAND_DOMAIN}`;
export const BRAND_CONTACT_LOCATION = "Gudoora, Pulwama, Kashmir";
export const BRAND_CONTACT_PHONES = ["7006251055", "6006319966"] as const;
export const BRAND_CONTACT_EMAIL = "manzoorthoker57@gmail.com";
export const BRAND_TAGLINE = "Rishtay Apni Kashmiriyat Ke Saath";
export const BRAND_MOTTO = "Where Hearts Meet, Families Connect.";
