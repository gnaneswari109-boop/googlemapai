import type { BookingCategory } from '../types/travel';

interface FooterProps {
  onSelectBookingTab: (tab: BookingCategory) => void;
}

export function Footer({ onSelectBookingTab }: FooterProps) {
  const jumpBooking = (tab: BookingCategory) => {
    onSelectBookingTab(tab);
    document.getElementById('bookings')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <footer className="bg-[#1E1D1B] text-[#EFECE5] pt-16 pb-10">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-14 border-b border-[#3A3732]">
          <div className="lg:col-span-4">
            <a
              href="#home"
              className="font-editorial text-3xl font-normal tracking-tight text-[#FCFAF7]"
            >
              Google Maps AI
            </a>
            <p className="mt-4 max-w-xs text-[13px] leading-relaxed text-[#B9B2A6]">
              An editorial travel discovery and intelligent journey planning studio combining live
              Google Maps routing with grounded AI itineraries and verified provider redirects.
            </p>
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-[12px] font-medium tracking-[0.08em] text-[#D4B47C] mb-4">
              Explore
            </h3>
            <ul className="space-y-2.5 text-[13px] text-[#CFC9BE]">
              <li>
                <a href="#explore" className="hover:text-white transition-colors">
                  Destinations
                </a>
              </li>
              <li>
                <a href="#stays" className="hover:text-white transition-colors">
                  Accommodations
                </a>
              </li>
              <li>
                <a href="#maps" className="hover:text-white transition-colors">
                  Interactive Maps
                </a>
              </li>
              <li>
                <a href="#concierge" className="hover:text-white transition-colors">
                  AI Travel Concierge
                </a>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-[12px] font-medium tracking-[0.08em] text-[#D4B47C] mb-4">
              Travel Services
            </h3>
            <ul className="space-y-2.5 text-[13px] text-[#CFC9BE]">
              <li>
                <button
                  type="button"
                  onClick={() => jumpBooking('flights')}
                  className="hover:text-white transition-colors"
                >
                  Flights
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => jumpBooking('trains')}
                  className="hover:text-white transition-colors"
                >
                  Trains
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => jumpBooking('buses')}
                  className="hover:text-white transition-colors"
                >
                  Buses &amp; Coaches
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => jumpBooking('hotels')}
                  className="hover:text-white transition-colors"
                >
                  Hotels &amp; Resorts
                </button>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-[12px] font-medium tracking-[0.08em] text-[#D4B47C] mb-4">
              Company
            </h3>
            <ul className="space-y-2.5 text-[13px] text-[#CFC9BE]">
              <li>
                <a href="#home" className="hover:text-white transition-colors">
                  About Us
                </a>
              </li>
              <li>
                <a href="#my-trips" className="hover:text-white transition-colors">
                  My Trips
                </a>
              </li>
              <li>
                <a href="mailto:concierge@googlemaps-ai.example" className="hover:text-white transition-colors">
                  Contact
                </a>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-[12px] font-medium tracking-[0.08em] text-[#D4B47C] mb-4">
              Legal &amp; Social
            </h3>
            <ul className="space-y-2.5 text-[13px] text-[#CFC9BE]">
              <li>
                <a
                  href="https://policies.google.com/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  Privacy Policy
                </a>
              </li>
              <li>
                <a
                  href="https://cloud.google.com/maps-platform/terms?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  Terms &amp; Maps ToS
                </a>
              </li>
              <li className="pt-2 flex items-center gap-4 text-[12px] text-[#B9B2A6]">
                <a
                  href="https://www.instagram.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  Instagram
                </a>
                <a
                  href="https://x.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  X
                </a>
                <a
                  href="https://www.youtube.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  YouTube
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-7 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-[#9A9488]">
          <span>© {new Date().getFullYear()} Google Maps AI. All rights reserved.</span>
          <span>Live place details &amp; routing powered by Google Maps Platform.</span>
        </div>
      </div>
    </footer>
  );
}
