import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Pomodoro Tool & Focus Tracker - Melikşah",
    short_name: "Pomodoro",
    description: "Minimalist, distraction-free Pomodoro tool and focus tracker",
    start_url: "/",
    display: "fullscreen",
    background_color: "#090d18",
    theme_color: "#6c8cff",
    icons: [
      {
        src: "/favicon.png",
        sizes: "64x64",
        type: "image/png",
      },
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
    ],
  };
}
