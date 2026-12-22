import { useEffect, useState, type ReactNode } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { ExploreDestinations } from './components/ExploreDestinations';
import { TravelBookingSection } from './components/TravelBookingSection';
import { AiConciergeSection } from './components/AiConciergeSection';
import { AccommodationSection } from './components/AccommodationSection';
import { GoogleMapsExplorer } from './components/GoogleMapsExplorer';
import { MyTripsSection } from './components/MyTripsSection';
import { ProfileModal } from './components/ProfileModal';
import { Footer } from './components/Footer';
import type {
  BookingCategory,
  BookingReference,
  CuratedDestination,
  SavedTrip,
  SearchQuery,
  TravellerProfile,
} from './types/travel';

const TRIPS_STORAGE_KEY = 'google_maps_ai_saved_trips_v1';
const PROFILE_STORAGE_KEY = 'google_maps_ai_profile_v1';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() || '';

const DEFAULT_PROFILE: TravellerProfile = {
  name: '',
  email: '',
  homeCity: '',
  preferredStyle: 'Balanced Luxury',
  signedIn: false,
};

function loadInitialTrips(): SavedTrip[] {
  try {
    const raw = window.localStorage.getItem(TRIPS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadInitialProfile(): TravellerProfile {
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    return { ...DEFAULT_PROFILE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PROFILE;
  }
}

function MapProviderShell({
  apiKey,
  children,
}: {
  apiKey: string;
  children: ReactNode;
}) {
  if (!apiKey) return <>{children}</>;
  return (
    <APIProvider apiKey={apiKey} language="en">
      {children}
    </APIProvider>
  );
}

export default function App() {
  const [profile, setProfile] = useState<TravellerProfile>(loadInitialProfile);
  const [profileOpen, setProfileOpen] = useState(false);
  const [trips, setTrips] = useState<SavedTrip[]>(loadInitialTrips);
  const [activeBookingTab, setActiveBookingTab] = useState<BookingCategory>('flights');
  const [quotaWarning, setQuotaWarning] = useState(false);

  const [globalQuery, setGlobalQuery] = useState<SearchQuery>(() => ({
    origin: loadInitialProfile().homeCity || '',
    destination: 'Amalfi Coast, Italy',
    departureDate: '',
    returnDate: '',
    travellers: 2,
    budget: loadInitialProfile().preferredStyle || 'Balanced Luxury',
  }));

  const [focusCoords, setFocusCoords] = useState<{ lat: number; lng: number } | null>({
    lat: 40.6333,
    lng: 14.6029,
  });

  // Listen for Case A Demo Key quota exhaustion events
  useEffect(() => {
    const onQuota = () => setQuotaWarning(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(TRIPS_STORAGE_KEY, JSON.stringify(trips));
    } catch {
      // Ignore storage quota errors
    }
  }, [trips]);

  useEffect(() => {
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage quota errors
    }
  }, [profile]);

  const handleSaveProfile = (next: TravellerProfile) => {
    setProfile(next);
    setGlobalQuery((prev) => ({
      ...prev,
      origin: prev.origin || next.homeCity,
      budget: next.preferredStyle,
    }));
  };

  const handleSignOut = () => {
    setProfile(DEFAULT_PROFILE);
  };

  const handleExploreDestination = (dest: CuratedDestination) => {
    setGlobalQuery((prev) => ({
      ...prev,
      destination: `${dest.name}, ${dest.country}`,
    }));
    setFocusCoords(dest.coordinates);
    document.getElementById('maps')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handlePlanDestination = (dest: CuratedDestination) => {
    setGlobalQuery((prev) => ({
      ...prev,
      destination: `${dest.name}, ${dest.country}`,
    }));
    setFocusCoords(dest.coordinates);
    document.getElementById('concierge')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleVisualizeRoute = (origin: string, destination: string) => {
    setGlobalQuery((prev) => ({
      ...prev,
      origin: origin || prev.origin,
      destination: destination || prev.destination,
    }));
    document.getElementById('maps')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSaveTrip = (trip: SavedTrip) => {
    setTrips((prev) => [trip, ...prev]);
  };

  const handleSaveBookingReference = (ref: BookingReference, tripDestination: string) => {
    setTrips((prev) => {
      const existingIdx = prev.findIndex(
        (t) => t.destination.toLowerCase() === tripDestination.toLowerCase()
      );
      if (existingIdx >= 0) {
        const updated = [...prev];
        updated[existingIdx] = {
          ...updated[existingIdx],
          bookingReferences: [ref, ...updated[existingIdx].bookingReferences],
        };
        return updated;
      }

      const newTrip: SavedTrip = {
        id: `trip-${Date.now()}`,
        title: `${tripDestination} Trip`,
        origin: globalQuery.origin,
        destination: tripDestination,
        startDate: ref.travelDate || globalQuery.departureDate || 'Flexible',
        endDate: globalQuery.returnDate || 'Flexible',
        travellers: globalQuery.travellers,
        budget: globalQuery.budget || 'Flexible',
        itineraryMarkdown: '',
        places: [],
        estimatedExpenseNote: ref.estimatedCost || 'Verify live pricing with provider',
        bookingReferences: [ref],
        savedAt: new Date().toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }),
      };
      return [newTrip, ...prev];
    });
  };

  const handleDeleteTrip = (id: string) => {
    setTrips((prev) => prev.filter((t) => t.id !== id));
  };

  const handleRemoveReference = (tripId: string, refId: string) => {
    setTrips((prev) =>
      prev.map((trip) =>
        trip.id === tripId
          ? {
              ...trip,
              bookingReferences: trip.bookingReferences.filter((r) => r.id !== refId),
            }
          : trip
      )
    );
  };

  return (
    <MapProviderShell apiKey={MAPS_API_KEY}>
      <div className="min-h-screen bg-[#F7F5F0] text-[#1E1D1B]">
        {quotaWarning && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm flex items-center justify-center gap-3">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
            <button
              type="button"
              onClick={() => setQuotaWarning(false)}
              className="text-xs underline text-amber-900 hover:text-amber-950 shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        <Navbar
          profile={profile}
          savedTripsCount={trips.length}
          onSelectBookingTab={setActiveBookingTab}
          onOpenProfile={() => setProfileOpen(true)}
        />

        <main>
          <HeroSection
            query={globalQuery}
            onSearch={(next) => setGlobalQuery(next)}
          />

          <ExploreDestinations
            onExploreDestination={handleExploreDestination}
            onPlanDestination={handlePlanDestination}
          />

          <TravelBookingSection
            activeTab={activeBookingTab}
            onChangeTab={setActiveBookingTab}
            globalQuery={globalQuery}
            onSyncQuery={setGlobalQuery}
            onSaveReference={handleSaveBookingReference}
          />

          <AiConciergeSection
            globalQuery={globalQuery}
            mapCoordinates={focusCoords}
            onSaveTrip={handleSaveTrip}
            onVisualizeRoute={handleVisualizeRoute}
          />

          <AccommodationSection
            apiKeyConfigured={Boolean(MAPS_API_KEY)}
            destination={globalQuery.destination}
            onOpenBookingTab={setActiveBookingTab}
          />

          <GoogleMapsExplorer
            apiKeyConfigured={Boolean(MAPS_API_KEY)}
            focusOrigin={globalQuery.origin}
            focusDestination={globalQuery.destination}
            focusCoords={focusCoords}
            onCenterChange={setFocusCoords}
          />

          <MyTripsSection
            trips={trips}
            onDeleteTrip={handleDeleteTrip}
            onRemoveReference={handleRemoveReference}
          />
        </main>

        <Footer onSelectBookingTab={setActiveBookingTab} />

        <ProfileModal
          open={profileOpen}
          profile={profile}
          onClose={() => setProfileOpen(false)}
          onSave={handleSaveProfile}
          onSignOut={handleSignOut}
        />
      </div>
    </MapProviderShell>
  );
}
