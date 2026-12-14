import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, MapPin } from 'lucide-react';
import { mapsService } from '../../services/mapsService';

interface CitySuggestion {
  id: string;
  primaryText: string;
  secondaryText: string;
  fullLabel: string;
}

const POPULAR_CITIES: CitySuggestion[] = [
  { id: 'vijayawada', primaryText: 'Vijayawada', secondaryText: 'Andhra Pradesh, India', fullLabel: 'Vijayawada, Andhra Pradesh, India' },
  { id: 'visakhapatnam', primaryText: 'Visakhapatnam', secondaryText: 'Andhra Pradesh, India', fullLabel: 'Visakhapatnam, Andhra Pradesh, India' },
  { id: 'tirupati', primaryText: 'Tirupati', secondaryText: 'Andhra Pradesh, India', fullLabel: 'Tirupati, Andhra Pradesh, India' },
  { id: 'araku-valley', primaryText: 'Araku Valley', secondaryText: 'Andhra Pradesh, India', fullLabel: 'Araku Valley, Andhra Pradesh, India' },
  { id: 'hyderabad', primaryText: 'Hyderabad', secondaryText: 'Telangana, India', fullLabel: 'Hyderabad, Telangana, India' },
  { id: 'bengaluru', primaryText: 'Bengaluru', secondaryText: 'Karnataka, India', fullLabel: 'Bengaluru, Karnataka, India' },
  { id: 'mysuru', primaryText: 'Mysuru', secondaryText: 'Karnataka, India', fullLabel: 'Mysuru, Karnataka, India' },
  { id: 'chennai', primaryText: 'Chennai', secondaryText: 'Tamil Nadu, India', fullLabel: 'Chennai, Tamil Nadu, India' },
  { id: 'ooty', primaryText: 'Ooty', secondaryText: 'Tamil Nadu, India', fullLabel: 'Ooty, Tamil Nadu, India' },
  { id: 'kochi', primaryText: 'Kochi', secondaryText: 'Kerala, India', fullLabel: 'Kochi, Kerala, India' },
  { id: 'munnar', primaryText: 'Munnar', secondaryText: 'Kerala, India', fullLabel: 'Munnar, Kerala, India' },
  { id: 'goa', primaryText: 'Goa', secondaryText: 'India', fullLabel: 'Goa, India' },
  { id: 'mumbai', primaryText: 'Mumbai', secondaryText: 'Maharashtra, India', fullLabel: 'Mumbai, Maharashtra, India' },
  { id: 'pune', primaryText: 'Pune', secondaryText: 'Maharashtra, India', fullLabel: 'Pune, Maharashtra, India' },
  { id: 'new-delhi', primaryText: 'New Delhi', secondaryText: 'Delhi, India', fullLabel: 'New Delhi, Delhi, India' },
  { id: 'jaipur', primaryText: 'Jaipur', secondaryText: 'Rajasthan, India', fullLabel: 'Jaipur, Rajasthan, India' },
  { id: 'udaipur', primaryText: 'Udaipur', secondaryText: 'Rajasthan, India', fullLabel: 'Udaipur, Rajasthan, India' },
  { id: 'varanasi', primaryText: 'Varanasi', secondaryText: 'Uttar Pradesh, India', fullLabel: 'Varanasi, Uttar Pradesh, India' },
  { id: 'rishikesh', primaryText: 'Rishikesh', secondaryText: 'Uttarakhand, India', fullLabel: 'Rishikesh, Uttarakhand, India' },
  { id: 'manali', primaryText: 'Manali', secondaryText: 'Himachal Pradesh, India', fullLabel: 'Manali, Himachal Pradesh, India' },
  { id: 'kolkata', primaryText: 'Kolkata', secondaryText: 'West Bengal, India', fullLabel: 'Kolkata, West Bengal, India' },
  { id: 'darjeeling', primaryText: 'Darjeeling', secondaryText: 'West Bengal, India', fullLabel: 'Darjeeling, West Bengal, India' },
  { id: 'kyoto', primaryText: 'Kyoto', secondaryText: 'Japan', fullLabel: 'Kyoto, Japan' },
  { id: 'tokyo', primaryText: 'Tokyo', secondaryText: 'Japan', fullLabel: 'Tokyo, Japan' },
  { id: 'lisbon', primaryText: 'Lisbon', secondaryText: 'Portugal', fullLabel: 'Lisbon, Portugal' },
  { id: 'paris', primaryText: 'Paris', secondaryText: 'France', fullLabel: 'Paris, France' },
  { id: 'london', primaryText: 'London', secondaryText: 'United Kingdom', fullLabel: 'London, United Kingdom' },
  { id: 'singapore', primaryText: 'Singapore', secondaryText: 'Singapore', fullLabel: 'Singapore' },
  { id: 'dubai', primaryText: 'Dubai', secondaryText: 'United Arab Emirates', fullLabel: 'Dubai, United Arab Emirates' },
  { id: 'bali', primaryText: 'Bali', secondaryText: 'Indonesia', fullLabel: 'Bali, Indonesia' },
  { id: 'new-york', primaryText: 'New York', secondaryText: 'NY, United States', fullLabel: 'New York, NY, United States' },
];

