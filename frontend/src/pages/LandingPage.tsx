import React, { useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Compass,
  MapPin,
  Route,
  Search,
  Sparkles,
  Users,
  Wallet,
  CheckCircle2,
  Clock,
  Sliders,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { DestinationCard } from '../components/cards/DestinationCard';
import { Button } from '../components/common/Button';
import { DestinationModal } from '../components/common/DestinationModal';
import { HeroCityInput } from '../components/common/HeroCityInput';
import { DESTINATIONS } from '../data/destinations';
import { useFavourites } from '../hooks/useFavourites';
import type { Destination } from '../types';

const FEATURES = [
  {
    icon: Compass,
    title: 'Smart Travel Planning',
    description:
      'Organize dates, preferences, and logistics in one calm workspace designed for clarity.',
  },
  {
    icon: Sparkles,
    title: 'Personalized AI Itineraries',
    description:
      'Tailored day-by-day plans shaped around your pace, interests, and travel style.',
  },
  {
    icon: Route,
    title: 'Intelligent Route Discovery',
    description:
      'Compare trains, flights, buses, and scenic drives to find the smoothest connections.',
  },
  {
    icon: Wallet,
    title: 'Budget Optimization',
    description:
      'Keep every journey aligned with your comfort level—from budget-friendly to premium.',
  },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Choose Your Destination',
    description:
      'Browse curated places by mood, season, or region and save the ones that inspire you.',
  },
  {
    step: '02',
    title: 'Customize Your Journey',
    description:
      'Set your dates, preferred transport, budget tier, and the experiences you care about most.',
  },
  {
    step: '03',
    title: 'Explore With Your AI Itinerary',
    description:
      'Receive a structured, adaptable travel plan ready for effortless days on the ground.',
  },
];

