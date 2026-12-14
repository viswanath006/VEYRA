import React from 'react';
import { FileText } from 'lucide-react';

export const TermsOfServicePage: React.FC = () => {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="inline-flex items-center gap-2 rounded-full bg-[#EBF0E5] px-3.5 py-1 text-xs font-medium text-[#5C6B4B]">
        <FileText className="h-3.5 w-3.5" />
        Terms &amp; Disclosures
      </div>
      <h1 className="mt-4 font-serif text-4xl font-semibold text-[#20231F]">
        Terms of Service
      </h1>
      <p className="mt-2 text-sm text-[#777A72]">
        Last updated: December 14, 2026 · VEYRA Travel Technologies
      </p>

      <div className="mt-10 space-y-8 rounded-2xl border border-[#E8E6DF] bg-white p-6 text-sm leading-relaxed text-[#20231F] sm:p-10">
        <section>
          <h2 className="font-serif text-xl font-semibold">1. Service Scope</h2>
          <p className="mt-2 text-[#777A72]">
            VEYRA provides travel planning, itinerary scheduling, route comparison, budget
            estimation, weather insights, and trip organization tools. VEYRA does not execute
            bookings, ticket purchases, or financial transactions on your behalf.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-xl font-semibold">2. User Responsibilities</h2>
          <p className="mt-2 text-[#777A72]">
            You are responsible for safeguarding your account credentials, ensuring uploaded
            documents (PDF, JPEG, PNG, WEBP up to 5 MB) are lawful and authorized, and managing
            read-only trip share links responsibly. Share links can be revoked at any time from
            your saved trip page.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-xl font-semibold">3. Estimates &amp; External Data</h2>
          <p className="mt-2 text-[#777A72]">
            Budget calculations distinguish between verified quotes, user-entered amounts,
            calculated estimates, and unknown costs. Weather forecasts and route durations are
            provided by third-party APIs and are subject to real-world changes.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-xl font-semibold">4. Contact</h2>
          <p className="mt-2 text-[#777A72]">
            For support, privacy requests, or account deletion inquiries, email{' '}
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
