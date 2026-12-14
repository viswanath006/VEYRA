import React from 'react';
import type { PackingItem as PackingItemType } from '../../types/weather';
import { PackingItem } from './PackingItem';

interface PackingCategoryProps {
  title: string;
  items: PackingItemType[];
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
}

export const PackingCategory: React.FC<PackingCategoryProps> = ({
  title,
  items,
  onToggle,
  onRemove,
}) => {
  if (items.length === 0) return null;

  return (
    <div className="space-y-2">
      <h4 className="text-xs font-semibold uppercase tracking-wider text-[#777A72]">
        {title} ({items.filter((i) => i.packed).length}/{items.length})
      </h4>
      <div className="space-y-2">
        {items.map((item) => (
          <PackingItem
            key={item.id}
            item={item}
            onToggle={onToggle}
            onRemove={onRemove}
          />
        ))}
      </div>
    </div>
  );
};
