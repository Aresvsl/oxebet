import React from "react";
import { HeroBanner } from "@/components/home/HeroBanner";
import { PopularLeagues } from "@/components/home/PopularLeagues";
import { SportsFeed } from "@/components/home/SportsFeed";
import { NewsAndStats } from "@/components/home/NewsAndStats";

export default function HomePage() {
  return (
    <div className="space-y-6">
      <HeroBanner />
      <PopularLeagues />
      <SportsFeed initialSport="all" />
      <NewsAndStats />
    </div>
  );
}
