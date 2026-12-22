import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Menu, User, X } from 'lucide-react';
import type { BookingCategory, TravellerProfile } from '../types/travel';

interface NavbarProps {
  profile: TravellerProfile;
  savedTripsCount: number;
  onSelectBookingTab: (tab: BookingCategory) => void;
  onOpenProfile: () => void;
}

const BOOKING_LINKS: Array<{ id: BookingCategory; label: string; hint: string }> = [
  { id: 'flights', label: 'Flights', hint: 'Airlines & schedules' },
  { id: 'trains', label: 'Trains', hint: 'Rail classes & fares' },
  { id: 'buses', label: 'Buses', hint: 'Coaches & seat types' },
  { id: 'hotels', label: 'Hotels', hint: 'Stays & resorts' },
];

export function Navbar({
  profile,
  savedTripsCount,
  onSelectBookingTab,
  onOpenProfile,
}: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleBookingJump = (tab: BookingCategory) => {
    onSelectBookingTab(tab);
    setDropdownOpen(false);
    setMobileMenuOpen(false);
    const el = document.getElementById('bookings');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const navTextClass = scrolled
    ? 'text-[#1E1D1B] hover:text-[#8A6D3B]'
    : 'text-[#FCFAF7]/95 hover:text-white';

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-colors duration-200 ${
        scrolled
          ? 'bg-[#F7F5F0]/95 backdrop-blur-md border-b border-[#DED8CC]'
          : 'bg-gradient-to-b from-[#1A1916]/65 via-[#1A1916]/30 to-transparent'
      }`}
    >
      <div className="mx-auto flex h-16 md:h-20 max-w-7xl items-center justify-between gap-8 px-6 lg:px-10">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#home"
          className={`font-editorial text-2xl md:text-[26px] font-medium tracking-tight whitespace-nowrap shrink-0 transition-colors ${
            scrolled ? 'text-[#1E1D1B]' : 'text-[#FCFAF7]'
          }`}
        >
          Google Maps AI
        </a>

        {/* Zone 2: Concise single-line nav links */}
        <nav
          aria-label="Primary"
          className="hidden lg:flex items-center gap-7 text-[13px] font-medium tracking-[0.02em]"
        >
          <a
            href="#home"
            className={`whitespace-nowrap shrink-0 transition-colors ${navTextClass}`}
          >
            Home
          </a>
          <a
            href="#explore"
            className={`whitespace-nowrap shrink-0 transition-colors ${navTextClass}`}
          >
            Explore
          </a>

          <div ref={dropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setDropdownOpen((open) => !open)}
              aria-expanded={dropdownOpen}
              className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${navTextClass}`}
            >
              <span>Travel Desk</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-150 ${
                  dropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {dropdownOpen && (
              <div
                role="menu"
                className="absolute left-0 top-full mt-3 w-56 bg-[#FCFAF7] border border-[#DED8CC] py-2 shadow-lg"
              >
                {BOOKING_LINKS.map((item) => (
                  <button
                    key={item.id}
                    role="menuitem"
                    type="button"
                    onClick={() => handleBookingJump(item.id)}
                    className="flex w-full flex-col items-start px-4 py-2.5 text-left transition-colors hover:bg-[#EFECE5]"
                  >
                    <span className="text-[13px] font-medium text-[#1E1D1B]">
                      {item.label}
                    </span>
                    <span className="text-[11px] text-[#69645B]">{item.hint}</span>
                  </button>
                ))}
                <div className="my-1.5 border-t border-[#DED8CC]" />
                <a
                  href="#stays"
                  onClick={() => setDropdownOpen(false)}
                  className="block px-4 py-2 text-[13px] text-[#1E1D1B] transition-colors hover:bg-[#EFECE5]"
                >
                  Accommodations
                </a>
                <a
                  href="#maps"
                  onClick={() => setDropdownOpen(false)}
                  className="block px-4 py-2 text-[13px] text-[#1E1D1B] transition-colors hover:bg-[#EFECE5]"
                >
                  Interactive Maps
                </a>
              </div>
            )}
          </div>

          <a
            href="#concierge"
            className={`whitespace-nowrap shrink-0 transition-colors ${navTextClass}`}
          >
            Plan Your Trip
          </a>
          <a
            href="#my-trips"
            className={`whitespace-nowrap shrink-0 transition-colors ${navTextClass}`}
          >
            My Trips{savedTripsCount > 0 ? ` (${savedTripsCount})` : ''}
          </a>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenProfile}
            className={`hidden sm:inline-flex items-center gap-2 px-4 py-2 text-[12px] font-medium tracking-[0.04em] whitespace-nowrap shrink-0 transition-colors ${
              scrolled
                ? 'bg-[#2C332B] text-[#FCFAF7] hover:bg-[#212720]'
                : 'bg-[#FCFAF7] text-[#1E1D1B] hover:bg-[#EFECE5]'
            }`}
          >
            <User className="h-3.5 w-3.5" />
            <span>{profile.signedIn && profile.name ? profile.name.split(' ')[0] : 'Sign In'}</span>
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileMenuOpen((v) => !v)}
            className={`inline-flex lg:hidden h-10 w-10 items-center justify-center transition-colors ${
              scrolled ? 'text-[#1E1D1B]' : 'text-[#FCFAF7]'
            }`}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#FCFAF7] border-b border-[#DED8CC] px-6 py-5 shadow-md">
          <nav className="flex flex-col divide-y divide-[#EFECE5] text-[14px] text-[#1E1D1B]">
            <a
              href="#home"
              onClick={() => setMobileMenuOpen(false)}
              className="py-3 min-h-[44px] flex items-center"
            >
              Home
            </a>
            <a
              href="#explore"
              onClick={() => setMobileMenuOpen(false)}
              className="py-3 min-h-[44px] flex items-center"
            >
              Explore Destinations
            </a>
            <a
              href="#concierge"
              onClick={() => setMobileMenuOpen(false)}
              className="py-3 min-h-[44px] flex items-center"
            >
              Plan Your Trip
            </a>
            <div className="py-3">
              <div className="mb-2 text-[12px] text-[#69645B]">Travel Bookings</div>
              <div className="grid grid-cols-2 gap-2">
                {BOOKING_LINKS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleBookingJump(item.id)}
                    className="min-h-[44px] border border-[#DED8CC] bg-[#F7F5F0] px-3 text-left text-[13px] font-medium text-[#1E1D1B] hover:border-[#2C332B]"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
            <a
              href="#stays"
              onClick={() => setMobileMenuOpen(false)}
              className="py-3 min-h-[44px] flex items-center"
            >
              Accommodations
            </a>
            <a
              href="#maps"
              onClick={() => setMobileMenuOpen(false)}
              className="py-3 min-h-[44px] flex items-center"
            >
              Google Maps Explorer
            </a>
            <a
              href="#my-trips"
              onClick={() => setMobileMenuOpen(false)}
              className="py-3 min-h-[44px] flex items-center justify-between"
            >
              <span>My Trips</span>
              {savedTripsCount > 0 && (
                <span className="text-[12px] text-[#69645B] tabular-nums">{savedTripsCount}</span>
              )}
            </a>
            <div className="pt-4">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenProfile();
                }}
                className="w-full min-h-[44px] bg-[#2C332B] px-4 py-2.5 text-[13px] font-medium text-[#FCFAF7]"
              >
                {profile.signedIn && profile.name ? `Profile · ${profile.name}` : 'Sign In / Profile'}
              </button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
