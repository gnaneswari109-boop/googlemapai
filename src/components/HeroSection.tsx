import { useState, type FormEvent } from 'react';
import { ArrowDownRight, Calendar, MapPin, Search, Users } from 'lucide-react';
import { MEDIA_ASSETS } from '../data/destinations';
import type { SearchQuery } from '../types/travel';

interface HeroSectionProps {
  query: SearchQuery;
  onSearch: (next: SearchQuery) => void;
}

export function HeroSection({ query, onSearch }: HeroSectionProps) {
  const [origin, setOrigin] = useState(query.origin);
  const [destination, setDestination] = useState(query.destination);
  const [departureDate, setDepartureDate] = useState(query.departureDate);
  const [returnDate, setReturnDate] = useState(query.returnDate);
  const [travellers, setTravellers] = useState(query.travellers);
  const [imageError, setImageError] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanedDest = destination.trim() || 'Amalfi Coast, Italy';
    onSearch({
      ...query,
      origin: origin.trim(),
      destination: cleanedDest,
      departureDate,
      returnDate,
      travellers: Math.max(1, Math.min(12, Number(travellers) || 2)),
    });
    const el = document.getElementById('bookings');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      id="home"
      className="relative min-h-[92vh] w-full flex flex-col justify-end overflow-hidden bg-[#2C332B]"
    >
      {/* Background photograph with safe CSS fallback */}
      {!imageError ? (
        <img
          src={MEDIA_ASSETS.heroCastleResort}
          alt="Golden hour coastal stone castle resort overlooking the turquoise sea"
          referrerPolicy="no-referrer"
          onError={() => setImageError(true)}
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#2C332B] via-[#3F4238] to-[#8A6D3B]"
        />
      )}

      {/* Measured contrast scrim */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#161512]/88 via-[#161512]/42 to-[#161512]/28"
      />

      <div className="relative z-10 mx-auto w-full max-w-7xl px-6 lg:px-10 pt-36 pb-12 md:pb-16">
        <div className="max-w-3xl animate-fade-rise">
          <p className="text-[12px] font-medium tracking-[0.14em] text-[#E6DFD2]/90 mb-4">
            Google Maps AI · Curated Travel &amp; Concierge
          </p>
          <h1 className="font-editorial text-[clamp(2.75rem,5.6vw,5rem)] leading-[1.03] font-normal text-[#FCFAF7] tracking-[-0.01em]">
            Your Journey Begins Here.
          </h1>
          <p className="mt-5 max-w-xl text-[15px] md:text-[17px] leading-relaxed text-[#EFECE5]/90">
            Discover extraordinary destinations, plan unforgettable journeys and book your entire
            trip with AI.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-6 animate-fade-rise-delayed">
            <a
              href="#explore"
              className="inline-flex items-center gap-2 text-[13px] font-medium tracking-[0.04em] text-[#FCFAF7] border-b border-[#FCFAF7]/60 pb-1 transition-colors hover:border-[#D4B47C] hover:text-[#EFECE5]"
            >
              <span>Explore Destinations</span>
              <ArrowDownRight className="h-4 w-4" />
            </a>
            <a
              href="#concierge"
              className="inline-flex items-center gap-2 text-[13px] font-medium tracking-[0.04em] text-[#E6DFD2]/90 hover:text-white transition-colors"
            >
              <span>Open AI Travel Concierge</span>
            </a>
          </div>
        </div>

        {/* Architectural Travel Search Bar */}
        <form
          onSubmit={handleSubmit}
          aria-label="Search trips and journeys"
          className="mt-10 md:mt-12 bg-[#FCFAF7] border border-[#DED8CC] shadow-xl animate-fade-rise-slow"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-[#DED8CC]">
            {/* Starting location */}
            <label className="lg:col-span-3 flex flex-col justify-center px-5 py-4 focus-within:bg-[#F7F5F0] transition-colors">
              <span className="flex items-center gap-1.5 text-[11px] font-medium tracking-[0.08em] text-[#69645B] mb-1">
                <MapPin className="h-3.5 w-3.5 text-[#8A6D3B]" />
                Starting Location
              </span>
              <input
                type="text"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                placeholder="City or airport"
                className="w-full bg-transparent text-[14px] font-medium text-[#1E1D1B] placeholder:text-[#9A9488] focus:outline-none"
              />
            </label>

            {/* Destination */}
            <label className="lg:col-span-3 flex flex-col justify-center px-5 py-4 focus-within:bg-[#F7F5F0] transition-colors md:border-t lg:border-t-0 border-[#DED8CC]">
              <span className="flex items-center gap-1.5 text-[11px] font-medium tracking-[0.08em] text-[#69645B] mb-1">
                <MapPin className="h-3.5 w-3.5 text-[#2C332B]" />
                Destination
              </span>
              <input
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="Where would you like to go?"
                className="w-full bg-transparent text-[14px] font-medium text-[#1E1D1B] placeholder:text-[#9A9488] focus:outline-none"
              />
            </label>

            {/* Departure date */}
            <label className="lg:col-span-2 flex flex-col justify-center px-4 py-4 focus-within:bg-[#F7F5F0] transition-colors">
              <span className="flex items-center gap-1.5 text-[11px] font-medium tracking-[0.08em] text-[#69645B] mb-1">
                <Calendar className="h-3.5 w-3.5 text-[#69645B]" />
                Departure
              </span>
              <input
                type="date"
                value={departureDate}
                onChange={(e) => setDepartureDate(e.target.value)}
                className="w-full bg-transparent text-[13px] font-medium text-[#1E1D1B] tabular-nums focus:outline-none"
              />
            </label>

            {/* Return date */}
            <label className="lg:col-span-2 flex flex-col justify-center px-4 py-4 focus-within:bg-[#F7F5F0] transition-colors">
              <span className="flex items-center gap-1.5 text-[11px] font-medium tracking-[0.08em] text-[#69645B] mb-1">
                <Calendar className="h-3.5 w-3.5 text-[#69645B]" />
                Return
              </span>
              <input
                type="date"
                value={returnDate}
                min={departureDate || undefined}
                onChange={(e) => setReturnDate(e.target.value)}
                className="w-full bg-transparent text-[13px] font-medium text-[#1E1D1B] tabular-nums focus:outline-none"
              />
            </label>

            {/* Travellers + Search */}
            <div className="lg:col-span-2 flex items-stretch divide-x divide-[#DED8CC] md:col-span-2 lg:col-span-2">
              <label className="flex-1 flex flex-col justify-center px-4 py-4 focus-within:bg-[#F7F5F0] transition-colors">
                <span className="flex items-center gap-1.5 text-[11px] font-medium tracking-[0.08em] text-[#69645B] mb-1">
                  <Users className="h-3.5 w-3.5 text-[#69645B]" />
                  Guests
                </span>
                <select
                  value={travellers}
                  onChange={(e) => setTravellers(Number(e.target.value))}
                  className="w-full bg-transparent text-[13px] font-medium text-[#1E1D1B] tabular-nums focus:outline-none"
                >
                  {[1, 2, 3, 4, 5, 6, 8].map((count) => (
                    <option key={count} value={count}>
                      {count} {count === 1 ? 'Guest' : 'Guests'}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 bg-[#2C332B] px-5 lg:px-6 text-[12px] font-medium tracking-[0.06em] text-[#FCFAF7] transition-colors hover:bg-[#212720] whitespace-nowrap shrink-0"
              >
                <Search className="h-4 w-4" />
                <span className="lg:hidden xl:inline">Search</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
