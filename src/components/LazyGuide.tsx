"use client";

import dynamic from "next/dynamic";

/**
 * The guide is loaded in the browser only, after the exhibit itself, so its JavaScript
 * does not delay the first paint. The placeholder keeps its height: no layout shift.
 */
export const LazyGuide = dynamic(() => import("@/components/guide/Guide").then((m) => m.Guide), {
  ssr: false,
  loading: () => <div className="guide-placeholder" aria-hidden="true" />,
});
