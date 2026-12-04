export function pageHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} | WorkForce HQ` },
      { name: "robots", content: "noindex, nofollow, noimageindex, noarchive, nosnippet" },
      { name: "description", content: description },
      { property: "og:title", content: `${title} | WorkForce HQ` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
