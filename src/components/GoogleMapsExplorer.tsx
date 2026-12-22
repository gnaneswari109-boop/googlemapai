import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Clock,
  Compass,
  ExternalLink,
  Loader2,
  MapPin,
  Navigation,
  Route as RouteIcon,
  Search,
  Star,
} from 'lucide-react';
import { useAutocompleteSuggestions } from '../hooks/useAutocompleteSuggestions';
import { buildGoogleMapsDirectionsUrl } from '../data/destinations';

export interface DiscoveredPlaceItem {
  id: string;
  name: string;
  address: string;
  location: google.maps.LatLngLiteral;
  rating?: number;
  userRatingCount?: number;
  priceLevel?: string;
  mapsUri?: string;
  primaryType?: string;
}

interface GoogleMapsExplorerProps {
  apiKeyConfigured: boolean;
  focusDestination: string;
  focusOrigin: string;
  focusCoords?: { lat: number; lng: number } | null;
  onCenterChange?: (coords: { lat: number; lng: number }) => void;
}

type ExploreCategory = 'tourist attractions' | 'luxury hotels' | 'restaurants';
type RouteModeKey = 'DRIVING' | 'WALKING' | 'TRANSIT';

function serializeLatLng(val: google.maps.LatLngLiteral | null | undefined): string {
  if (!val || typeof val.lat !== 'number' || typeof val.lng !== 'number') return '';
  return `${val.lat.toFixed(5)},${val.lng.toFixed(5)}`;
}

function formatDurationMillis(ms: number): string {
  const totalMinutes = Math.round(ms / 60000);
  if (totalMinutes < 60) return `${totalMinutes} min`;
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins > 0 ? `${hours} hr ${mins} min` : `${hours} hr`;
}

function formatDistanceMeters(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

interface RouteOverlayProps {
  origin: string;
  destination: string;
  mode: RouteModeKey;
  triggerKey: number;
  onRouteResult: (summary: { distance: string; duration: string } | null, error: string | null) => void;
}

function ModernRouteOverlay({
  origin,
  destination,
  mode,
  triggerKey,
  onRouteResult,
}: RouteOverlayProps) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastKeyRef = useRef<string>('');
  const onRouteResultRef = useRef(onRouteResult);

  useEffect(() => {
    onRouteResultRef.current = onRouteResult;
  });

  useEffect(() => {
    const cleanOrigin = origin.trim();
    const cleanDest = destination.trim();

    if (!cleanOrigin || !cleanDest || triggerKey === 0) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      return;
    }

    if (!map || !routesLib) return;

    const requestKey = `${cleanOrigin}->${cleanDest}:${mode}:${triggerKey}`;
    if (lastKeyRef.current === requestKey) return;
    lastKeyRef.current = requestKey;

    let cancelled = false;
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];

    routesLib.Route.computeRoutes({
      origin: cleanOrigin,
      destination: cleanDest,
      travelMode: mode as unknown as google.maps.TravelModeString,
      fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
    })
      .then(({ routes }) => {
        if (cancelled) return;
        if (!routes || routes.length === 0) {
          onRouteResultRef.current(null, 'No direct route found for that travel mode.');
          return;
        }
        const primary = routes[0];
        const created = primary.createPolylines();
        created.forEach((poly: google.maps.Polyline) => {
          poly.setOptions({
            strokeColor: '#2C332B',
            strokeOpacity: 0.9,
            strokeWeight: 5,
          });
          poly.setMap(map);
        });
        polylinesRef.current = created;

        if (primary.viewport) {
          map.fitBounds(primary.viewport, 60);
        }

        onRouteResultRef.current(
          {
            distance: formatDistanceMeters(primary.distanceMeters ?? 0),
            duration: formatDurationMillis(primary.durationMillis ?? 0),
          },
          null
        );
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('OVER_QUERY_LIMIT') || msg.includes('429')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onRouteResultRef.current(
          null,
          'Unable to calculate route. Try a nearby city pair or open Google Maps directions.'
        );
      });

    return () => {
      cancelled = true;
    };
  }, [map, routesLib, origin, destination, mode, triggerKey]);

  return null;
}

interface PlacesDiscovererProps {
  query: string;
  category: ExploreCategory;
  center: google.maps.LatLngLiteral;
  onPlacesFound: (items: DiscoveredPlaceItem[], center?: google.maps.LatLngLiteral) => void;
  onLoading: (loading: boolean) => void;
  onError: (msg: string | null) => void;
}