const WHY_VEYRA = [
  {
    icon: Sliders,
    title: 'Personalized experiences',
    description:
      'No cookie-cutter tourist checklists. Every recommendation adapts to how you actually like to travel.',
  },
  {
    icon: Sparkles,
    title: 'Smarter travel decisions',
    description:
      'Weigh routes, seasons, and neighbourhoods side by side before you commit to bookings.',
  },
  {
    icon: Clock,
    title: 'Time-efficient planning',
    description:
      'Replace dozens of scattered browser tabs and spreadsheets with one cohesive itinerary.',
  },
  {
    icon: CheckCircle2,
    title: 'Budget-conscious journeys',
    description:
      'Transparent cost expectations help you invest in memorable moments without surprises.',
  },
];

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { isFavourite, toggleFavourite } = useFavourites();
  const [selectedDestination, setSelectedDestination] = useState<Destination | null>(
    null
  );

  // Compact hero search local state
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [travelDate, setTravelDate] = useState('');
  const [travellers, setTravellers] = useState('2');

  const featuredDestinations = DESTINATIONS.filter((d) => d.featured).slice(0, 6);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!origin.trim() && !destination.trim()) {
      toast('Enter a starting location or destination to begin.', { icon: '🧭' });
      return;
    }

    const params = new URLSearchParams();
    if (origin.trim()) params.set('origin', origin.trim());
    if (destination.trim()) params.set('destination', destination.trim());
    if (travelDate) params.set('departureDate', travelDate);
    if (travellers) params.set('travellers', travellers);

    toast.success('Pre-filled your trip brief in Plan a Trip');
    navigate(`/plan?${params.toString()}`);
  };

  return (
    <div>
      {/* FULL-SCREEN HERO SECTION WITH ANIMATED VIDEO BACKGROUND */}
      <section className="relative flex min-h-[calc(100vh-4rem)] w-full items-center overflow-x-clip border-b border-[#E8E6DF] bg-[#20231F]">
        {/* Full-bleed Scenic Fallback & Animated Video Background */}
        <img
          src="https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1920&q=85"
          alt="Scenic winding road through sunlit mountains"
          className="animate-veyra-ken-burns absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <video
          autoPlay
          muted
          loop
          playsInline
          poster="https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1920&q=85"
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-65"
        >
          <source
            src="https://assets.mixkit.co/videos/preview/mixkit-aerial-view-of-a-winding-road-in-the-mountains-42802-large.mp4"
            type="video/mp4"
          />
        </video>
        <div className="absolute inset-0 bg-gradient-to-b from-[#20231F]/65 via-[#20231F]/45 to-[#20231F]/80" />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="max-w-2xl"
          >
                <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1 text-xs font-medium tracking-wide text-[#FAF9F6] backdrop-blur-xs">
                  <Sparkles className="h-3.5 w-3.5 text-[#C8D5B9]" />
                  Your Journey, Thoughtfully Planned
                </span>

                <h1 className="mt-5 font-serif text-4xl font-semibold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-6xl">
                  Every Journey Begins With a Better Plan.
                </h1>

                <p className="mt-5 max-w-xl text-base leading-relaxed text-[#FAF9F6]/90 sm:text-lg">
                  Discover extraordinary destinations, create personalized
                  itineraries and experience travel without the planning stress.
                </p>

                <div className="mt-8 flex flex-wrap gap-3.5">
                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={() => navigate('/plan')}
                  >
                    Plan Your Journey
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="lg"
                    className="border-white/30 bg-white/95 text-[#20231F] hover:bg-white"
                    onClick={() => navigate('/explore')}
                  >
                    Explore Destinations
                  </Button>
                </div>
              </motion.div>

              {/* Compact Trip Search Interface */}
              <motion.form
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.12 }}
                onSubmit={handleHeroSearch}
                className="mt-12 rounded-2xl border border-[#E8E6DF] bg-white/98 p-4 shadow-xl sm:p-5"
                aria-label="Quick trip search"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
                  <HeroCityInput
                    id="hero-origin"
                    label="Starting Location"
                    icon={<MapPin className="h-3.5 w-3.5 text-[#8B9B78]" />}
                    value={origin}
                    onChange={setOrigin}
                    placeholder="e.g. Vijayawada"
                  />

                  <HeroCityInput
                    id="hero-destination"
                    label="Destination"
                    icon={<Compass className="h-3.5 w-3.5 text-[#8B9B78]" />}
                    value={destination}
                    onChange={setDestination}
                    placeholder="e.g. Kyoto, Japan"
                  />

                  <div>
                    <label
                      htmlFor="hero-date"
                      className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#777A72]"
                    >
                      <Calendar className="h-3.5 w-3.5 text-[#8B9B78]" />
                      Travel Date
                    </label>
                    <input
                      id="hero-date"
                      type="date"
                      value={travelDate}
                      onChange={(e) => setTravelDate(e.target.value)}
                      className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#20231F] focus:border-[#8B9B78] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="hero-travellers"
                      className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#777A72]"
                    >
                      <Users className="h-3.5 w-3.5 text-[#8B9B78]" />
                      Travellers
                    </label>
                    <select
                      id="hero-travellers"
                      value={travellers}
                      onChange={(e) => setTravellers(e.target.value)}
                      className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#20231F] focus:border-[#8B9B78] focus:bg-white focus:outline-none"
                    >
                      {[1, 2, 3, 4, 5, 6].map((num) => (
                        <option key={num} value={num}>
                          {num} {num === 1 ? 'Traveller' : 'Travellers'}
                        </option>
                      ))}
                    </select>
                  </div>

                  <Button type="submit" variant="primary" className="w-full py-2.5">
                    <Search className="h-4 w-4" />
                    Continue
                  </Button>
                </div>
              </motion.form>
        </div>
      </section>

      {/* FEATURE HIGHLIGHTS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#8B9B78]">
            Designed for Calm Precision
          </p>
          <h2 className="mt-2 font-serif text-3xl font-semibold text-[#20231F] sm:text-4xl">
            Everything you need to plan with confidence.
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="group rounded-2xl border border-[#E8E6DF] bg-white p-6 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#8B9B78]/60 hover:shadow-md"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EBF0E5] text-[#5C6B4B] transition-colors group-hover:bg-[#8B9B78] group-hover:text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 font-serif text-lg font-semibold text-[#20231F]">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#777A72]">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* DESTINATION DISCOVERY */}
      <section className="border-y border-[#E8E6DF] bg-[#F0EEE8]/65 py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#8B9B78]">
                Destination Discovery
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-[#20231F] sm:text-4xl">
                Places worth lingering in.
              </h2>
            </div>
            <Button variant="outline" onClick={() => navigate('/explore')}>
              View All Destinations
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredDestinations.map((dest) => (
              <DestinationCard
                key={dest.id}
                destination={dest}
                onExplore={setSelectedDestination}
                isFavourite={isFavourite(dest.id)}
                onToggleFavourite={toggleFavourite}
              />
            ))}
          </div>
        </div>
      </section>

      {/* HOW VEYRA WORKS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#8B9B78]">
            How VEYRA Works
          </p>
          <h2 className="mt-2 font-serif text-3xl font-semibold text-[#20231F] sm:text-4xl">
            From inspiration to itinerary in three quiet steps.
          </h2>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {HOW_IT_WORKS.map((item) => (
            <div
              key={item.step}
              className="relative rounded-2xl border border-[#E8E6DF] bg-white p-7 shadow-xs"
            >
              <span className="font-serif text-4xl font-semibold text-[#8B9B78]/45">
                {item.step}
              </span>
              <h3 className="mt-4 font-serif text-xl font-semibold text-[#20231F]">
                {item.title}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#777A72]">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* WHY VEYRA */}
      <section className="border-t border-[#E8E6DF] bg-[#FAF9F6] py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#8B9B78]">
                Why VEYRA
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-[#20231F] sm:text-4xl">
                Built for travellers who value depth over rush.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#777A72] sm:text-base">
                Great travel feels effortless when the details are handled
                thoughtfully. VEYRA brings calm structure to the research phase
                so you can focus on the experience itself.
              </p>
              <div className="mt-7">
                <Button variant="primary" onClick={() => navigate('/plan')}>
                  Start Planning
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-7">
              {WHY_VEYRA.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-[#E8E6DF] bg-white p-6"
                  >
                    <Icon className="h-5 w-5 text-[#8B9B78]" />
                    <h3 className="mt-3.5 font-serif text-lg font-semibold text-[#20231F]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#777A72]">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <DestinationModal
        destination={selectedDestination}
        onClose={() => setSelectedDestination(null)}
      />
    </div>
  );
};
