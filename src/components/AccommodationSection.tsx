import { useEffect, useRef, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { ArrowUpRight, ExternalLink, Loader2, MapPin, Star } from 'lucide-react';
import { MEDIA_ASSETS } from '../data/destinations';
import type { AccommodationCategory, BookingCategory } from '../types/travel';

interface AccommodationSectionProps {
  apiKeyConfigured: boolean;
  destination: string;
  onOpenBookingTab: (tab: BookingCategory) => void;
}

interface StayResult {
  id: string;
  name: string;
  address: string;
  rating?: number;
  reviewCount?: number;
  mapsUri?: string;
  typeLabel?: string;
}

const STAY_CATEGORIES: Array<{ id: AccommodationCategory; label: string; queryTerm: string }> = [
  { id: 'all', label: 'All Stays', queryTerm: 'top hotels and resorts' },
  { id: 'hotels', label: 'Hotels', queryTerm: 'hotels' },
  { id: 'resorts', label: 'Resorts', queryTerm: 'luxury resorts' },
  { id: 'homestays', label: 'Homestays', queryTerm: 'boutique homestays and villas' },
  { id: 'budget', label: 'Budget Stays', queryTerm: 'well rated budget hotels' },
  { id: 'premium', label: 'Premium Stays', queryTerm: 'five star luxury hotels' },
];

export function AccommodationSection({
  apiKeyConfigured,
  destination,
  onOpenBookingTab,
}: AccommodationSectionProps) {
  const [activeCategory, setActiveCategory] = useState<AccommodationCategory>('all');
  const [stays, setStays] = useState<StayResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [heroError, setHeroError] = useState(false);

  const placesLib = useMapsLibrary('places');
  const lastKeyRef = useRef('');

  const targetDest = destination.trim() || 'Amalfi Coast, Italy';
  const activeMeta = STAY_CATEGORIES.find((c) => c.id === activeCategory)!;

  useEffect(() => {
    if (!apiKeyConfigured || !placesLib) return;
    const key = `${activeCategory}::${targetDest}`;
    if (lastKeyRef.current === key) return;
    lastKeyRef.current = key;

    let cancelled = false;
    setLoading(true);
    setError(null);

    placesLib.Place.searchByText({
      textQuery: `${activeMeta.queryTerm} in ${targetDest}`,
      fields: [
        'id',
        'displayName',
        'formattedAddress',
        'rating',
        'userRatingCount',
        'googleMapsURI',
        'primaryTypeDisplayName',
      ],
      maxResultCount: 6,
    })
      .then(({ places }) => {
        if (cancelled) return;
        const next: StayResult[] = (places ?? []).map((p) => ({
          id: p.id || String(p.displayName),
          name: p.displayName || 'Accommodation',
          address: p.formattedAddress || '',
          rating: p.rating ?? undefined,
          reviewCount: p.userRatingCount ?? undefined,
          mapsUri: p.googleMapsURI ?? undefined,
          typeLabel: p.primaryTypeDisplayName ?? undefined,
        }));
        setStays(next);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('OVER_QUERY_LIMIT') || msg.includes('429')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setError('Unable to load verified accommodations right now.');
        setStays([]);
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [apiKeyConfigured, placesLib, activeCategory, activeMeta.queryTerm, targetDest]);

  const handleOpenHotelDesk = () => {
    onOpenBookingTab('hotels');
    document.getElementById('bookings')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section id="stays" className="bg-[#F7F5F0] py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        {/* Editorial Feature Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch mb-14">
          <div className="lg:col-span-7 overflow-hidden border border-[#DED8CC] bg-[#EFECE5] min-h-[320px]">
            {!heroError ? (
              <img
                src={MEDIA_ASSETS.boutiqueVilla}
                alt="Sunlit limestone luxury villa suite opening to a private coastal terrace"
                referrerPolicy="no-referrer"
                onError={() => setHeroError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="h-full w-full bg-gradient-to-br from-[#EFECE5] to-[#DED8CC]" />
            )}
          </div>

          <div className="lg:col-span-5 flex flex-col justify-center">
            <p className="text-[12px] font-medium tracking-[0.1em] text-[#8A6D3B] mb-2">
              Curated Accommodations
            </p>
            <h2 className="font-editorial text-[clamp(2rem,3.4vw,3rem)] font-normal leading-[1.1] text-[#1E1D1B]">
              Stays Defined by Quiet Architecture
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-[#69645B]">
              Browse real Google Maps-verified hotels, resorts, homestays, budget rooms, and
              five-star sanctuaries in <strong className="font-medium text-[#1E1D1B]">{targetDest}</strong>.
              Compare guest ratings and verify live nightly rates directly on official booking sites.
            </p>

            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[12px] text-[#69645B]">
              <span>Verified Place Addresses</span>
              <span aria-hidden="true">·</span>
              <span>Google Ratings</span>
              <span aria-hidden="true">·</span>
              <span>Direct Partner Links</span>
            </div>

            <div className="mt-8">
              <button
                type="button"
                onClick={handleOpenHotelDesk}
                className="inline-flex items-center gap-2 bg-[#2C332B] px-6 py-3 text-[12px] font-medium tracking-[0.05em] text-[#FCFAF7] hover:bg-[#212720] transition-colors"
              >
                <span>Compare Live Rates</span>
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Category Filters */}
        <div className="flex items-center justify-between gap-6 border-b border-[#DED8CC] pb-4 mb-8 overflow-x-auto no-scrollbar">
          <div role="tablist" aria-label="Accommodation categories" className="flex items-center gap-1">
            {STAY_CATEGORIES.map((cat) => {
              const active = cat.id === activeCategory;
              return (
                <button
                  key={cat.id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`px-3.5 py-2 text-[12px] font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    active
                      ? 'border-[#2C332B] text-[#1E1D1B]'
                      : 'border-transparent text-[#69645B] hover:text-[#1E1D1B]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
          <span className="hidden md:inline text-[12px] text-[#69645B] whitespace-nowrap">
            Showing Google Maps listings for {targetDest}
          </span>
        </div>

        {/* Verified Listings Grid (Clean Typographic Cards — no fake photos or invented nightly prices) */}
        {!apiKeyConfigured ? (
          <div className="border border-[#DED8CC] bg-[#FCFAF7] p-8 text-[14px] text-[#69645B]">
            Enable Google Maps Platform to browse live verified properties in {targetDest}. You can
            also search stays anytime from the Travel Desk above.
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center gap-3 py-14 text-[13px] text-[#69645B]">
            <Loader2 className="h-4 w-4 animate-spin text-[#8A6D3B]" />
            <span>Loading {activeMeta.label.toLowerCase()} in {targetDest}…</span>
          </div>
        ) : error ? (
          <div className="border border-[#A6513B]/40 bg-[#FBF4F2] p-6 text-[13px] text-[#6E2C1B]">
            {error}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {stays.map((stay) => (
              <article
                key={stay.id}
                className="flex flex-col justify-between bg-[#FCFAF7] border border-[#DED8CC] p-6 transition-colors hover:border-[#2C332B]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#69645B] mb-2">
                    <span className="truncate">{stay.typeLabel || activeMeta.label}</span>
                    {typeof stay.rating === 'number' && (
                      <span className="inline-flex items-center gap-1 font-medium text-[#1E1D1B] tabular-nums shrink-0">
                        <Star className="h-3 w-3 fill-[#8A6D3B] text-[#8A6D3B]" />
                        {stay.rating.toFixed(1)}
                        {stay.reviewCount ? ` (${stay.reviewCount.toLocaleString()})` : ''}
                      </span>
                    )}
                  </div>

                  <h3 className="font-editorial text-[24px] leading-snug text-[#1E1D1B]">
                    {stay.name}
                  </h3>

                  <p className="mt-2 flex items-start gap-1.5 text-[12px] leading-relaxed text-[#69645B]">
                    <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#8A6D3B]" />
                    <span>{stay.address || 'Address listed on Google Maps'}</span>
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-[#EFECE5] flex items-center justify-between gap-3">
                  <span className="text-[11px] text-[#69645B]">Live rate on provider site</span>
                  <div className="flex items-center gap-3">
                    {stay.mapsUri && (
                      <a
                        href={stay.mapsUri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[12px] font-medium text-[#2C332B] hover:text-[#8A6D3B]"
                      >
                        <span>Details</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    <a
                      href={`https://www.google.com/travel/hotels?q=${encodeURIComponent(`${stay.name} ${stay.address}`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[12px] font-medium text-[#1E1D1B] underline decoration-[#8A6D3B]/60 underline-offset-4 hover:text-[#8A6D3B]"
                    >
                      <span>Rates</span>
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
