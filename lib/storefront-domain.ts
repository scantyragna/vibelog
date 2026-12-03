export const RESERVED_STOREFRONT_SUBDOMAINS = new Set([
  "admin",
  "api",
  "app",
  "assets",
  "billing",
  "docs",
  "help",
  "mail",
  "static",
  "status",
  "support",
  "www",
]);

export const STOREFRONT_SLUG_PATTERN =
  /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
