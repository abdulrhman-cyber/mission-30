import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MISSION 30 — 30 Days. Every Task. One Mission.",
    short_name: "MISSION 30",
    description:
      "Interactive 30-day revision planner with role-based dashboards for students, parents, and administrators.",
    start_url: "/student",
    display: "standalone",
    background_color: "#F8F5EC",
    theme_color: "#14213D",
    dir: "rtl",
    lang: "ar",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/icons/icon-192.svg",
        sizes: "192x192",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.svg",
        sizes: "512x512",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
