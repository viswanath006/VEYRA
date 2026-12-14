import React from 'react';
import { Compass, MapPin } from 'lucide-react';
import type { SelectedLocation } from '../../types/maps';
import { LocationAutocomplete } from './LocationAutocomplete';
import { SelectedLocationCard } from './SelectedLocationCard';

interface LocationSearchFieldProps {
  id: string;
  label: string;
  placeholder: string;
  kind: 'origin' | 'destination';
  value: SelectedLocation | null;
  initialQuery?: string;
  error?: string;
  onChange: (location: SelectedLocation | null) => void;
}

export const LocationSearchField: React.FC<LocationSearchFieldProps> = ({
  id,
  label,
  placeholder,
  kind,
  value,
  initialQuery,
  error,
  onChange,
}) => {
  const Icon = kind === 'origin' ? MapPin : Compass;

  return (
    <div className="space-y-2">
      <label
        htmlFor={id}
        className="flex items-center gap-1.5 text-xs font-medium text-[#20231F]"
      >
        <Icon className="h-3.5 w-3.5 text-[#8B9B78]" />
        {label}
      </label>

      {value ? (
        <SelectedLocationCard
          label={label}
          location={value}
          onClear={() => onChange(null)}
        />
      ) : (
        <LocationAutocomplete
          id={id}
          placeholder={placeholder}
          value={value}
          initialQuery={initialQuery}
          error={error}
          onSelect={onChange}
        />
      )}

      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
};
