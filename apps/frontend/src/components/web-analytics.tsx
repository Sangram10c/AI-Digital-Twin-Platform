'use client';

import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';

export function WebAnalytics() {
  return (
    <>
      <Analytics
        beforeSend={(event) => {
          // Keep OAuth codes, search queries and workspace identifiers out of page URLs.
          const url = new URL(event.url);
          if (/^\/callback(\/|$)/.test(url.pathname)) return null;
          const path = url.pathname
            .replace(
              /^\/(?!settings\/)[^/]+\/(?=dashboard|analytics|chat|integrations|knowledge|repositories|search|settings|timeline)/,
              '/workspace/',
            )
            .replace(/^(\/workspace\/(?:chat|repositories))\/[^/]+/, '$1/id');
          return { ...event, url: url.origin + path };
        }}
      />
      <SpeedInsights />
    </>
  );
}
