import { useEffect, useState, type FormEvent } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  AlertCircle,
  BookmarkCheck,
  BookmarkPlus,
  Compass,
  ExternalLink,
  Loader2,
  MapPin,
  Send,
} from 'lucide-react';
import { buildGoogleMapsDirectionsUrl } from '../data/destinations';
import type {
  ConciergeMessage,
  GroundedPlace,
  SavedTrip,
  SearchQuery,
} from '../types/travel';

interface AiConciergeSectionProps {
  globalQuery: SearchQuery;
  mapCoordinates?: { lat: number; lng: number } | null;
  onSaveTrip: (trip: SavedTrip) => void;
  onVisualizeRoute: (origin: string, destination: string) => void;
}

const INTEREST_PRESETS = [
  'Heritage & Architecture',
  'Fine Dining & Local Cafes',
  'Scenic Coastal & Nature',
  'Art, Museums & Culture',
  'Quiet Wellness Retreats',
  'Boutique Shopping',
];

export function AiConciergeSection({
  globalQuery,
  mapCoordinates,
  onSaveTrip,
  onVisualizeRoute,
}: AiConciergeSectionProps) {
  const [origin, setOrigin] = useState(globalQuery.origin);
  const [destination, setDestination] = useState(globalQuery.destination);
  const [startDate, setStartDate] = useState(globalQuery.departureDate);
  const [endDate, setEndDate] = useState(globalQuery.returnDate);
  const [travellers, setTravellers] = useState(globalQuery.travellers);
  const [budget, setBudget] = useState(globalQuery.budget || 'Balanced Luxury');
  const [selectedInterests, setSelectedInterests] = useState<string[]>([
    'Heritage & Architecture',
    'Fine Dining & Local Cafes',
  ]);
  const [preferences, setPreferences] = useState(globalQuery.preferences || '');

  const [messages, setMessages] = useState<ConciergeMessage[]>([]);
  const [followUp, setFollowUp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [groundingNote, setGroundingNote] = useState<string | null>(null);
  const [savedLatest, setSavedLatest] = useState(false);

  useEffect(() => {
    setOrigin(globalQuery.origin);
    setDestination(globalQuery.destination);
    setStartDate(globalQuery.departureDate);
    setEndDate(globalQuery.returnDate);
    setTravellers(globalQuery.travellers);
  }, [
    globalQuery.origin,
    globalQuery.destination,
    globalQuery.departureDate,
    globalQuery.returnDate,
    globalQuery.travellers,
  ]);

  const toggleInterest = (label: string) => {
    setSelectedInterests((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  };

  const requestPlan = async (followUpText?: string) => {
    const cleanDest = destination.trim();
    if (!cleanDest && !followUpText) {
      setError('Please enter a destination for your itinerary.');
      return;
    }

    setLoading(true);
    setError(null);
    setSavedLatest(false);

    const userDisplayText = followUpText
      ? followUpText
      : `Plan a ${travellers}-guest journey${origin.trim() ? ` from ${origin.trim()}` : ''} to ${cleanDest}${
          startDate ? ` (${startDate}${endDate ? ` – ${endDate}` : ''})` : ''
        } · Budget: ${budget}`;

    const userMsg: ConciergeMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: userDisplayText,
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextHistory = followUpText ? [...messages] : [];
    setMessages(followUpText ? [...messages, userMsg] : [userMsg]);

    try {
      const response = await fetch('/api/concierge/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          origin: origin.trim(),
          destination: cleanDest,
          startDate,
          endDate,
          travellers,
          budget,
          interests: selectedInterests.join(', '),
          preferences: preferences.trim(),
          followUpMessage: followUpText || '',
          history: nextHistory.map((m) => ({ role: m.role, text: m.text })),
          latitude: mapCoordinates?.lat,
          longitude: mapCoordinates?.lng,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Could not generate itinerary. Please retry.');
      }

      setGroundingNote(typeof data.note === 'string' ? data.note : null);

      const assistantMsg: ConciergeMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: data.text,
        places: Array.isArray(data.places) ? data.places : [],
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, assistantMsg]);
      setFollowUp('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI Travel Concierge.');
    } finally {
      setLoading(false);
    }
  };

  const handleBriefSubmit = (e: FormEvent) => {
    e.preventDefault();
    void requestPlan();
  };

  const handleFollowUpSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = followUp.trim();
    if (!cleaned || loading) return;
    void requestPlan(cleaned);
  };

  const latestAssistant = [...messages].reverse().find((m) => m.role === 'assistant');

  const handleSaveLatestTrip = () => {
    if (!latestAssistant) return;
    const allPlacesMap: Record<string, GroundedPlace> = {};
    for (const msg of messages) {
      for (const p of msg.places ?? []) {
        if (p.url) allPlacesMap[p.url] = p;
      }
    }

    onSaveTrip({
      id: `trip-${Date.now()}`,
      title: destination.trim() ? `${destination.trim()} Journey` : 'Curated Itinerary',
      origin: origin.trim(),
      destination: destination.trim() || 'Selected Destination',
      startDate: startDate || 'Flexible',
      endDate: endDate || 'Flexible',
      travellers,
      budget,
      itineraryMarkdown: latestAssistant.text,
      places: Object.values(allPlacesMap).slice(0, 12),
      estimatedExpenseNote: `${budget} · Verify live fares with providers`,
      bookingReferences: [],
      savedAt: new Date().toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    });
    setSavedLatest(true);
  };

  return (
    <section id="concierge" className="bg-[#FCFAF7] py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Brief Form */}
          <div className="lg:col-span-5">
            <p className="text-[12px] font-medium tracking-[0.1em] text-[#8A6D3B] mb-2">
              Private Planning Desk
            </p>
            <h2 className="font-editorial text-[clamp(2rem,3.4vw,3rem)] font-normal leading-[1.1] text-[#1E1D1B]">
              Your Personal AI Travel Concierge
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#69645B]">
              Tell us where you want to go. Let AI organize the journey — with transportation
              comparisons, day-wise itineraries, attractions, dining, estimated expenses, and
              grounded Google Maps links.
            </p>

            <form
              onSubmit={handleBriefSubmit}
              className="mt-8 space-y-5 border border-[#DED8CC] bg-[#F7F5F0] p-6 md:p-7"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-medium tracking-[0.06em] text-[#69645B]">
                    Starting Location
                  </span>
                  <input
                    type="text"
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                    placeholder="e.g. Mumbai, London, NYC"
                    className="h-11 border border-[#DED8CC] bg-[#FCFAF7] px-3.5 text-[14px] text-[#1E1D1B] placeholder:text-[#9A9488] focus:border-[#2C332B] focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-medium tracking-[0.06em] text-[#69645B]">
                    Destination
                  </span>
                  <input
                    type="text"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="e.g. Kyoto, Japan"
                    required
                    className="h-11 border border-[#DED8CC] bg-[#FCFAF7] px-3.5 text-[14px] text-[#1E1D1B] placeholder:text-[#9A9488] focus:border-[#2C332B] focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-medium tracking-[0.06em] text-[#69645B]">
                    Start Date
                  </span>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="h-11 border border-[#DED8CC] bg-[#FCFAF7] px-3 text-[13px] text-[#1E1D1B] tabular-nums focus:border-[#2C332B] focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-medium tracking-[0.06em] text-[#69645B]">
                    End Date
                  </span>
                  <input
                    type="date"
                    value={endDate}
                    min={startDate || undefined}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="h-11 border border-[#DED8CC] bg-[#FCFAF7] px-3 text-[13px] text-[#1E1D1B] tabular-nums focus:border-[#2C332B] focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-medium tracking-[0.06em] text-[#69645B]">
                    Budget Tier
                  </span>
                  <select
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    className="h-11 border border-[#DED8CC] bg-[#FCFAF7] px-3 text-[13px] text-[#1E1D1B] focus:border-[#2C332B] focus:outline-none"
                  >
                    <option>Essential / Value</option>
                    <option>Comfort Mid-Range</option>
                    <option>Balanced Luxury</option>
                    <option>Ultra-Luxury Estate</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-medium tracking-[0.06em] text-[#69645B]">
                    Travellers
                  </span>
                  <select
                    value={travellers}
                    onChange={(e) => setTravellers(Number(e.target.value))}
                    className="h-11 border border-[#DED8CC] bg-[#FCFAF7] px-3 text-[13px] text-[#1E1D1B] tabular-nums focus:border-[#2C332B] focus:outline-none"
                  >
                    {[1, 2, 3, 4, 5, 6, 8].map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? 'Guest' : 'Guests'}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div>
                <span className="block text-[11px] font-medium tracking-[0.06em] text-[#69645B] mb-2">
                  Interests
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {INTEREST_PRESETS.map((interest) => {
                    const selected = selectedInterests.includes(interest);
                    return (
                      <button
                        key={interest}
                        type="button"
                        onClick={() => toggleInterest(interest)}
                        aria-pressed={selected}
                        className={`px-3 py-2 text-left text-[12px] border transition-colors ${
                          selected
                            ? 'bg-[#2C332B] text-[#FCFAF7] border-[#2C332B]'
                            : 'bg-[#FCFAF7] text-[#433F37] border-[#DED8CC] hover:border-[#2C332B]'
                        }`}
                      >
                        {interest}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="text-[11px] font-medium tracking-[0.06em] text-[#69645B]">
                  Travel Preferences &amp; Notes
                </span>
                <textarea
                  value={preferences}
                  onChange={(e) => setPreferences(e.target.value)}
                  rows={2}
                  placeholder="Slow pace, direct trains preferred, vegetarian fine dining, lakeside stay..."
                  className="border border-[#DED8CC] bg-[#FCFAF7] px-3.5 py-2.5 text-[13px] text-[#1E1D1B] placeholder:text-[#9A9488] focus:border-[#2C332B] focus:outline-none resize-none"
                />
              </label>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 inline-flex items-center justify-center gap-2 bg-[#2C332B] px-6 text-[13px] font-medium tracking-[0.05em] text-[#FCFAF7] transition-colors hover:bg-[#212720] disabled:opacity-60"
              >
                {loading && messages.length <= 1 ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Crafting Your Itinerary…</span>
                  </>
                ) : (
                  <>
                    <Compass className="h-4 w-4" />
                    <span>Compose Travel Plan</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Right Conversational Itinerary Canvas */}
          <div className="lg:col-span-7 flex flex-col border border-[#DED8CC] bg-[#F7F5F0] min-h-[600px]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DED8CC] bg-[#FCFAF7] px-6 py-4">
              <div>
                <h3 className="font-editorial text-2xl text-[#1E1D1B]">
                  Itinerary &amp; Concierge Journal
                </h3>
                <p className="text-[12px] text-[#69645B]">
                  Grounded with Google Maps places, routes, and review snippets
                </p>
              </div>

              {latestAssistant && (
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onVisualizeRoute(origin.trim(), destination.trim())}
                    className="inline-flex items-center gap-1.5 border border-[#DED8CC] bg-[#F7F5F0] px-3 py-2 text-[12px] font-medium text-[#1E1D1B] hover:border-[#2C332B] transition-colors whitespace-nowrap"
                  >
                    <MapPin className="h-3.5 w-3.5 text-[#8A6D3B]" />
                    <span>View on Map</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveLatestTrip}
                    disabled={savedLatest}
                    className="inline-flex items-center gap-1.5 bg-[#2C332B] px-3.5 py-2 text-[12px] font-medium text-[#FCFAF7] hover:bg-[#212720] disabled:opacity-80 transition-colors whitespace-nowrap"
                  >
                    {savedLatest ? (
                      <>
                        <BookmarkCheck className="h-3.5 w-3.5" />
                        <span>Saved</span>
                      </>
                    ) : (
                      <>
                        <BookmarkPlus className="h-3.5 w-3.5" />
                        <span>Save Trip</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6 max-h-[680px]">
              {messages.length === 0 && !loading && (
                <div className="flex h-full min-h-[380px] flex-col items-center justify-center text-center px-6">
                  <Compass className="h-9 w-9 text-[#8A6D3B] stroke-[1.35] mb-4" />
                  <h4 className="font-editorial text-3xl text-[#1E1D1B] mb-2">
                    Where shall we begin?
                  </h4>
                  <p className="max-w-md text-[14px] leading-relaxed text-[#69645B]">
                    Share your starting point, destination, dates, and travel style on the left.
                    Your concierge will assemble transport comparisons, curated stays, day-by-day
                    timing, dining, expense guidance, and Google Maps route links.
                  </p>
                  <div className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-[12px] text-[#69645B]">
                    <span>Transportation Matrix</span>
                    <span aria-hidden="true">·</span>
                    <span>Day-Wise Rhythm</span>
                    <span aria-hidden="true">·</span>
                    <span>Google Maps Places</span>
                  </div>
                </div>
              )}

              {messages.map((msg) => (
                <article
                  key={msg.id}
                  className={
                    msg.role === 'user'
                      ? 'ml-auto max-w-xl bg-[#2C332B] text-[#FCFAF7] px-5 py-3.5'
                      : 'bg-[#FCFAF7] border border-[#DED8CC] p-6 md:p-7'
                  }
                >
                  <div
                    className={`flex items-center justify-between gap-4 text-[11px] mb-2 ${
                      msg.role === 'user' ? 'text-[#EFECE5]/75' : 'text-[#69645B]'
                    }`}
                  >
                    <span>{msg.role === 'user' ? 'Your Brief' : 'AI Travel Concierge'}</span>
                    <span className="tabular-nums">{msg.createdAt}</span>
                  </div>

                  {msg.role === 'user' ? (
                    <p className="text-[14px] leading-relaxed">{msg.text}</p>
                  ) : (
                    <>
                      <div className="concierge-prose overflow-x-auto">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.text}</ReactMarkdown>
                      </div>

                      {msg.places && msg.places.length > 0 && (
                        <div className="mt-6 border-t border-[#EFECE5] pt-5">
                          <p className="text-[12px] font-medium text-[#1E1D1B] mb-3">
                            Google Maps Grounded Places
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {msg.places.slice(0, 8).map((place) => (
                              <a
                                key={place.url}
                                href={place.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="group border border-[#DED8CC] bg-[#F7F5F0] p-3.5 transition-colors hover:border-[#2C332B]"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <span className="text-[13px] font-medium text-[#1E1D1B] group-hover:text-[#8A6D3B] line-clamp-1">
                                    {place.name || 'Open in Google Maps'}
                                  </span>
                                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#69645B] mt-0.5" />
                                </div>
                                {place.reviewSnippets && place.reviewSnippets.length > 0 && (
                                  <p className="mt-1.5 text-[11px] leading-relaxed text-[#69645B] line-clamp-2">
                                    “{place.reviewSnippets[0]}”
                                  </p>
                                )}
                              </a>
                            ))}
                          </div>
                        </div>
                      )}

                      {origin.trim() && destination.trim() && (
                        <div className="mt-5 pt-4 border-t border-[#EFECE5] flex flex-wrap items-center gap-4 text-[12px]">
                          <a
                            href={buildGoogleMapsDirectionsUrl(origin, destination, 'driving')}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-[#2C332B] underline decoration-[#8A6D3B]/60 underline-offset-4 hover:text-[#8A6D3B]"
                          >
                            <span>Open Driving Route</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                          <a
                            href={buildGoogleMapsDirectionsUrl(origin, destination, 'transit')}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-[#2C332B] underline decoration-[#8A6D3B]/60 underline-offset-4 hover:text-[#8A6D3B]"
                          >
                            <span>Open Transit Directions</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      )}
                    </>
                  )}
                </article>
              ))}

              {loading && (
                <div className="flex items-center gap-3 border border-[#DED8CC] bg-[#FCFAF7] px-5 py-4 text-[13px] text-[#69645B]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#8A6D3B]" />
                  <span>Grounding places, routes, and timing with Google Maps…</span>
                </div>
              )}

              {groundingNote && (
                <div className="border border-[#DED8CC] bg-[#EFECE5] px-4 py-3 text-[12px] text-[#433F37]">
                  {groundingNote}
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-3 border border-[#A6513B]/40 bg-[#FBF4F2] px-4 py-3.5 text-[13px] text-[#6E2C1B]"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}
            </div>

            {/* Follow-up refinement input */}
            <form
              onSubmit={handleFollowUpSubmit}
              className="flex items-center gap-3 border-t border-[#DED8CC] bg-[#FCFAF7] px-4 py-3.5"
            >
              <input
                type="text"
                value={followUp}
                onChange={(e) => setFollowUp(e.target.value)}
                placeholder="Ask to adjust pace, swap a hotel area, add vegan dining, or shorten to 3 days…"
                className="flex-1 bg-transparent px-2 text-[13px] text-[#1E1D1B] placeholder:text-[#9A9488] focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !followUp.trim()}
                className="inline-flex h-10 items-center gap-2 bg-[#2C332B] px-4 text-[12px] font-medium text-[#FCFAF7] transition-colors hover:bg-[#212720] disabled:opacity-45 whitespace-nowrap"
              >
                <span>Refine</span>
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
