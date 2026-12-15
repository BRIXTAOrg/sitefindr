import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SiteFindr",
    short_name: "SiteFindr",
    description: "Active construction sites across Guwahati, Assam, and Northeast India.",
    start_url: "/",
    display: "standalone",
    background_color: "#07090C",
    theme_color: "#082848",
    icons: [
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}