import type { Destination, DestinationCategory } from '../types';

export const DESTINATION_CATEGORIES: DestinationCategory[] = [
  'All',
  'Nature',
  'Adventure',
  'Historical',
  'Beaches',
  'Food and culture',
  'Shopping',
];

export const DESTINATIONS: Destination[] = [
  {
    id: 'dest-kyoto',
    slug: 'kyoto-japan',
    name: 'Kyoto',
    country: 'Japan',
    region: 'Kansai, East Asia',
    category: 'Historical',
    shortDescription:
      'Serene bamboo groves, centuries-old wooden temples, and quiet lantern-lit alleyways.',
    longDescription:
      'Kyoto balances timeless imperial heritage with refined modern craft. Spend mornings in quiet Zen gardens, afternoons in historic tea houses, and evenings walking along the Kamogawa River.',
    imageUrl:
      'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1200&q=80',
    bestTime: 'March – May, October – November',
    budgetTier: 'Moderate',
    highlights: ['Arashiyama Bamboo Grove', 'Fushimi Inari Taisha', 'Gion District'],
    featured: true,
  },
  {
    id: 'dest-amalfi',
    slug: 'amalfi-coast-italy',
    name: 'Amalfi Coast',
    country: 'Italy',
    region: 'Campania, Southern Europe',
    category: 'Beaches',
    shortDescription:
      'Sun-drenched cliffside villages, azure Mediterranean coves, and coastal lemon terraces.',
    longDescription:
      'Stretching along the Sorrentine Peninsula, the Amalfi Coast offers dramatic coastal drives, quiet pebble beaches, and effortless Italian hospitality.',
    imageUrl:
      'https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=1200&q=80',
    bestTime: 'May – June, September – October',
    budgetTier: 'Premium',
    highlights: ['Positano Cliffside', 'Ravello Gardens', 'Path of the Gods'],
    featured: true,
  },
  {
    id: 'dest-banff',
    slug: 'banff-canada',
    name: 'Banff',
    country: 'Canada',
    region: 'Alberta, North America',
    category: 'Nature',
    shortDescription:
      'Glacial turquoise lakes framed by towering Canadian Rockies and alpine pine forests.',
    longDescription:
      'Banff National Park is a sanctuary of crisp mountain air, mirror-like alpine lakes, and scenic trails suited for both gentle strolls and full-day treks.',
    imageUrl:
      'https://images.unsplash.com/photo-1503614472-8c93d56e92ce?auto=format&fit=crop&w=1200&q=80',
    bestTime: 'June – September',
    budgetTier: 'Moderate',
    highlights: ['Lake Louise', 'Moraine Lake', 'Icefields Parkway'],
    featured: true,
  },
  {
    id: 'dest-queenstown',
    slug: 'queenstown-new-zealand',
    name: 'Queenstown',
    country: 'New Zealand',
    region: 'Otago, South Island',
    category: 'Adventure',
    shortDescription:
      'Dramatic fjords, alpine ridges, and world-class outdoor expeditions beside Lake Wakatipu.',
    longDescription:
      'Surrounded by the Remarkables mountain range, Queenstown blends high-altitude adventure with tranquil lakeside vineyards and scenic heli-hikes.',
    imageUrl:
      'https://images.unsplash.com/photo-1507699622108-4be3abd695ad?auto=format&fit=crop&w=1200&q=80',
    bestTime: 'December – March, June – August',
    budgetTier: 'Moderate',
    highlights: ['Milford Sound', 'Ben Lomond Track', 'Lake Wakatipu'],
    featured: true,
  },
  {
    id: 'dest-lisbon',
    slug: 'lisbon-portugal',
    name: 'Lisbon',
    country: 'Portugal',
    region: 'Estremadura, Western Europe',
    category: 'Food and culture',
    shortDescription:
      'Pastel-hued hills, Atlantic viewpoints, artisan bakeries, and soulful Fado evenings.',
    longDescription:
      'Lisbon rewards slow exploration—ride vintage yellow trams up tiled streets, sample fresh seafood along the Tagus, and watch the sunset from Miradouro da Senhora do Monte.',
    imageUrl:
      'https://images.unsplash.com/photo-1513735492246-483525079686?auto=format&fit=crop&w=1200&q=80',
    bestTime: 'April – June, September – October',
    budgetTier: 'Budget-friendly',
    highlights: ['Alfama Quarter', 'Time Out Market', 'Belém Waterfront'],
    featured: true,
  },
  {
    id: 'dest-milan',
    slug: 'milan-italy',
    name: 'Milan',
    country: 'Italy',
    region: 'Lombardy, Northern Italy',
    category: 'Shopping',
    shortDescription:
      'Architectural galleries, independent design ateliers, and timeless European craftsmanship.',
    longDescription:
      'Beyond its iconic cathedral and historic arcades, Milan invites travellers into quiet courtyard cafés, contemporary design studios, and curated fashion boutiques.',
    imageUrl:
      'https://images.unsplash.com/photo-1513581166391-887a96ddeafd?auto=format&fit=crop&w=1200&q=80',
    bestTime: 'April – June, September – October',
    budgetTier: 'Premium',
    highlights: ['Galleria Vittorio Emanuele II', 'Brera District', 'Navigli Canals'],
    featured: true,
  },
  {
    id: 'dest-reykjavik',
    slug: 'reykjavik-iceland',
    name: 'Reykjavik & South Coast',
    country: 'Iceland',
    region: 'Capital Region, Nordic',
    category: 'Nature',
    shortDescription:
      'Volcanic black-sand beaches, geothermal lagoons, and sweeping subarctic horizons.',
    longDescription:
      'Use Reykjavik as a calm base for exploring thundering waterfalls, basalt sea stacks, and northern lights under expansive Nordic skies.',
    imageUrl:
      'https://images.unsplash.com/photo-1504893524553-b855bce32c67?auto=format&fit=crop&w=1200&q=80',
    bestTime: 'June – August, September – March',
    budgetTier: 'Premium',
    highlights: ['Reynisfjara Beach', 'Golden Circle', 'Sky Lagoon'],
  },
  {
    id: 'dest-marrakech',
    slug: 'marrakech-morocco',
    name: 'Marrakech',
    country: 'Morocco',
    region: 'Marrakech-Safi, North Africa',
    category: 'Food and culture',
    shortDescription:
      'Fragrant spice souks, tranquil courtyard riads, and Atlas Mountain day escapes.',
    longDescription:
      'Behind terracotta walls, Marrakech reveals serene tiled courtyards, vibrant culinary traditions, and centuries-old artisan guilds.',
    imageUrl:
      'https://images.unsplash.com/photo-1597212618440-806262de4f6b?auto=format&fit=crop&w=1200&q=80',
    bestTime: 'March – May, October – November',
    budgetTier: 'Budget-friendly',
    highlights: ['Jardin Majorelle', 'Medina Souks', 'Agafay Desert'],
  },
  {
    id: 'dest-seoul',
    slug: 'seoul-south-korea',
    name: 'Seoul',
    country: 'South Korea',
    region: 'Sudogwon, East Asia',
    category: 'Shopping',
    shortDescription:
      'Minimalist concept stores, royal hanok villages, and late-night culinary markets.',
    longDescription:
      'Seoul pairs sleek contemporary architecture with tranquil mountain trails and historic palaces—ideal for travellers who appreciate design, food, and culture.',
    imageUrl:
      'https://images.unsplash.com/photo-1538485399081-7191377e8241?auto=format&fit=crop&w=1200&q=80',
    bestTime: 'April – June, September – November',
    budgetTier: 'Moderate',
    highlights: ['Bukchon Hanok Village', 'Seongsu-dong Boutiques', 'Gwangjang Market'],
  },
];
