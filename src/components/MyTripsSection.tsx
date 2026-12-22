import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  Compass,
  ExternalLink,
  MapPin,
  Trash2,
  Users,
} from 'lucide-react';
import { buildGoogleMapsDirectionsUrl } from '../data/destinations';
import type { BookingReferenceStatus, SavedTrip } from '../types/travel';

interface MyTripsSectionProps {
  trips: SavedTrip[];
  onDeleteTrip: (id: string) => void;
  onRemoveReference: (tripId: string, refId: string) => void;
}

function statusLabel(status: BookingReferenceStatus): string {
  switch (status) {
    case 'reference_recorded':
      return 'Reference Recorded (Verify with Provider)';
    case 'pending_verification':
      return 'Pending External Booking';
    default:
      return 'Planned Itinerary';
  }
}

export function MyTripsSection({
  trips,
  onDeleteTrip,
  onRemoveReference,
}: MyTripsSectionProps) {
  const [expandedTripId, setExpandedTripId] = useState<string | null>(
    trips[0]?.id ?? null
  );

  return (
    <section id="my-trips" className="bg-[#FCFAF7] py-20 md:py-28 border-t border-[#DED8CC]">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#DED8CC] pb-8 mb-10">
          <div className="max-w-2xl">
            <p className="text-[12px] font-medium tracking-[0.1em] text-[#8A6D3B] mb-2">
              Personal Travel Folio
            </p>
            <h2 className="font-editorial text-[clamp(2rem,3.4vw,3rem)] font-normal leading-[1.1] text-[#1E1D1B]">
              My Trips
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#69645B]">
              Review saved AI itineraries, external transport and hotel references, expense notes,
              and direct route links. Final booking confirmation status is always verified directly
              by each provider.
            </p>
          </div>
          <span className="text-[12px] text-[#69645B] tabular-nums">
            {trips.length} {trips.length === 1 ? 'saved journey' : 'saved journeys'} · Stored in browser
          </span>
        </div>

        {trips.length === 0 ? (
          <div className="border border-[#DED8CC] bg-[#F7F5F0] px-8 py-14 text-center">
            <Compass className="h-8 w-8 mx-auto text-[#8A6D3B] stroke-[1.35] mb-3" />
            <h3 className="font-editorial text-2xl text-[#1E1D1B]">
              No journeys saved yet
            </h3>
            <p className="mx-auto mt-2 max-w-md text-[14px] text-[#69645B]">
              Compose an itinerary with the AI Travel Concierge or record an external booking
              reference from the Travel Desk to keep every detail organized here.
            </p>
            <a
              href="#concierge"
              className="mt-6 inline-flex items-center gap-2 bg-[#2C332B] px-5 py-2.5 text-[12px] font-medium tracking-[0.04em] text-[#FCFAF7] hover:bg-[#212720] transition-colors"
            >
              <span>Plan Your First Trip</span>
            </a>
          </div>
        ) : (
          <div className="space-y-6">
            {trips.map((trip) => {
              const isExpanded = expandedTripId === trip.id;
              return (
                <article
                  key={trip.id}
                  className="border border-[#DED8CC] bg-[#F7F5F0]"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 bg-[#FCFAF7]">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-[#69645B] mb-1">
                        <span>{trip.destination}</span>
                        <span aria-hidden="true">·</span>
                        <span>Saved {trip.savedAt}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {trip.bookingReferences.length}{' '}
                          {trip.bookingReferences.length === 1 ? 'reference' : 'references'}
                        </span>
                      </div>
                      <h3 className="font-editorial text-[26px] leading-snug text-[#1E1D1B] truncate">
                        {trip.title}
                      </h3>
                      <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-[12px] text-[#433F37] tabular-nums">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-[#8A6D3B]" />
                          {trip.startDate} – {trip.endDate}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5 text-[#8A6D3B]" />
                          {trip.travellers} {trip.travellers === 1 ? 'Guest' : 'Guests'}
                        </span>
                        <span>{trip.estimatedExpenseNote}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <a
                        href={buildGoogleMapsDirectionsUrl(trip.origin, trip.destination, 'driving')}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 border border-[#DED8CC] bg-[#F7F5F0] px-3 py-2 text-[12px] font-medium text-[#1E1D1B] hover:border-[#2C332B] whitespace-nowrap"
                      >
                        <MapPin className="h-3.5 w-3.5 text-[#8A6D3B]" />
                        <span>Route</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => setExpandedTripId(isExpanded ? null : trip.id)}
                        className="inline-flex items-center gap-1.5 bg-[#2C332B] px-3.5 py-2 text-[12px] font-medium text-[#FCFAF7] hover:bg-[#212720] whitespace-nowrap"
                      >
                        <span>{isExpanded ? 'Hide Details' : 'View Folio'}</span>
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${trip.title}`}
                        onClick={() => onDeleteTrip(trip.id)}
                        className="inline-flex h-9 w-9 items-center justify-center border border-[#DED8CC] text-[#69645B] hover:border-[#A6513B] hover:text-[#A6513B] transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-[#DED8CC] p-6 md:p-8 space-y-8">
                      {/* Booking References Table */}
                      <div>
                        <h4 className="font-editorial text-xl text-[#1E1D1B] mb-3">
                          Transport &amp; Accommodation References
                        </h4>
                        {trip.bookingReferences.length === 0 ? (
                          <p className="text-[13px] text-[#69645B]">
                            No booking references recorded yet. Use “Save Booking Reference” in the
                            Travel Desk to track flights, trains, buses, or hotel confirmations.
                          </p>
                        ) : (
                          <div className="overflow-x-auto border border-[#DED8CC] bg-[#FCFAF7]">
                            <table className="w-full text-left text-[13px] tabular-nums">
                              <thead className="bg-[#EFECE5] text-[#1E1D1B] text-[12px] border-b border-[#DED8CC]">
                                <tr>
                                  <th className="px-4 py-3 font-medium">Category</th>
                                  <th className="px-4 py-3 font-medium">Provider</th>
                                  <th className="px-4 py-3 font-medium">Reference</th>
                                  <th className="px-4 py-3 font-medium">Date</th>
                                  <th className="px-4 py-3 font-medium">Est. Cost</th>
                                  <th className="px-4 py-3 font-medium">Status</th>
                                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#EFECE5]">
                                {trip.bookingReferences.map((ref) => (
                                  <tr key={ref.id}>
                                    <td className="px-4 py-3 capitalize font-medium text-[#1E1D1B]">
                                      {ref.category}
                                    </td>
                                    <td className="px-4 py-3 text-[#433F37]">{ref.provider}</td>
                                    <td className="px-4 py-3 font-mono text-[12px] text-[#1E1D1B]">
                                      {ref.referenceCode}
                                    </td>
                                    <td className="px-4 py-3 text-[#69645B]">{ref.travelDate}</td>
                                    <td className="px-4 py-3 text-[#433F37]">{ref.estimatedCost}</td>
                                    <td className="px-4 py-3 text-[12px] text-[#69645B]">
                                      {statusLabel(ref.status)}
                                    </td>
                                    <td className="px-4 py-3 text-right whitespace-nowrap">
                                      <div className="inline-flex items-center gap-3">
                                        {ref.bookingUrl && (
                                          <a
                                            href={ref.bookingUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 text-[12px] text-[#2C332B] hover:text-[#8A6D3B]"
                                          >
                                            <span>Provider</span>
                                            <ExternalLink className="h-3 w-3" />
                                          </a>
                                        )}
                                        <button
                                          type="button"
                                          onClick={() => onRemoveReference(trip.id, ref.id)}
                                          className="text-[12px] text-[#69645B] hover:text-[#A6513B]"
                                        >
                                          Remove
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>

                      {/* Saved Itinerary */}
                      {trip.itineraryMarkdown && (
                        <div>
                          <h4 className="font-editorial text-xl text-[#1E1D1B] mb-3">
                            Saved AI Itinerary
                          </h4>
                          <div className="border border-[#DED8CC] bg-[#FCFAF7] p-6 concierge-prose overflow-x-auto">
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                              {trip.itineraryMarkdown}
                            </ReactMarkdown>
                          </div>
                        </div>
                      )}

                      {/* Grounded places */}
                      {trip.places.length > 0 && (
                        <div>
                          <h4 className="font-editorial text-xl text-[#1E1D1B] mb-3">
                            Linked Google Maps Places
                          </h4>
                          <div className="flex flex-wrap gap-x-5 gap-y-2">
                            {trip.places.map((p) => (
                              <a
                                key={p.url}
                                href={p.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-[12px] text-[#2C332B] underline decoration-[#8A6D3B]/60 underline-offset-4 hover:text-[#8A6D3B]"
                              >
                                <span>{p.name || 'Google Maps Place'}</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
