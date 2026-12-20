import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Taawun — Community, Charity & Prayer",
    short_name: "Taawun",
    description:
      "A calm community app for Muslims in India: local business directory, Sadqa & charity, prayer times, Qibla, and nearby masjids.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F6F6FC",
    theme_color: "#2B3A67",
    lang: "en",
    dir: "ltr",
    icons: [
      {
        src: "/icons/taawun-dome.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icons/taawun-icon-maskable.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
