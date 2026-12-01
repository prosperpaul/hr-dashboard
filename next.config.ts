import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

/*
  Content-Security-Policy: a list of where the browser may load things from.
  Everything this app uses comes from its own domain ('self') — fonts are
  self-hosted by next/font, and there are no third-party scripts — so we
  allow ONLY 'self'. If an attacker ever managed to inject a <script src=…>
  pointing at their own server, the browser would refuse to load it.

  'unsafe-inline' for scripts is needed for Next's own inline bootstrap
  scripts and our theme script in app/layout.tsx. (The stricter alternative,
  nonces, would force every page to be rendered per request — see
  node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md.)
  'unsafe-eval' is only added in development, where React needs it for
  better error stacks; production never gets it.
*/
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'", // no Flash/plugins, ever
  "base-uri 'self'", // stops an injected <base> tag hijacking relative links
  "form-action 'self'", // forms can only submit to this site (no credential theft via a fake form target)
  "frame-ancestors 'none'", // nobody may put this app inside an <iframe> (clickjacking)
  // Upgrade any stray http:// requests to https:// — production only, since
  // local dev runs on plain http://localhost.
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  // Older browsers' version of frame-ancestors 'none' (clickjacking).
  { key: "X-Frame-Options", value: "DENY" },
  // Don't let the browser "guess" a file's type — a file served as text stays text.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // When following a link to another site, send only our domain, never the
  // full URL (which could contain an employee's id).
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // This app never needs the camera, microphone or location — switch them off.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // HTTPS-only for 2 years, including subdomains. Production only: sending
  // this from localhost would make the browser force HTTPS on localhost for
  // every other project you run too.
  ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]),
];

const nextConfig: NextConfig = {
  experimental: {
    // Cache page data in the browser after you visit (or prefetch) a page, so
    // navigating back to it — or to a prefetched page — is INSTANT instead of
    // re-fetching from the server every time. Big win when the database is far.
    //   dynamic: seconds to keep data-driven pages cached client-side
    //   static:  seconds to keep static pages cached
    staleTimes: {
      dynamic: 60,
      static: 300,
    },
  },

  // Send the security headers above with every response.
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default nextConfig;
