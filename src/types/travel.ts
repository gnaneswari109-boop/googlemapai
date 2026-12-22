export type DestinationCategory =
  | 'all'
  | 'popular'
  | 'trending'
  | 'weekend'
  | 'international'
  | 'recommended';

export type BookingCategory = 'flights' | 'buses' | 'trains' | 'hotels';

export type AccommodationCategory =
  | 'all'
  | 'hotels'
  | 'resorts'
  | 'homestays'
  | 'budget'
  | 'premium';

export interface CuratedDestination {
  id: string;
  name: string;
  region: string;
  country: string;
  description: string;
  editorialNote: string;
  categories: Exclude<DestinationCategory, 'all'>[];
  image: string;
  coordinates: { lat: number; lng: number };
  bestSeason: string;
  idealStay: string;
  suggestedBudget: string;
  highlights: string[];
}

export interface SearchQuery {
  origin: string;
  destination: string;
  departureDate: string;
  returnDate: string;
  travellers: number;
  budget?: string;
  interests?: string;
  preferences?: string;
}

export interface GroundedPlace {
  name?: string;
  url: string;
  reviewSnippets?: string[];
}

export interface WebSource {
  title?: string;
  url: string;
}

export interface ConciergeMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  places?: GroundedPlace[];
  createdAt: string;
}

export type BookingReferenceStatus =
  | 'planned'
  | 'pending_verification'
  | 'reference_recorded';

export interface BookingReference {
  id: string;
  category: BookingCategory;
  provider: string;
  referenceCode: string;
  summary: string;
  travelDate: string;
  estimatedCost: string;
  bookingUrl?: string;
  status: BookingReferenceStatus;
}

export interface SavedTrip {
  id: string;
  title: string;
  origin: string;
  destination: string;
  startDate: string;
  endDate: string;
  travellers: number;
  budget: string;
  itineraryMarkdown: string;
  places: GroundedPlace[];
  estimatedExpenseNote: string;
  bookingReferences: BookingReference[];
  savedAt: string;
}

export interface TravellerProfile {
  name: string;
  email: string;
  homeCity: string;
  preferredStyle: string;
  signedIn: boolean;
}
