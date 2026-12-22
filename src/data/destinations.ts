import type { BookingCategory, CuratedDestination } from '../types/travel';

// Exact paths generated via generate_image in this session
export const MEDIA_ASSETS = {
  heroCastleResort: '/src/assets/images/hero_luxury_resort_1797952074691.jpg',
  kyotoSanctuary: '/src/assets/images/dest_kyoto_sanctuary_1797952074490.jpg',
  amalfiCoast: '/src/assets/images/dest_amalfi_coast_1797952076358.jpg',
  swissAlps: '/src/assets/images/dest_swiss_alps_1797952075201.jpg',
  udaipurPalace: '/src/assets/images/dest_udaipur_palace_1797952075372.jpg',
  boutiqueVilla: '/src/assets/images/stay_boutique_villa_1797952074781.jpg',
};

export const CURATED_DESTINATIONS: CuratedDestination[] = [
  {
    id: 'amalfi-coast',
    name: 'Amalfi Coast',
    region: 'Campania',
    country: 'Italy',
    description: 'Limestone cliffs, terraced lemon groves, and sea-facing sanctuaries suspended above the Tyrrhenian coast.',
    editorialNote: 'Coastal Heritage',
    categories: ['popular', 'trending', 'international', 'recommended'],
    image: MEDIA_ASSETS.amalfiCoast,
    coordinates: { lat: 40.6333, lng: 14.6029 },
    bestSeason: 'May – October',
    idealStay: '4 – 6 Nights',
    suggestedBudget: 'Mid-Luxury to Luxury',
    highlights: ['Ravello Villa Gardens', 'Positano Cliffside Paths', 'Boat Crossing to Capri'],
  },
  {
    id: 'kyoto',
    name: 'Kyoto',
    region: 'Kansai',
    country: 'Japan',
    description: 'Lantern-lit wooden ryokans, tranquil moss gardens, and centuries-old tea houses framed by misty cedar hills.',
    editorialNote: 'Timeless Sanctuary',
    categories: ['popular', 'international', 'recommended'],
    image: MEDIA_ASSETS.kyotoSanctuary,
    coordinates: { lat: 35.0116, lng: 135.7681 },
    bestSeason: 'March – May, Oct – Nov',
    idealStay: '4 – 7 Nights',
    suggestedBudget: 'Boutique to Luxury',
    highlights: ['Higashiyama Historic Quarter', 'Arashiyama Bamboo Grove', 'Private Kaiseki Dining'],
  },
  {
    id: 'udaipur',
    name: 'Udaipur',
    region: 'Rajasthan',
    country: 'India',
    description: 'Carved sandstone lake palaces glowing amber at dusk, calm royal waters, and timeless Mewar hospitality.',
    editorialNote: 'Royal Lakes',
    categories: ['popular', 'weekend', 'recommended'],
    image: MEDIA_ASSETS.udaipurPalace,
    coordinates: { lat: 24.5854, lng: 73.7125 },
    bestSeason: 'October – March',
    idealStay: '3 – 4 Nights',
    suggestedBudget: 'Accessible to Royal Heritage',
    highlights: ['Lake Pichola Sunset Boat', 'City Palace Courtyards', 'Old Town Rooftop Dining'],
  },
  {
    id: 'swiss-alps',
    name: 'Interlaken & Jungfrau',
    region: 'Bernese Oberland',
    country: 'Switzerland',
    description: 'Alpine timber chalets, emerald glacial valleys, and panoramic mountain rail routes beneath snow-lit peaks.',
    editorialNote: 'Alpine Retreat',
    categories: ['trending', 'international', 'weekend'],
    image: MEDIA_ASSETS.swissAlps,
    coordinates: { lat: 46.6863, lng: 7.8632 },
    bestSeason: 'June – Sept, Dec – March',
    idealStay: '3 – 5 Nights',
    suggestedBudget: 'Mid-Range to Alpine Luxury',
    highlights: ['Jungfraujoch Panorama Train', 'Lake Brienz Ferry', 'Alpine Spa Retreats'],
  },
  {
    id: 'mallorca',
    name: 'Deià & Serra de Tramuntana',
    region: 'Mallorca',
    country: 'Spain',
    description: 'Golden-stone hill estates, cypress-lined terraces, and sunlit coves along the Balearic coast.',
    editorialNote: 'Estate Escape',
    categories: ['trending', 'weekend', 'international'],
    image: MEDIA_ASSETS.heroCastleResort,
    coordinates: { lat: 39.7481, lng: 2.6486 },
    bestSeason: 'April – October',
    idealStay: '3 – 5 Nights',
    suggestedBudget: 'Boutique Estate',
    highlights: ['Stone Terrace Dining', 'Cala Deià Cove', 'Tramuntana Scenic Drive'],
  },
  {
    id: 'santorini',
    name: 'Oia & Cyclades Coast',
    region: 'South Aegean',
    country: 'Greece',
    description: 'Vaulted travertine suites carved into sea cliffs, linen-draped terraces, and uninterrupted Aegean horizons.',
    editorialNote: 'Island Quiet',
    categories: ['popular', 'weekend', 'international'],
    image: MEDIA_ASSETS.boutiqueVilla,
    coordinates: { lat: 36.4618, lng: 25.3753 },
    bestSeason: 'May – October',
    idealStay: '3 – 5 Nights',
    suggestedBudget: 'Boutique to Luxury',
    highlights: ['Caldera Cliff Walk', 'Sunset Sail', 'Local Vineyard Tastings'],
  },
];

