import React from 'react';
import { Trash2 } from 'lucide-react';
import type { PackingItem as PackingItemType } from '../../types/weather';

interface PackingItemProps {
  item: PackingItemType;
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
}

export const PackingItem: React.FC<PackingItemProps> = ({
  item,
  onToggle,
  onRemove,
}) => {
  return (
    <div className="flex items-start justify-between gap-2 rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2.5 text-xs">
      <label className="flex items-start gap-2.5 cursor-pointer flex-1">
        <input
          type="checkbox"
          checked={item.packed}
          onChange={() => onToggle(item.id)}
          className="mt-0.5 h-4 w-4 rounded border-[#E8E6DF] accent-[#8B9B78]"
        />
        <div>
          <p
            className={`font-medium ${
              item.packed
                ? 'line-through text-[#777A72]'
                : 'text-[#20231F]'
            }`}
          >
            {item.name}
          </p>
          <p className="text-[11px] text-[#777A72]">{item.reason}</p>
        </div>
      </label>

      <button
        type="button"
        onClick={() => onRemove(item.id)}
        aria-label={`Remove ${item.name}`}
        className="rounded-md p-1 text-[#777A72] hover:bg-red-50 hover:text-red-600 cursor-pointer"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};
