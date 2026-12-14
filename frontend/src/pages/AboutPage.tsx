import React from 'react';
import { ArrowRight, Compass, Cpu, Globe2, Layers } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/common/Button';

const PILLARS = [
  {
    icon: Compass,
    title: 'What VEYRA Is',
    description:
      'VEYRA is an intelligent travel planning platform built to unify destination discovery, route comparison, budget clarity, and personalized itinerary curation in one refined space.',
  },
  {
    icon: Layers,
    title: 'Why It Was Created',
    description:
      'Planning a meaningful trip often turns into dozens of open tabs, scattered notes, and decision fatigue. VEYRA replaces clutter with calm, structured guidance.',
  },
  {
    icon: Cpu,
    title: 'How AI Simplifies Planning',
    description:
      'By understanding your travel pace, budget tier, transport preferences, and personal interests, VEYRA shapes realistic day-by-day plans—never generic checklists.',
  },
  {
    icon: Globe2,
    title: 'Our Vision',
    description:
      'We believe technology should make travel feel more human: less time wrestling with logistics, and more presence in the places you choose to explore.',
  },
];

export const AboutPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      {/* Intro */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#8B9B78]">
            About VEYRA
          </p>
          <h1 className="mt-2 font-serif text-4xl font-semibold leading-tight text-[#20231F] sm:text-5xl">
            Your Journey, Thoughtfully Planned.
          </h1>
          <p className="mt-5 text-base leading-relaxed text-[#777A72]">
            VEYRA was born from a simple observation: the anticipation of a
            journey should feel as inspiring as the journey itself. We combine
            editorial-grade design with intelligent planning tools so every trip
            starts with clarity.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button variant="primary" onClick={() => navigate('/plan')}>
              Plan a Trip
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Button variant="outline" onClick={() => navigate('/explore')}>
              Explore Destinations
            </Button>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="overflow-hidden rounded-3xl border border-[#E8E6DF] bg-white shadow-sm">
            <img
              src="https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1000&q=80"
              alt="Tranquil mountain lake at sunrise"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Four Pillars */}
      <div className="mt-16 grid grid-cols-1 gap-6 md:grid-cols-2">
        {PILLARS.map((pillar) => {
          const Icon = pillar.icon;
          return (
            <div
              key={pillar.title}
              className="rounded-2xl border border-[#E8E6DF] bg-white p-7 shadow-xs"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EBF0E5] text-[#5C6B4B]">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-5 font-serif text-2xl font-semibold text-[#20231F]">
                {pillar.title}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#777A72]">
                {pillar.description}
              </p>
            </div>
          );
        })}
      </div>

      {/* Phase Roadmap Note */}
      <div className="mt-14 rounded-2xl border border-[#E8E6DF] bg-[#F0EEE8] p-7 sm:p-9">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#8B9B78]">
          Platform Roadmap
        </p>
        <h3 className="mt-2 font-serif text-2xl font-semibold text-[#20231F]">
          Phase 1 Foundation &rarr; Phase 2 Intelligence
        </h3>
        <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-[#777A72]">
          Phase 1 establishes VEYRA&apos;s visual identity, responsive
          frontend architecture, FastAPI backend, and Supabase database schema.
          Phase 2 will introduce user authentication, live AI itinerary
          generation, real-time weather and map integrations, and persistent
          trip management.
        </p>
      </div>
    </div>
  );
};