export interface ExternalProviderLink {
  name: string;
  description: string;
  url: string;
  type: 'Direct Redirect' | 'Price Comparison';
}

export function getExternalBookingLinks(
  category: BookingCategory,
  origin: string,
  destination: string,
  departureDate: string,
  returnDate: string,
  travellers: number
): ExternalProviderLink[] {
  const o = encodeURIComponent(origin || '');
  const d = encodeURIComponent(destination || '');
  const routeQuery = encodeURIComponent(
    `${origin ? `${origin} to ` : ''}${destination}`.trim()
  );
  const dateSuffix = departureDate ? ` ${departureDate}` : '';

  if (category === 'flights') {
    return [
      {
        name: 'Google Flights',
        description: 'Live airline schedules, fare calendars, and direct carrier booking links.',
        url: `https://www.google.com/travel/flights?q=${encodeURIComponent(
          `flights from ${origin || 'nearest airport'} to ${destination}${departureDate ? ` on ${departureDate}` : ''}${returnDate ? ` returning ${returnDate}` : ''} for ${travellers} passengers`
        )}`,
        type: 'Price Comparison',
      },
      {
        name: 'Skyscanner',
        description: 'Compare nonstop and flexible fares across global and regional carriers.',
        url: `https://www.skyscanner.com/transport/flights-from/${o || 'anywhere'}/?q=${d}`,
        type: 'Price Comparison',
      },
      {
        name: 'Kayak',
        description: 'Multi-airline search with price alerts and cabin class filters.',
        url: `https://www.kayak.com/flights?q=${routeQuery}`,
        type: 'Price Comparison',
      },
    ];
  }

  if (category === 'trains') {
    return [
      {
        name: 'Omio Rail',
        description: 'Compare European and international rail operators, classes, and stations.',
        url: `https://www.omio.com/trains/${o || 'origin'}/${d || 'destination'}`,
        type: 'Direct Redirect',
      },
      {
        name: 'Rome2Rio Rail',
        description: 'Discover rail connections, scenic lines, and transfer stations worldwide.',
        url: `https://www.rome2rio.com/map/${o || 'origin'}/${d || 'destination'}`,
        type: 'Price Comparison',
      },
      {
        name: 'Google Maps Transit',
        description: 'Check live rail schedules, platform departures, and transit routing.',
        url: `https://www.google.com/maps/dir/?api=1&origin=${o}&destination=${d}&travelmode=transit`,
        type: 'Direct Redirect',
      },
    ];
  }

  if (category === 'buses') {
    return [
      {
        name: 'FlixBus',
        description: 'Intercity coach networks across Europe, North America, and select global hubs.',
        url: `https://global.flixbus.com/`,
        type: 'Direct Redirect',
      },
      {
        name: 'redBus',
        description: 'Intercity sleeper, Volvo, and luxury bus bookings across India & Asia.',
        url: `https://www.redbus.in/`,
        type: 'Direct Redirect',
      },
      {
        name: 'Rome2Rio Coach',
        description: 'Find regional coach operators, pickup points, and estimated fares.',
        url: `https://www.rome2rio.com/map/${o || 'origin'}/${d || 'destination'}`,
        type: 'Price Comparison',
      },
    ];
  }

  return [
    {
      name: 'Google Hotels',
      description: 'Compare verified property rates directly across booking partners and official sites.',
      url: `https://www.google.com/travel/hotels?q=${encodeURIComponent(
        `hotels in ${destination}${dateSuffix} for ${travellers} guests`
      )}`,
      type: 'Price Comparison',
    },
    {
      name: 'Booking.com',
      description: 'Filter luxury hotels, boutique resorts, villas, and homestays with live availability.',
      url: `https://www.booking.com/searchresults.html?ss=${d}${departureDate ? `&checkin=${encodeURIComponent(departureDate)}` : ''}${returnDate ? `&checkout=${encodeURIComponent(returnDate)}` : ''}&group_adults=${travellers}`,
      type: 'Direct Redirect',
    },
    {
      name: 'Airbnb Stays',
      description: 'Explore curated homestays, architectural villas, and long-stay retreats.',
      url: `https://www.airbnb.com/s/${d}/homes${departureDate ? `?checkin=${encodeURIComponent(departureDate)}` : ''}${returnDate ? `&checkout=${encodeURIComponent(returnDate)}` : ''}&adults=${travellers}`,
      type: 'Direct Redirect',
    },
  ];
}

export function buildGoogleMapsDirectionsUrl(
  origin: string,
  destination: string,
  mode: 'driving' | 'transit' | 'walking' = 'driving'
): string {
  const params = new URLSearchParams({ api: '1', travelmode: mode });
  if (origin.trim()) params.set('origin', origin.trim());
  if (destination.trim()) params.set('destination', destination.trim());
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}
