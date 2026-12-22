import { useEffect, useState, type FormEvent } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  AlertCircle,
  BookmarkPlus,
  Bus,
  Building2,
  ExternalLink,
  Loader2,
  Plane,
  Search,
  TrainFront,
} from 'lucide-react';
import { getExternalBookingLinks } from '../data/destinations';
import type {
  BookingCategory,
  BookingReference,
  SearchQuery,
  WebSource,
} from '../types/travel';

interface TravelBookingSectionProps {
  activeTab: BookingCategory;
  onChangeTab: (tab: BookingCategory) => void;
  globalQuery: SearchQuery;
  onSyncQuery: (next: SearchQuery) => void;
  onSaveReference: (ref: BookingReference, tripDestination: string) => void;
}

const BOOKING_TABS: Array<{
  id: BookingCategory;
  label: string;
  icon: typeof Plane;
  subtitle: string;
}> = [
  {
    id: 'flights',
    label: 'Flights',
    icon: Plane,
    subtitle: 'Compare real airlines, routing options, and indicative fares via Google Search.',
  },
  {
    id: 'buses',
    label: 'Buses',
    icon: Bus,
    subtitle: 'Compare coach operators, seat classes, sleeper routes, and booking portals.',
  },
  {
    id: 'trains',
    label: 'Trains',
    icon: TrainFront,
    subtitle: 'Discover rail operators, scenic lines, travel classes, and direct transit links.',
  },
  {
    id: 'hotels',
    label: 'Hotels',
    icon: Building2,
    subtitle: 'Research luxury resorts, boutique hotels, homestays, and official booking channels.',
  },
];

interface SearchResultState {
  category: BookingCategory;
  summary: string;
  sources: WebSource[];
  queriedAt: string;
  groundedWithSearch: boolean;
  note?: string;
}

