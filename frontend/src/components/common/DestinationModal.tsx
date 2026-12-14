import React from 'react';
import { Calendar, MapPin, Sparkles, Wallet, X, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { Destination } from '../../types';
import { Button } from './Button';

interface DestinationModalProps {
  destination: Destination | null;
  onClose: () => void;
}

export const DestinationModal: React.FC<DestinationModalProps> = ({
  destination,
  onClose,
}) => {
  const navigate = useNavigate();

  if (!destination) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#20231F]/45 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="destination-modal-title"
    >
      <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-[#E8E6DF] bg-white shadow-2xl">
        <button
          onClick={onClose}
          aria-label="Close destination details"
          className="absolute right-4 top-4 z-10 rounded-full bg-white/90 p-2 text-[#20231F] shadow-sm hover:bg-white transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="h-64 w-full overflow-hidden">
          <img
            src={destination.imageUrl}
            alt={`${destination.name}, ${destination.country}`}
            className="h-full w-full object-cover"
          />
        </div>

        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#5C6B4B]">
            <span className="rounded-full bg-[#EBF0E5] px-3 py-1">
              {destination.category}
            </span>
            <span className="inline-flex items-center gap-1 text-[#777A72]">
              <MapPin className="h-3.5 w-3.5" />
              {destination.country} · {destination.region}
            </span>
          </div>

          <h2
            id="destination-modal-title"
            className="mt-3 font-serif text-3xl font-semibold text-[#20231F]"
          >
            {destination.name}
          </h2>

          <p className="mt-3 text-sm leading-relaxed text-[#777A72]">
            {destination.longDescription}
          </p>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] p-4">
            <div className="flex items-start gap-2.5">
              <Calendar className="h-4 w-4 mt-0.5 text-[#8B9B78]" />
              <div>
                <p className="text-xs font-medium text-[#20231F]">Best Time to Visit</p>
                <p className="text-xs text-[#777A72]">{destination.bestTime}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Wallet className="h-4 w-4 mt-0.5 text-[#8B9B78]" />
              <div>
                <p className="text-xs font-medium text-[#20231F]">Typical Budget</p>
                <p className="text-xs text-[#777A72]">{destination.budgetTier}</p>
              </div>
            </div>
          </div>

          <div className="mt-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#777A72]">
              Curated Highlights
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {destination.highlights.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E6DF] bg-white px-3 py-1 text-xs text-[#20231F]"
                >
                  <Sparkles className="h-3 w-3 text-[#8B9B78]" />
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-end">
            <Button variant="outline" onClick={onClose}>
              Keep Exploring
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                onClose();
                navigate(`/plan?destination=${encodeURIComponent(`${destination.name}, ${destination.country}`)}`);
              }}
            >
              Plan a Trip Here
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
