import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Loader2, MapPin, Search, X } from 'lucide-react';
import { mapsService } from '../../services/mapsService';
import type { PlaceSuggestion, SelectedLocation } from '../../types/maps';

interface LocationAutocompleteProps {
  id: string;
  placeholder: string;
  value: SelectedLocation | null;
  initialQuery?: string;
  error?: string;
  onSelect: (location: SelectedLocation | null) => void;
}

function createSessionToken(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export const LocationAutocomplete: React.FC<LocationAutocompleteProps> = ({
  id,
  placeholder,
  value,
  initialQuery = '',
  error,
  onSelect,
}) => {
  const [inputValue, setInputValue] = useState(
    value?.formattedAddress || initialQuery
  );
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const sessionTokenRef = useRef<string>(createSessionToken());
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (value) {
      setInputValue(value.formattedAddress);
    }
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    // Do not re-fetch if input matches currently selected verified location
    if (value && inputValue === value.formattedAddress) {
      return;
    }

    const trimmed = inputValue.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setApiError(null);
      setLoading(false);
      return;
    }

    const timer = window.setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setApiError(null);
      try {
        const results = await mapsService.autocomplete(
          trimmed,
          sessionTokenRef.current,
          controller.signal
        );
        setSuggestions(results);
        setIsOpen(true);
      } catch (err) {
        if (err instanceof Error && err.name === 'CanceledError') return;
        setSuggestions([]);
        setApiError(
          err instanceof Error
            ? err.message
            : 'Unable to fetch location suggestions.'
        );
        setIsOpen(true);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => {
      window.clearTimeout(timer);
    };
  }, [inputValue, value]);

  const handleSelectSuggestion = async (suggestion: PlaceSuggestion) => {
    setResolving(true);
    setApiError(null);
    try {
      const details = await mapsService.getPlaceDetails(
        suggestion.placeId,
        sessionTokenRef.current
      );
      onSelect(details);
      setInputValue(details.formattedAddress);
      setIsOpen(false);
      // Rotate session token after completing a place selection
      sessionTokenRef.current = createSessionToken();
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : 'Could not retrieve coordinates for this location.'
      );
    } finally {
      setResolving(false);
    }
  };

  const handleInputChange = (nextText: string) => {
    setInputValue(nextText);
    if (value) {
      // Clear verified selection if user edits text manually
      onSelect(null);
    }
    if (nextText.trim().length >= 2) {
      setIsOpen(true);
    }
  };

  const handleClear = () => {
    setInputValue('');
    setSuggestions([]);
    setApiError(null);
    setIsOpen(false);
    onSelect(null);
    sessionTokenRef.current = createSessionToken();
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777A72]" />
        <input
          id={id}
          type="text"
          value={inputValue}
          onChange={(e) => handleInputChange(e.target.value)}
          onFocus={() => {
            if (suggestions.length > 0 || apiError) setIsOpen(true);
          }}
          placeholder={placeholder}
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          className={`w-full rounded-xl border bg-[#FAF9F6] py-2.5 pl-10 pr-10 text-sm text-[#20231F] placeholder:text-[#777A72]/65 focus:bg-white focus:outline-none ${
            error
              ? 'border-red-400 focus:border-red-500'
              : 'border-[#E8E6DF] focus:border-[#8B9B78]'
          }`}
        />

        {(loading || resolving) && (
          <Loader2 className="absolute right-9 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[#8B9B78]" />
        )}

        {inputValue && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear location search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#777A72] hover:bg-[#F0EEE8] hover:text-[#20231F] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Dropdown */}
      {isOpen && (
        <div
          role="listbox"
          className="absolute z-30 mt-1.5 max-h-64 w-full overflow-y-auto rounded-xl border border-[#E8E6DF] bg-white p-1.5 shadow-lg"
        >
          {apiError ? (
            <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <span>{apiError}</span>
            </div>
          ) : loading ? (
            <div className="px-3 py-4 text-center text-xs text-[#777A72]">
              Searching locations...
            </div>
          ) : suggestions.length === 0 ? (
            <div className="px-3 py-4 text-center text-xs text-[#777A72]">
              No matching locations found. Try a city, airport, or railway station.
            </div>
          ) : (
            suggestions.map((item) => (
              <button
                key={item.placeId}
                type="button"
                role="option"
                onClick={() => handleSelectSuggestion(item)}
                className="flex w-full items-start gap-2.5 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-[#FAF9F6] cursor-pointer"
              >
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#8B9B78]" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#20231F]">
                    {item.name}
                  </p>
                  <p className="truncate text-xs text-[#777A72]">
                    {item.formattedAddress}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};
