import React from 'react';
import { Compass, Globe, Camera, Mail, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-[#E8E6DF] bg-[#F0EEE8] text-[#20231F]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          {/* Brand */}
          <div className="md:col-span-2">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#20231F] text-[#FAF9F6]">
                <Compass className="h-4.5 w-4.5 text-[#8B9B78]" />
              </span>
              <span className="font-serif text-xl font-semibold tracking-tight">
                VEYRA
              </span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#777A72]">
              Your Journey, Thoughtfully Planned. VEYRA brings calm intelligence
              to destination discovery, route comparison, and personalized trip
              planning.
            </p>
          </div>

          {/* Navigation */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#20231F]">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#777A72]">
              <li>
                <Link to="/" className="hover:text-[#20231F] transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/explore" className="hover:text-[#20231F] transition-colors">
                  Explore Destinations
                </Link>
              </li>
              <li>
                <Link to="/plan" className="hover:text-[#20231F] transition-colors">
                  Plan a Trip
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-[#20231F] transition-colors">
                  My Trips
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-[#20231F] transition-colors">
                  About VEYRA
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Social */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#20231F]">
              Connect
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#777A72]">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-[#8B9B78]" />
                <span>hello@veyra.travel</span>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#8B9B78]" />
                <span>San Francisco · Lisbon</span>
              </li>
            </ul>

            <div className="mt-5 flex items-center gap-3">
              <a
                href="#social-instagram"
                onClick={(e) => e.preventDefault()}
                aria-label="VEYRA on Instagram (coming soon)"
                title="Instagram (coming soon)"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E8E6DF] bg-white text-[#777A72] transition-colors hover:border-[#8B9B78] hover:text-[#20231F]"
              >
                <Camera className="h-4 w-4" />
              </a>
              <a
                href="#social-web"
                onClick={(e) => e.preventDefault()}
                aria-label="VEYRA Journal (coming soon)"
                title="VEYRA Journal (coming soon)"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E8E6DF] bg-white text-[#777A72] transition-colors hover:border-[#8B9B78] hover:text-[#20231F]"
              >
                <Globe className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-[#E8E6DF] pt-6 text-xs text-[#777A72] sm:flex-row">
          <p>&copy; {new Date().getFullYear()} VEYRA Travel Technologies. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link to="/privacy" className="hover:text-[#20231F] transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-[#20231F] transition-colors">
              Terms of Service
            </Link>
            <span>Crafted for thoughtful exploration</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
