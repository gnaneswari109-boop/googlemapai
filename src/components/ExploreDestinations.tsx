import { useMemo, useState } from 'react';
import { ArrowUpRight, Compass } from 'lucide-react';
import { CURATED_DESTINATIONS } from '../data/destinations';
import type { CuratedDestination, DestinationCategory } from '../types/travel';

interface ExploreDestinationsProps {
  onExploreDestination: (dest: CuratedDestination) => void;
  onPlanDestination: (dest: CuratedDestination) => void;
}

const FILTER_TABS: Array<{ id: DestinationCategory; label: string }> = [
  { id: 'all', label: 'All Collections' },
  { id: 'popular', label: 'Popular' },
  { id: 'trending', label: 'Trending' },
  { id: 'weekend', label: 'Weekend Getaways' },
  { id: 'international', label: 'International' },
  { id: 'recommended', label: 'Recommended' },
];

export function ExploreDestinations({
  onExploreDestination,
  onPlanDestination,
}: ExploreDestinationsProps) {
  const [activeFilter, setActiveFilter] = useState<DestinationCategory>('all');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const filtered = useMemo(() => {
    if (activeFilter === 'all') return CURATED_DESTINATIONS;
    return CURATED_DESTINATIONS.filter((d) => d.categories.includes(activeFilter));
  }, [activeFilter]);

  return (
    <section id="explore" className="bg-[#F7F5F0] py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-8 border-b border-[#DED8CC] pb-8">
          <div className="max-w-xl">
            <p className="text-[12px] font-medium tracking-[0.1em] text-[#8A6D3B] mb-2">
              Curated Atlas
            </p>
            <h2 className="font-editorial text-[clamp(2rem,3.6vw,3.1rem)] font-normal leading-[1.1] text-[#1E1D1B]">
              Extraordinary Destinations
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#69645B]">
              Timeless coastal estates, mountain valleys, and historic sanctuaries ready to inspect
              on live Google Maps or shape into a day-by-day journey.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Destination collections"
            className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1"
          >
            {FILTER_TABS.map((tab) => {
              const active = tab.id === activeFilter;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => setActiveFilter(tab.id)}
                  className={`px-3.5 py-2 text-[12px] font-medium tracking-[0.02em] whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    active
                      ? 'border-[#2C332B] text-[#1E1D1B]'
                      : 'border-transparent text-[#69645B] hover:text-[#1E1D1B]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Asymmetric Editorial Grid */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          {filtered.map((dest, index) => {
            const isFeature =
              activeFilter === 'all' && (index === 0 || index === 3 || index === 4);
            const colSpan =
              activeFilter === 'all'
                ? index === 0
                  ? 'lg:col-span-7'
                  : index === 1
                  ? 'lg:col-span-5'
                  : index === 2
                  ? 'lg:col-span-5'
                  : index === 3
                  ? 'lg:col-span-7'
                  : 'lg:col-span-6'
                : 'lg:col-span-6';

            return (
              <article
                key={dest.id}
                className={`${colSpan} group flex flex-col bg-[#FCFAF7] border border-[#DED8CC] transition-colors hover:border-[#B9B0A0]`}
              >
                <div
                  className={`relative overflow-hidden bg-[#EFECE5] ${
                    isFeature ? 'aspect-[16/10]' : 'aspect-[4/3]'
                  }`}
                >
                  {!failedImages[dest.id] ? (
                    <img
                      src={dest.image}
                      alt={`${dest.name}, ${dest.country}`}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [dest.id]: true }))
                      }
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#EFECE5] to-[#DED8CC] text-[#69645B]">
                      <Compass className="h-7 w-7 mb-2 stroke-[1.5]" />
                      <span className="font-editorial text-xl text-[#1E1D1B]">{dest.name}</span>
                    </div>
                  )}

                  {/* Measured bottom scrim for legibility */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#161512]/72 via-[#161512]/28 to-transparent"
                  />

                  <div className="absolute inset-x-5 bottom-4 flex items-end justify-between text-[#FCFAF7]">
                    <div>
                      <p className="text-[11px] tracking-[0.08em] text-[#EFECE5]/90">
                        {dest.region} · {dest.country}
                      </p>
                      <h3 className="font-editorial text-[26px] md:text-[30px] leading-tight font-normal">
                        {dest.name}
                      </h3>
                    </div>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-[#69645B] mb-3">
                      <span>{dest.editorialNote}</span>
                      <span aria-hidden="true">·</span>
                      <span>Best {dest.bestSeason}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{dest.idealStay}</span>
                    </div>

                    <p className="text-[14px] leading-relaxed text-[#433F37]">
                      {dest.description}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center justify-between gap-4 border-t border-[#EFECE5] pt-4">
                    <span className="text-[12px] text-[#69645B] truncate">
                      {dest.suggestedBudget}
                    </span>

                    <div className="flex items-center gap-4 shrink-0">
                      <button
                        type="button"
                        onClick={() => onPlanDestination(dest)}
                        className="text-[12px] font-medium text-[#69645B] hover:text-[#1E1D1B] transition-colors whitespace-nowrap"
                      >
                        Plan with AI
                      </button>
                      <button
                        type="button"
                        onClick={() => onExploreDestination(dest)}
                        className="inline-flex items-center gap-1 text-[12px] font-medium text-[#2C332B] hover:text-[#8A6D3B] transition-colors whitespace-nowrap"
                      >
                        <span>Explore</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
