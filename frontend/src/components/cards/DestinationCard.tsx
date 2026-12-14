import React from 'react';
import { ArrowUpRight, Heart, MapPin } from 'lucide-react';
import { motion } from 'framer-motion';
import type { Destination } from '../../types';

interface DestinationCardProps {
  destination: Destination;
  onExplore: (destination: Destination) => void;
  isFavourite?: boolean;
  onToggleFavourite?: (id: string) => void;
}

export const DestinationCard: React.FC<DestinationCardProps> = ({
  destination,
  onExplore,
  isFavourite = false,
  onToggleFavourite,
}) => {
  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.35 }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[#E8E6DF] bg-white shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-md"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F0EEE8]">
        <img
          src={destination.imageUrl}
          alt={`${destination.name}, ${destination.country}`}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#20231F]/35 via-transparent to-transparent" />

        <div className="absolute left-3.5 top-3.5">
          <span className="inline-flex items-center rounded-full bg-white/92 px-3 py-1 text-xs font-medium text-[#20231F] backdrop-blur-xs">
            {destination.category}
          </span>
        </div>

        {onToggleFavourite && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavourite(destination.id);
            }}
            aria-label={
              isFavourite
                ? `Remove ${destination.name} from favourites`
                : `Save ${destination.name} to favourites`
            }
            className="absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/92 text-[#20231F] shadow-xs transition-colors hover:bg-white cursor-pointer"
          >
            <Heart
              className={`h-4 w-4 transition-colors ${
                isFavourite ? 'fill-[#8B9B78] text-[#8B9B78]' : 'text-[#20231F]'
              }`}
            />
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-center gap-1.5 text-xs font-medium text-[#777A72]">
          <MapPin className="h-3.5 w-3.5 text-[#8B9B78]" />
          <span>{destination.country}</span>
          <span className="text-[#E8E6DF]">•</span>
          <span>{destination.budgetTier}</span>
        </div>

        <h3 className="mt-2 font-serif text-xl font-semibold text-[#20231F]">
          {destination.name}
        </h3>

        <p className="mt-2 flex-1 text-sm leading-relaxed text-[#777A72]">
          {destination.shortDescription}
        </p>

        <div className="mt-5 flex items-center justify-between border-t border-[#E8E6DF] pt-4">
          <span className="text-xs text-[#777A72]">{destination.bestTime}</span>
          <button
            type="button"
            onClick={() => onExplore(destination)}
            className="inline-flex items-center gap-1 text-sm font-medium text-[#20231F] transition-colors hover:text-[#8B9B78] cursor-pointer"
          >
            Explore
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </button>
        </div>
      </div>
    </motion.article>
  );
};
