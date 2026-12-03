import React from "react";
import { SportsFeed } from "@/components/home/SportsFeed";
import { SportIcon } from "@/components/brand/SportIcons";
import { SUPPORTED_SPORTS } from "@/config/constants";

export function generateStaticParams() {
  return SUPPORTED_SPORTS.map((s) => ({ slug: s.slug }));
}

export default async function SportCategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const sport = SUPPORTED_SPORTS.find((s) => s.slug === slug);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-[#F5C542]/15 border border-[#F5C542]/30 text-[#F5C542]">
          <SportIcon slug={slug} className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl font-extrabold text-white">
            {sport?.name ?? slug.toUpperCase()}
          </h1>
          <p className="text-xs text-[#929BAA]">
            Partidas ao vivo e próximos confrontos disponíveis.
          </p>
        </div>
      </div>

      <SportsFeed initialSport={slug} />
    </div>
  );
}