function PlacesDiscoverer({
  query,
  category,
  center,
  onPlacesFound,
  onLoading,
  onError,
}: PlacesDiscovererProps) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const lastSearchRef = useRef<string>('');
  const onPlacesFoundRef = useRef(onPlacesFound);
  const onLoadingRef = useRef(onLoading);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onPlacesFoundRef.current = onPlacesFound;
    onLoadingRef.current = onLoading;
    onErrorRef.current = onError;
  });

  const centerKey = serializeLatLng(center);

  useEffect(() => {
    const cleanQuery = query.trim();
    if (!placesLib || !map || !cleanQuery) return;

    const searchKey = `${category}::${cleanQuery}`;
    if (lastSearchRef.current === searchKey) return;
    lastSearchRef.current = searchKey;

    let cancelled = false;
    onLoadingRef.current(true);
    onErrorRef.current(null);

    placesLib.Place.searchByText({
      textQuery: `${category} in ${cleanQuery}`,
      fields: [
        'id',
        'displayName',
        'formattedAddress',
        'location',
        'rating',
        'userRatingCount',
        'googleMapsURI',
        'primaryTypeDisplayName',
      ],
      maxResultCount: 10,
    })
      .then(({ places }) => {
        if (cancelled) return;
        const mapped: DiscoveredPlaceItem[] = [];
        for (const p of places ?? []) {
          const loc = p.location;
          if (!loc) continue;
          const lat = typeof loc.lat === 'function' ? loc.lat() : (loc as unknown as google.maps.LatLngLiteral).lat;
          const lng = typeof loc.lng === 'function' ? loc.lng() : (loc as unknown as google.maps.LatLngLiteral).lng;
          if (typeof lat !== 'number' || typeof lng !== 'number') continue;

          mapped.push({
            id: p.id || `${lat}-${lng}-${p.displayName}`,
            name: p.displayName || 'Unnamed Place',
            address: p.formattedAddress || '',
            location: { lat, lng },
            rating: p.rating ?? undefined,
            userRatingCount: p.userRatingCount ?? undefined,
            mapsUri: p.googleMapsURI ?? undefined,
            primaryType: p.primaryTypeDisplayName ?? undefined,
          });
        }

        if (mapped.length > 0) {
          const first = mapped[0].location;
          map.panTo(first);
          map.setZoom(13);
          onPlacesFoundRef.current(mapped, first);
        } else {
          onPlacesFoundRef.current([]);
        }
        onLoadingRef.current(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('OVER_QUERY_LIMIT') || msg.includes('429')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onErrorRef.current('Unable to fetch nearby places from Google Maps right now.');
        onPlacesFoundRef.current([]);
        onLoadingRef.current(false);
      });

    return () => {
      cancelled = true;
    };
  }, [placesLib, map, query, category, centerKey]);

  return null;
}