export function TravelBookingSection({
  activeTab,
  onChangeTab,
  globalQuery,
  onSyncQuery,
  onSaveReference,
}: TravelBookingSectionProps) {
  const [origin, setOrigin] = useState(globalQuery.origin);
  const [destination, setDestination] = useState(globalQuery.destination);
  const [departureDate, setDepartureDate] = useState(globalQuery.departureDate);
  const [returnDate, setReturnDate] = useState(globalQuery.returnDate);
  const [travellers, setTravellers] = useState(globalQuery.travellers);
  const [travelClass, setTravelClass] = useState('Economy / Flexible');
  const [stayType, setStayType] = useState('Luxury Hotels & Boutique Resorts');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultsByTab, setResultsByTab] = useState<Partial<Record<BookingCategory, SearchResultState>>>({});

  // Manual external booking reference tracking form
  const [refDrawerOpen, setRefDrawerOpen] = useState(false);
  const [refProvider, setRefProvider] = useState('');
  const [refCode, setRefCode] = useState('');
  const [refCost, setRefCost] = useState('');
  const [refSummary, setRefSummary] = useState('');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    setOrigin(globalQuery.origin);
    setDestination(globalQuery.destination);
    setDepartureDate(globalQuery.departureDate);
    setReturnDate(globalQuery.returnDate);
    setTravellers(globalQuery.travellers);
  }, [
    globalQuery.origin,
    globalQuery.destination,
    globalQuery.departureDate,
    globalQuery.returnDate,
    globalQuery.travellers,
  ]);

  const activeResult = resultsByTab[activeTab];
  const providerLinks = getExternalBookingLinks(
    activeTab,
    origin,
    destination || 'Amalfi Coast',
    departureDate,
    returnDate,
    travellers
  );

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    const targetDest = destination.trim();
    if (!targetDest) {
      setError('Please enter a destination to search real operators and stays.');
      return;
    }

    onSyncQuery({
      ...globalQuery,
      origin: origin.trim(),
      destination: targetDest,
      departureDate,
      returnDate,
      travellers,
    });

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/travel/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: activeTab,
          origin: origin.trim(),
          destination: targetDest,
          departureDate,
          returnDate,
          travellers,
          travelClass: activeTab === 'hotels' ? '' : travelClass,
          stayType: activeTab === 'hotels' ? stayType : '',
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Unable to retrieve search results.');
      }

      setResultsByTab((prev) => ({
        ...prev,
        [activeTab]: {
          category: activeTab,
          summary: data.summary,
          sources: Array.isArray(data.sources) ? data.sources : [],
          queriedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          groundedWithSearch: data.groundedWithSearch !== false,
          note: typeof data.note === 'string' ? data.note : undefined,
        },
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete travel search.');
    } finally {
      setLoading(false);
    }
  };

  const handleRecordReference = (e: FormEvent) => {
    e.preventDefault();
    const cleanProvider = refProvider.trim() || providerLinks[0]?.name || 'External Provider';
    const cleanCode = refCode.trim();
    const dest = destination.trim() || 'Saved Destination';

    onSaveReference(
      {
        id: `ref-${Date.now()}`,
        category: activeTab,
        provider: cleanProvider,
        referenceCode: cleanCode || 'Pending booking',
        summary:
          refSummary.trim() ||
          `${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} · ${
            origin.trim() ? `${origin.trim()} → ` : ''
          }${dest}`,
        travelDate: departureDate || 'Flexible date',
        estimatedCost: refCost.trim() || 'Verify with provider',
        bookingUrl: providerLinks[0]?.url,
        status: cleanCode ? 'reference_recorded' : 'pending_verification',
      },
      dest
    );

    setRefProvider('');
    setRefCode('');
    setRefCost('');
    setRefSummary('');
    setRefDrawerOpen(false);
    setSavedNotice('Saved to My Trips. Verify final confirmation directly with your provider.');
    window.setTimeout(() => setSavedNotice(null), 5000);
  };

  const currentMeta = BOOKING_TABS.find((t) => t.id === activeTab)!;

  return (
    <section id="bookings" className="bg-[#EFECE5] py-20 md:py-28 border-y border-[#DED8CC]">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-[12px] font-medium tracking-[0.1em] text-[#8A6D3B] mb-2">
              Unified Travel Desk
            </p>
            <h2 className="font-editorial text-[clamp(2rem,3.4vw,3rem)] font-normal leading-[1.1] text-[#1E1D1B]">
              Compare Routes &amp; Reservations
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#69645B]">
              Search real airlines, rail lines, coach operators, and accommodations grounded in live
              web search. Complete bookings directly on verified provider websites — we never invent
              seat inventory or fake confirmations.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRefDrawerOpen((v) => !v)}
            className="inline-flex items-center gap-2 self-start md:self-auto border border-[#2C332B] px-4 py-2.5 text-[12px] font-medium tracking-[0.04em] text-[#2C332B] transition-colors hover:bg-[#2C332B] hover:text-[#FCFAF7] whitespace-nowrap"
          >
            <BookmarkPlus className="h-4 w-4" />
            <span>Save Booking Reference</span>
          </button>
        </div>

        {/* Single Unified Tabbed Panel */}
        <div className="bg-[#FCFAF7] border border-[#DED8CC]">
          {/* Category Tabs */}
          <div
            role="tablist"
            aria-label="Travel booking categories"
            className="grid grid-cols-2 sm:grid-cols-4 border-b border-[#DED8CC] bg-[#F7F5F0]"
          >
            {BOOKING_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={isActive}
                  type="button"
                  onClick={() => {
                    onChangeTab(tab.id);
                    setError(null);
                  }}
                  className={`flex items-center justify-center gap-2.5 px-4 py-4 text-[13px] font-medium transition-colors whitespace-nowrap border-b-2 ${
                    isActive
                      ? 'bg-[#FCFAF7] text-[#1E1D1B] border-[#2C332B]'
                      : 'text-[#69645B] border-transparent hover:text-[#1E1D1B]'
                  }`}
                >
                  <Icon className="h-4 w-4 stroke-[1.75]" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="p-6 md:p-8 lg:p-10">
            <p className="text-[13px] text-[#69645B] mb-6">{currentMeta.subtitle}</p>

            {/* Category-adapted Search Form */}
            <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4">
              {activeTab !== 'hotels' && (
                <label className="lg:col-span-3 flex flex-col gap-1.5">
                  <span className="text-[11px] font-medium tracking-[0.06em] text-[#69645B]">
                    From
                  </span>
                  <input
                    type="text"
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                    placeholder={activeTab === 'flights' ? 'Origin city or airport' : 'Departure city / station'}
                    className="h-11 border border-[#DED8CC] bg-[#F7F5F0] px-3.5 text-[14px] text-[#1E1D1B] placeholder:text-[#9A9488] focus:border-[#2C332B] focus:outline-none"
                  />
                </label>
              )}

              <label
                className={`${activeTab === 'hotels' ? 'lg:col-span-4' : 'lg:col-span-3'} flex flex-col gap-1.5`}
              >
                <span className="text-[11px] font-medium tracking-[0.06em] text-[#69645B]">
                  {activeTab === 'hotels' ? 'Destination or Neighborhood' : 'To'}
                </span>
                <input
                  type="text"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="e.g. Kyoto, Amalfi Coast, Udaipur"
                  required
                  className="h-11 border border-[#DED8CC] bg-[#F7F5F0] px-3.5 text-[14px] text-[#1E1D1B] placeholder:text-[#9A9488] focus:border-[#2C332B] focus:outline-none"
                />
              </label>

              <label className="lg:col-span-2 flex flex-col gap-1.5">
                <span className="text-[11px] font-medium tracking-[0.06em] text-[#69645B]">
                  {activeTab === 'hotels' ? 'Check-In' : 'Departure'}
                </span>
                <input
                  type="date"
                  value={departureDate}
                  onChange={(e) => setDepartureDate(e.target.value)}
                  className="h-11 border border-[#DED8CC] bg-[#F7F5F0] px-3 text-[13px] text-[#1E1D1B] tabular-nums focus:border-[#2C332B] focus:outline-none"
                />
              </label>

              <label className="lg:col-span-2 flex flex-col gap-1.5">
                <span className="text-[11px] font-medium tracking-[0.06em] text-[#69645B]">
                  {activeTab === 'hotels' ? 'Check-Out' : 'Return (Optional)'}
                </span>
                <input
                  type="date"
                  value={returnDate}
                  min={departureDate || undefined}
                  onChange={(e) => setReturnDate(e.target.value)}
                  className="h-11 border border-[#DED8CC] bg-[#F7F5F0] px-3 text-[13px] text-[#1E1D1B] tabular-nums focus:border-[#2C332B] focus:outline-none"
                />
              </label>

              <label className="lg:col-span-2 flex flex-col gap-1.5">
                <span className="text-[11px] font-medium tracking-[0.06em] text-[#69645B]">
                  {activeTab === 'hotels' ? 'Guests' : 'Travellers'}
                </span>
                <select
                  value={travellers}
                  onChange={(e) => setTravellers(Number(e.target.value))}
                  className="h-11 border border-[#DED8CC] bg-[#F7F5F0] px-3 text-[13px] text-[#1E1D1B] tabular-nums focus:border-[#2C332B] focus:outline-none"
                >
                  {[1, 2, 3, 4, 5, 6, 8].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'Guest' : 'Guests'}
                    </option>
                  ))}
                </select>
              </label>

              {activeTab === 'hotels' ? (
                <label className="lg:col-span-4 flex flex-col gap-1.5">
                  <span className="text-[11px] font-medium tracking-[0.06em] text-[#69645B]">
                    Stay Style
                  </span>
                  <select
                    value={stayType}
                    onChange={(e) => setStayType(e.target.value)}
                    className="h-11 border border-[#DED8CC] bg-[#F7F5F0] px-3 text-[13px] text-[#1E1D1B] focus:border-[#2C332B] focus:outline-none"
                  >
                    <option>Luxury Hotels &amp; Boutique Resorts</option>
                    <option>Heritage Palaces &amp; Villas</option>
                    <option>Homestays &amp; Local Retreats</option>
                    <option>Well-Rated Budget Stays</option>
                  </select>
                </label>
              ) : (
                <label className="lg:col-span-4 flex flex-col gap-1.5">
                  <span className="text-[11px] font-medium tracking-[0.06em] text-[#69645B]">
                    {activeTab === 'buses' ? 'Seat Type Preference' : 'Cabin / Class'}
                  </span>
                  <select
                    value={travelClass}
                    onChange={(e) => setTravelClass(e.target.value)}
                    className="h-11 border border-[#DED8CC] bg-[#F7F5F0] px-3 text-[13px] text-[#1E1D1B] focus:border-[#2C332B] focus:outline-none"
                  >
                    {activeTab === 'flights' && (
                      <>
                        <option>Economy / Flexible</option>
                        <option>Premium Economy</option>
                        <option>Business Class</option>
                        <option>First Class</option>
                      </>
                    )}
                    {activeTab === 'trains' && (
                      <>
                        <option>Standard / Second Class</option>
                        <option>First Class / Executive</option>
                        <option>Sleeper / Overnight Cabin</option>
                        <option>Scenic Panorama Coach</option>
                      </>
                    )}
                    {activeTab === 'buses' && (
                      <>
                        <option>AC Seater / Express</option>
                        <option>AC Sleeper Coach</option>
                        <option>Luxury Volvo / Multi-Axle</option>
                        <option>Standard Intercity</option>
                      </>
                    )}
                  </select>
                </label>
              )}

              <div className="lg:col-span-8 flex items-end justify-end gap-3">
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex h-11 w-full sm:w-auto items-center justify-center gap-2 bg-[#2C332B] px-7 text-[13px] font-medium tracking-[0.04em] text-[#FCFAF7] transition-colors hover:bg-[#212720] disabled:opacity-60 whitespace-nowrap"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Searching Verified Providers…</span>
                    </>
                  ) : (
                    <>
                      <Search className="h-4 w-4" />
                      <span>Search {currentMeta.label}</span>
                    </>
                  )}
                </button>
              </div>
            </form>

            {savedNotice && (
              <div className="mt-5 border border-[#8A6D3B]/40 bg-[#F7F5F0] px-4 py-3 text-[13px] text-[#1E1D1B]">
                {savedNotice}
              </div>
            )}

            {/* Inline form to record an external booking reference in My Trips */}
            {refDrawerOpen && (
              <form
                onSubmit={handleRecordReference}
                className="mt-6 border border-[#DED8CC] bg-[#F7F5F0] p-5 md:p-6"
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-editorial text-xl text-[#1E1D1B]">
                    Track an External {currentMeta.label} Reference
                  </h3>
                  <button
                    type="button"
                    onClick={() => setRefDrawerOpen(false)}
                    className="text-[12px] text-[#69645B] hover:text-[#1E1D1B]"
                  >
                    Cancel
                  </button>
                </div>
                <p className="text-[12px] text-[#69645B] mb-4">
                  Save a planned route or paste a confirmation code issued directly by your airline,
                  rail carrier, bus operator, or hotel. We store it locally in My Trips without
                  claiming third-party verification.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <input
                    type="text"
                    value={refProvider}
                    onChange={(e) => setRefProvider(e.target.value)}
                    placeholder="Provider (e.g. Booking.com)"
                    className="h-10 border border-[#DED8CC] bg-[#FCFAF7] px-3 text-[13px] focus:border-[#2C332B] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={refCode}
                    onChange={(e) => setRefCode(e.target.value)}
                    placeholder="Booking code (optional)"
                    className="h-10 border border-[#DED8CC] bg-[#FCFAF7] px-3 text-[13px] tabular-nums focus:border-[#2C332B] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={refCost}
                    onChange={(e) => setRefCost(e.target.value)}
                    placeholder="Est. fare (e.g. $420)"
                    className="h-10 border border-[#DED8CC] bg-[#FCFAF7] px-3 text-[13px] tabular-nums focus:border-[#2C332B] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={refSummary}
                    onChange={(e) => setRefSummary(e.target.value)}
                    placeholder="Notes (e.g. Direct morning train)"
                    className="h-10 border border-[#DED8CC] bg-[#FCFAF7] px-3 text-[13px] focus:border-[#2C332B] focus:outline-none"
                  />
                </div>
                <div className="mt-4 flex justify-end">
                  <button
                    type="submit"
                    className="bg-[#2C332B] px-5 py-2 text-[12px] font-medium text-[#FCFAF7] hover:bg-[#212720]"
                  >
                    Save to My Trips
                  </button>
                </div>
              </form>
            )}

            {/* Error State */}
            {error && (
              <div
                role="alert"
                className="mt-6 flex items-start gap-3 border border-[#A6513B]/40 bg-[#FBF4F2] px-4 py-3.5 text-[13px] text-[#6E2C1B]"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Grounded AI Search Results */}
            {activeResult && (
              <div className="mt-8 border-t border-[#DED8CC] pt-8">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <h3 className="font-editorial text-2xl text-[#1E1D1B]">
                    {activeResult.groundedWithSearch
                      ? `Grounded ${currentMeta.label} Options`
                      : `${currentMeta.label} Overview & Guidance`}
                  </h3>
                  <span className="text-[12px] text-[#69645B] tabular-nums">
                    {activeResult.groundedWithSearch ? 'Google Search grounded' : 'Indicative overview'} · Updated {activeResult.queriedAt}
                  </span>
                </div>

                {activeResult.note && (
                  <p className="mb-4 border border-[#DED8CC] bg-[#F7F5F0] px-4 py-2.5 text-[12px] text-[#433F37]">
                    {activeResult.note}
                  </p>
                )}

                <div className="concierge-prose overflow-x-auto">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {activeResult.summary}
                  </ReactMarkdown>
                </div>

                {activeResult.sources.length > 0 && (
                  <div className="mt-6 border-t border-[#EFECE5] pt-5">
                    <p className="text-[12px] font-medium text-[#69645B] mb-3">
                      Verified Web Sources
                    </p>
                    <div className="flex flex-wrap gap-x-5 gap-y-2">
                      {activeResult.sources.map((src) => (
                        <a
                          key={src.url}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-[12px] text-[#2C332B] underline decoration-[#8A6D3B]/60 underline-offset-4 hover:text-[#8A6D3B]"
                        >
                          <span className="max-w-[260px] truncate">{src.title || src.url}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Direct External Booking Providers Strip */}
            <div className="mt-8 border-t border-[#DED8CC] pt-7">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <p className="text-[12px] font-medium tracking-[0.06em] text-[#69645B]">
                  Continue on Official Booking Partners
                </p>
                <span className="text-[12px] text-[#69645B]">
                  Live availability &amp; payment handled directly by each provider
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {providerLinks.map((provider) => (
                  <a
                    key={provider.name}
                    href={provider.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex flex-col justify-between border border-[#DED8CC] bg-[#F7F5F0] p-5 transition-colors hover:border-[#2C332B]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-editorial text-xl text-[#1E1D1B]">
                          {provider.name}
                        </span>
                        <ExternalLink className="h-3.5 w-3.5 text-[#69645B] group-hover:text-[#2C332B]" />
                      </div>
                      <p className="mt-1.5 text-[12px] leading-relaxed text-[#69645B]">
                        {provider.description}
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-[#DED8CC]/70 flex items-center justify-between text-[11px] font-medium text-[#2C332B]">
                      <span>{provider.type}</span>
                      <span>Open Site →</span>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
