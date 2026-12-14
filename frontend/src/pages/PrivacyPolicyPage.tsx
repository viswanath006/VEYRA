import React from 'react';
import { ShieldCheck } from 'lucide-react';

export const PrivacyPolicyPage: React.FC = () => {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="inline-flex items-center gap-2 rounded-full bg-[#EBF0E5] px-3.5 py-1 text-xs font-medium text-[#5C6B4B]">
        <ShieldCheck className="h-3.5 w-3.5" />
        Privacy &amp; Data Protection
      </div>
      <h1 className="mt-4 font-serif text-4xl font-semibold text-[#20231F]">
        Privacy Policy
      </h1>
      <p className="mt-2 text-sm text-[#777A72]">
        Last updated: December 14, 2026 · VEYRA Travel Technologies
      </p>

      <div className="mt-10 space-y-8 rounded-2xl border border-[#E8E6DF] bg-white p-6 text-sm leading-relaxed text-[#20231F] sm:p-10">
        <section>
          <h2 className="font-serif text-xl font-semibold">1. Information We Collect</h2>
          <p className="mt-2 text-[#777A72]">
            VEYRA collects only the information needed to provide personalized travel planning:
            your account email and profile name, saved trip parameters (dates, traveller count,
            preferences), user-authored notes, budget/expense entries, packing checklists,
            uploaded travel documents, and travel assistant conversation history.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-xl font-semibold">2. Third-Party Service Disclosures</h2>
          <ul className="mt-2 list-disc space-y-2 pl-5 text-[#777A72]">
            <li>
              <strong className="text-[#20231F]">Supabase:</strong> Provides authentication,
              PostgreSQL database storage with Row Level Security (RLS), and private file storage
              for uploaded trip attachments.
            </li>
            <li>
              <strong className="text-[#20231F]">Google Maps Platform:</strong> Provides place
              autocomplete, destination discovery, route computation, and interactive maps. VEYRA
              stores only permitted Google Place IDs and refreshes place details on demand rather
              than permanently archiving restricted provider content.
            </li>
            <li>
              <strong className="text-[#20231F]">OpenAI:</strong> Powers itinerary proposals and
              the VEYRA AI Travel Assistant using the OpenAI Responses API. Only relevant trip
              context is sent; passwords, tokens, and private documents are never shared.
            </li>
            <li>
              <strong className="text-[#20231F]">OpenWeather:</strong> Provides current conditions
              and forecasts for destination coordinates to power weather-aware insights.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="font-serif text-xl font-semibold">3. AI Usage &amp; Accuracy</h2>
          <p className="mt-2 text-[#777A72]">
            AI-generated itineraries, activity durations, and recommendations are planning
            proposals. VEYRA grounds place details, routes, and weather in external API data, but
            you should verify schedules, opening hours, and travel advisories before departure.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-xl font-semibold">4. Sessions &amp; Local Storage</h2>
          <p className="mt-2 text-[#777A72]">
            VEYRA uses browser storage strictly for Supabase authentication session persistence
            and in-progress trip planning drafts. We do not use third-party advertising trackers.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-xl font-semibold">5. Data Retention &amp; Account Deletion</h2>
          <p className="mt-2 text-[#777A72]">
            Saved trips, expenses, packing items, notes, attachments, conversations, and share
            links remain under your account until you delete them or request full account
            deletion. You can delete individual trips, revoke share links, or sign out at any
            time. To request complete account and data erasure, contact{' '}
            <a href="mailto:hello@veyra.travel" className="text-[#20231F] underline">
              hello@veyra.travel
            </a>
            .
          </p>
        </section>
      </div>
    </div>
  );
};