export function GoogleMapsExplorer({
  apiKeyConfigured,
  focusDestination,
  focusOrigin,
  focusCoords,
  onCenterChange,
}: GoogleMapsExplorerProps) {
  const [originInput, setOriginInput] = useState(focusOrigin);
  const [destInput, setDestInput] = useState(focusDestination || 'Amalfi Coast, Italy');
  const [activeDestQuery, setActiveDestQuery] = useState(focusDestination || 'Amalfi Coast, Italy');
  const [category, setCategory] = useState<ExploreCategory>('tourist attractions');
  const [routeMode, setRouteMode] = useState<RouteModeKey>('DRIVING');
  const [routeTrigger, setRouteTrigger] = useState(0);
  const [routeSummary, setRouteSummary] = useState<{ distance: string; duration: string } | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);

  const [places, setPlaces] = useState<DiscoveredPlaceItem[]>([]);
  const [placesLoading, setPlacesLoading] = useState(false);
  const [placesError, setPlacesError] = useState<string | null>(null);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [showDestSuggestions, setShowDestSuggestions] = useState(false);

  const defaultCenter: google.maps.LatLngLiteral = focusCoords ?? { lat: 40.6333, lng: 14.6029 };
  const [mapCenter, setMapCenter] = useState<google.maps.LatLngLiteral>(defaultCenter);

  const { suggestions: destSuggestions } = useAutocompleteSuggestions(
    destInput,
    apiKeyConfigured && showDestSuggestions
  );

  useEffect(() => {
    if (focusDestination && focusDestination.trim()) {
      setDestInput(focusDestination.trim());
      setActiveDestQuery(focusDestination.trim());
      setSelectedPlaceId(null);
    }
  }, [focusDestination]);

  useEffect(() => {
    if (focusOrigin) {
      setOriginInput(focusOrigin);
    }
  }, [focusOrigin]);

  useEffect(() => {
    if (focusCoords) {
      setMapCenter(focusCoords);
    }
  }, [focusCoords]);

  const selectedPlace = places.find((p) => p.id === selectedPlaceId) ?? null;

  const handleExploreSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanedDest = destInput.trim();
    if (!cleanedDest) return;
    setShowDestSuggestions(false);
    setActiveDestQuery(cleanedDest);
    setSelectedPlaceId(null);
    if (originInput.trim()) {
      setRouteTrigger((k) => k + 1);
    }
  };

  return (
    <section id="maps" className="bg-[#EFECE5] py-20 md:py-28 border-t border-[#DED8CC]">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-[12px] font-medium tracking-[0.1em] text-[#8A6D3B] mb-2">
              Google Maps Explorer
            </p>
            <h2 className="font-editorial text-[clamp(2rem,3.4vw,3rem)] font-normal leading-[1.1] text-[#1E1D1B]">
              Navigate Routes &amp; Nearby Highlights
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#69645B]">
              Inspect live Google Maps markers, attractions, hotels, restaurants, and calculated
              travel distances side by side.
            </p>
          </div>

          <a
            href={buildGoogleMapsDirectionsUrl(originInput, activeDestQuery, routeMode.toLowerCase() as 'driving' | 'walking' | 'transit')}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 self-start md:self-auto border border-[#2C332B] px-4 py-2.5 text-[12px] font-medium tracking-[0.04em] text-[#2C332B] hover:bg-[#2C332B] hover:text-[#FCFAF7] transition-colors whitespace-nowrap"
          >
            <Navigation className="h-3.5 w-3.5" />
            <span>Open Full Directions</span>
          </a>
        </div>

        {/* Search & Route Controls Bar */}
        <form
          onSubmit={handleExploreSubmit}
          className="mb-6 bg-[#FCFAF7] border border-[#DED8CC] p-4 md:p-5"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <label className="md:col-span-3 flex flex-col gap-1">
              <span className="text-[11px] font-medium text-[#69645B]">Origin (for Route)</span>
              <input
                type="text"
                value={originInput}
                onChange={(e) => setOriginInput(e.target.value)}
                placeholder="Optional starting city"
                className="h-10 border border-[#DED8CC] bg-[#F7F5F0] px-3 text-[13px] text-[#1E1D1B] placeholder:text-[#9A9488] focus:border-[#2C332B] focus:outline-none"
              />
            </label>

            <div className="md:col-span-4 relative flex flex-col gap-1">
              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-medium text-[#69645B]">Destination</span>
                <input
                  type="text"
                  value={destInput}
                  onFocus={() => setShowDestSuggestions(true)}
                  onBlur={() => window.setTimeout(() => setShowDestSuggestions(false), 180)}
                  onChange={(e) => {
                    setDestInput(e.target.value);
                    setShowDestSuggestions(true);
                  }}
                  placeholder="Search destination on Google Maps"
                  className="h-10 border border-[#DED8CC] bg-[#F7F5F0] px-3 text-[13px] text-[#1E1D1B] placeholder:text-[#9A9488] focus:border-[#2C332B] focus:outline-none"
                />
              </label>

              {showDestSuggestions && destSuggestions.length > 0 && (
                <ul className="absolute left-0 right-0 top-full z-20 mt-1 border border-[#DED8CC] bg-[#FCFAF7] shadow-lg max-h-60 overflow-y-auto">
                  {destSuggestions.map((s, idx) => {
                    const label = s.placePrediction?.text?.text || '';
                    if (!label) return null;
                    return (
                      <li key={`${label}-${idx}`}>
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setDestInput(label);
                            setActiveDestQuery(label);
                            setShowDestSuggestions(false);
                          }}
                          className="w-full px-3.5 py-2.5 text-left text-[13px] text-[#1E1D1B] hover:bg-[#EFECE5]"
                        >
                          {label}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <label className="md:col-span-2 flex flex-col gap-1">
              <span className="text-[11px] font-medium text-[#69645B]">Mode</span>
              <select
                value={routeMode}
                onChange={(e) => {
                  const nextMode = e.target.value as RouteModeKey;
                  setRouteMode(nextMode);
                  if (originInput.trim()) setRouteTrigger((k) => k + 1);
                }}
                className="h-10 border border-[#DED8CC] bg-[#F7F5F0] px-3 text-[13px] text-[#1E1D1B] focus:border-[#2C332B] focus:outline-none"
              >
                <option value="DRIVING">Driving</option>
                <option value="TRANSIT">Transit</option>
                <option value="WALKING">Walking</option>
              </select>
            </label>

            <div className="md:col-span-3 flex items-end gap-2">
              <button
                type="submit"
                className="flex-1 h-10 inline-flex items-center justify-center gap-2 bg-[#2C332B] px-4 text-[12px] font-medium tracking-[0.04em] text-[#FCFAF7] hover:bg-[#212720] whitespace-nowrap"
              >
                <Search className="h-3.5 w-3.5" />
                <span>Explore Map</span>
              </button>
              {originInput.trim() && (
                <button
                  type="button"
                  onClick={() => setRouteTrigger((k) => k + 1)}
                  title="Calculate route"
                  className="h-10 inline-flex items-center justify-center gap-1.5 border border-[#2C332B] px-3 text-[12px] font-medium text-[#2C332B] hover:bg-[#2C332B] hover:text-[#FCFAF7] whitespace-nowrap"
                >
                  <RouteIcon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Route</span>
                </button>
              )}
            </div>
          </div>

          {/* Nearby category filter strip */}
          <div className="mt-4 pt-3.5 border-t border-[#EFECE5] flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Nearby categories">
              {(
                [
                  { id: 'tourist attractions', label: 'Attractions' },
                  { id: 'luxury hotels', label: 'Hotels & Resorts' },
                  { id: 'restaurants', label: 'Restaurants' },
                ] as const
              ).map((item) => {
                const active = item.id === category;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setCategory(item.id);
                      setSelectedPlaceId(null);
                    }}
                    className={`px-3.5 py-1.5 text-[12px] font-medium border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#2C332B] text-[#FCFAF7] border-[#2C332B]'
                        : 'bg-[#F7F5F0] text-[#433F37] border-[#DED8CC] hover:border-[#2C332B]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            {routeSummary && (
              <div className="flex items-center gap-4 text-[12px] font-medium text-[#1E1D1B] tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <RouteIcon className="h-3.5 w-3.5 text-[#8A6D3B]" />
                  {routeSummary.distance}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-[#8A6D3B]" />
                  {routeSummary.duration}
                </span>
              </div>
            )}

            {routeError && (
              <span className="text-[12px] text-[#6E2C1B]">{routeError}</span>
            )}
          </div>
        </form>

        {/* Map-and-List Split Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#DED8CC] bg-[#FCFAF7]">
          {/* List column */}
          <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#DED8CC] flex flex-col max-h-[560px]">
            <div className="px-5 py-3.5 border-b border-[#DED8CC] bg-[#F7F5F0] flex items-center justify-between">
              <span className="text-[12px] font-medium text-[#1E1D1B] truncate">
                {activeDestQuery}
              </span>
              <span className="text-[11px] text-[#69645B] tabular-nums shrink-0">
                {placesLoading ? 'Loading…' : `${places.length} places`}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[#EFECE5]">
              {!apiKeyConfigured ? (
                <div className="p-6 text-[13px] text-[#69645B] leading-relaxed">
                  Configure your Google Maps API key to load live nearby attractions, hotels,
                  restaurants, and route polylines.
                </div>
              ) : placesLoading ? (
                <div className="flex items-center justify-center gap-2.5 p-10 text-[13px] text-[#69645B]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#8A6D3B]" />
                  <span>Fetching verified places…</span>
                </div>
              ) : placesError ? (
                <div className="p-6 text-[13px] text-[#6E2C1B]">{placesError}</div>
              ) : places.length === 0 ? (
                <div className="p-6 text-[13px] text-[#69645B]">
                  Search a destination above to discover nearby places on Google Maps.
                </div>
              ) : (
                places.map((place) => {
                  const selected = place.id === selectedPlaceId;
                  return (
                    <div
                      key={place.id}
                      onClick={() => setSelectedPlaceId(place.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedPlaceId(place.id);
                        }
                      }}
                      className={`p-4 transition-colors cursor-pointer ${
                        selected ? 'bg-[#EFECE5]' : 'hover:bg-[#F7F5F0]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-editorial text-[20px] leading-snug text-[#1E1D1B]">
                          {place.name}
                        </h3>
                        {typeof place.rating === 'number' && (
                          <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#1E1D1B] tabular-nums shrink-0 mt-1">
                            <Star className="h-3 w-3 fill-[#8A6D3B] text-[#8A6D3B]" />
                            {place.rating.toFixed(1)}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[12px] text-[#69645B] line-clamp-2">
                        {place.address}
                      </p>
                      <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#69645B]">
                        <span className="truncate">
                          {place.primaryType || 'Point of interest'}
                          {place.userRatingCount
                            ? ` · ${place.userRatingCount.toLocaleString()} reviews`
                            : ''}
                        </span>
                        {place.mapsUri && (
                          <a
                            href={place.mapsUri}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-[#2C332B] hover:text-[#8A6D3B] shrink-0"
                          >
                            <span>Maps</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Interactive Google Map viewport (explicit height prevents collapse) */}
          <div className="lg:col-span-8 relative h-[460px] lg:h-[560px] w-full bg-[#E6E2D8]">
            {apiKeyConfigured ? (
              <GoogleMap
                mapId="DEMO_MAP_ID"
                defaultCenter={mapCenter}
                defaultZoom={12}
                gestureHandling="greedy"
                streetViewControl={false}
                mapTypeControl={false}
                internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                className="h-full w-full"
              >
                <PlacesDiscoverer
                  query={activeDestQuery}
                  category={category}
                  center={mapCenter}
                  onPlacesFound={(items, newCenter) => {
                    setPlaces(items);
                    if (newCenter) {
                      setMapCenter(newCenter);
                      onCenterChange?.(newCenter);
                    }
                  }}
                  onLoading={setPlacesLoading}
                  onError={setPlacesError}
                />

                <ModernRouteOverlay
                  origin={originInput}
                  destination={activeDestQuery}
                  mode={routeMode}
                  triggerKey={routeTrigger}
                  onRouteResult={(summary, err) => {
                    setRouteSummary(summary);
                    setRouteError(err);
                  }}
                />

                {places.map((place) => (
                  <AdvancedMarker
                    key={place.id}
                    position={place.location}
                    title={place.name}
                    onClick={() => setSelectedPlaceId(place.id)}
                  >
                    <Pin
                      background={selectedPlaceId === place.id ? '#8A6D3B' : '#2C332B'}
                      borderColor="#FCFAF7"
                      glyphColor="#FCFAF7"
                    />
                  </AdvancedMarker>
                ))}

                {selectedPlace && (
                  <InfoWindow
                    position={selectedPlace.location}
                    onCloseClick={() => setSelectedPlaceId(null)}
                  >
                    <div className="p-1 max-w-[240px] text-[#1E1D1B]">
                      <p className="font-semibold text-[13px] leading-snug">
                        {selectedPlace.name}
                      </p>
                      <p className="text-[11px] text-[#69645B] mt-1">{selectedPlace.address}</p>
                      {typeof selectedPlace.rating === 'number' && (
                        <p className="text-[11px] font-medium mt-1.5 tabular-nums">
                          ★ {selectedPlace.rating.toFixed(1)}
                          {selectedPlace.userRatingCount
                            ? ` (${selectedPlace.userRatingCount.toLocaleString()} reviews)`
                            : ''}
                        </p>
                      )}
                      {selectedPlace.mapsUri && (
                        <a
                          href={selectedPlace.mapsUri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 mt-2 text-[11px] font-medium text-[#2C332B] underline"
                        >
                          <MapPin className="h-3 w-3" />
                          <span>Open on Google Maps</span>
                        </a>
                      )}
                    </div>
                  </InfoWindow>
                )}
              </GoogleMap>
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center p-8 text-center">
                <Compass className="h-10 w-10 text-[#8A6D3B] stroke-[1.3] mb-3" />
                <h3 className="font-editorial text-2xl text-[#1E1D1B]">
                  Interactive Map Unavailable
                </h3>
                <p className="mt-2 max-w-md text-[13px] text-[#69645B]">
                  Enable Google Maps Platform to render live interactive markers, nearby discovery,
                  and calculated routes. You can still launch Google Maps directions directly above.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