interface HeroCityInputProps {
  id: string;
  label: string;
  icon: React.ReactNode;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}

export const HeroCityInput: React.FC<HeroCityInputProps> = ({
  id,
  label,
  icon,
  value,
  onChange,
  placeholder,
}) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [remoteSuggestions, setRemoteSuggestions] = useState<CitySuggestion[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const sessionTokenRef = useRef<string>(
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}`
  );

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const trimmed = value.trim();
    if (trimmed.length < 2) {
      setRemoteSuggestions([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const results = await mapsService.autocomplete(
          trimmed,
          sessionTokenRef.current
        );
        if (!cancelled) {
          setRemoteSuggestions(
            results.map((item) => ({
              id: item.placeId,
              primaryText: item.name || item.formattedAddress,
              secondaryText: item.secondaryText || item.formattedAddress || '',
              fullLabel: item.formattedAddress || item.name,
            }))
          );
        }
      } catch {
        if (!cancelled) setRemoteSuggestions([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [value]);

  const fallbackSuggestions = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return POPULAR_CITIES.slice(0, 6);
    return POPULAR_CITIES.filter(
      (c) =>
        c.primaryText.toLowerCase().includes(q) ||
        c.secondaryText.toLowerCase().includes(q)
    ).slice(0, 6);
  }, [value]);

  const suggestions =
    remoteSuggestions.length > 0 ? remoteSuggestions : fallbackSuggestions;

  return (
    <div ref={containerRef} className="relative">
      <label
        htmlFor={id}
        className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#777A72]"
      >
        {icon}
        {label}
      </label>

      <div className="relative">
        <input
          id={id}
          type="text"
          autoComplete="off"
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          aria-autocomplete="list"
          aria-expanded={open && suggestions.length > 0}
          className="w-full rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3.5 py-2.5 pr-8 text-sm text-[#20231F] placeholder:text-[#777A72]/60 focus:border-[#8B9B78] focus:bg-white focus:outline-none"
        />
        {loading && (
          <Loader2 className="absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-[#8B9B78]" />
        )}
      </div>

      {open && suggestions.length > 0 && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 top-full z-40 mt-1.5 max-h-60 overflow-y-auto rounded-2xl border border-[#E8E6DF] bg-white p-1.5 shadow-xl"
        >
          {suggestions.map((city) => (
            <li key={city.id}>
              <button
                type="button"
                onClick={() => {
                  onChange(city.fullLabel);
                  setOpen(false);
                }}
                className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left transition-colors hover:bg-[#FAF9F6] cursor-pointer"
              >
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8B9B78]" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#20231F]">
                    {city.primaryText}
                  </p>
                  {city.secondaryText && (
                    <p className="truncate text-xs text-[#777A72]">
                      {city.secondaryText}
                    </p>
                  )}
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
