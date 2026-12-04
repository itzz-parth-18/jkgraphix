import HeroClient from "./HeroClient";
import type { HomepageContent } from "@/lib/homepage-content";

export default function Hero({ photos, rating }: Pick<HomepageContent, "photos" | "rating">) {
  return <HeroClient photos={photos} rating={rating} />;
}
