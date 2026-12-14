import type { SampleTrip } from '../types';

export const UPCOMING_TRIPS: SampleTrip[] = [
  {
    id: 'trip-1',
    title: 'Autumn in Kyoto & Nara',
    origin: 'San Francisco',
    destination: 'Kyoto',
    country: 'Japan',
    departureDate: '2027-10-14',
    returnDate: '2027-10-22',
    travellers: 2,
    transport: 'Train',
    budgetTier: 'Moderate',
    status: 'Upcoming',
    imageUrl:
      'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=900&q=80',
    days: 8,
  },
  {
    id: 'trip-2',
    title: 'Lisbon Coastal Slow Week',
    origin: 'London',
    destination: 'Lisbon',
    country: 'Portugal',
    departureDate: '2027-05-06',
    returnDate: '2027-05-12',
    travellers: 2,
    transport: 'Flight',
    budgetTier: 'Budget-friendly',
    status: 'Planning',
    imageUrl:
      'https://images.unsplash.com/photo-1513735492246-483525079686?auto=format&fit=crop&w=900&q=80',
    days: 6,
  },
  {
    id: 'trip-3',
    title: 'Canadian Rockies Escape',
    origin: 'Vancouver',
    destination: 'Banff',
    country: 'Canada',
    departureDate: '2027-07-18',
    returnDate: '2027-07-23',
    travellers: 4,
    transport: 'Car',
    budgetTier: 'Moderate',
    status: 'Draft',
    imageUrl:
      'https://images.unsplash.com/photo-1503614472-8c93d56e92ce?auto=format&fit=crop&w=900&q=80',
    days: 5,
  },
];

export const TRAVEL_STATS = [
  { label: 'Trips Planned', value: '3', note: '2 active · 1 draft' },
  { label: 'Destinations Saved', value: '6', note: 'Across 4 continents' },
  { label: 'Days Curated', value: '19', note: 'Balanced pace' },
  { label: 'Est. Budget Saved', value: '18%', note: 'Via route optimization' },
];
