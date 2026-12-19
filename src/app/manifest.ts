import type { MetadataRoute } from "next";
import { appLinks, PROFILE } from "@/data/links";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${PROFILE.title} — All ${appLinks.length} Vercel Applications`,
    short_name: PROFILE.title,
    description: PROFILE.bio,
    start_url: "/",
    display: "standalone",
    background_color: "#f7f6f3",
    theme_color: "#121316",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
