import React, { useState } from 'react';
import { Backpack, Plus } from 'lucide-react';
import type { PackingItem } from '../../types/weather';
import { Button } from '../common/Button';
import { PackingCategory } from './PackingCategory';

interface PackingChecklistProps {
  items: PackingItem[];
  onChange: (next: PackingItem[]) => void;
}

const CATEGORIES: PackingItem['category'][] = [
  'Clothing',
  'Travel Essentials',
  'Activity-Specific',
  'Weather-Specific',
];

export const PackingChecklist: React.FC<PackingChecklistProps> = ({
  items,
  onChange,
}) => {
  const [customName, setCustomName] = useState('');

  const packedCount = items.filter((i) => i.packed).length;
  const pct = items.length > 0 ? Math.round((packedCount / items.length) * 100) : 0;

  const handleToggle = (id: string) => {
    onChange(items.map((i) => (i.id === id ? { ...i, packed: !i.packed } : i)));
  };

  const handleRemove = (id: string) => {
    onChange(items.filter((i) => i.id !== id));
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    onChange([
      ...items,
      {
        id: `custom-${Date.now()}`,
        name: customName.trim(),
        category: 'Travel Essentials',
        reason: 'Custom item added by you',
        packed: false,
        isCustom: true,
      },
    ]);
    setCustomName('');
  };

  return (
    <div className="rounded-2xl border border-[#E8E6DF] bg-white p-6 shadow-xs space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Backpack className="h-5 w-5 text-[#8B9B78]" />
          <h3 className="font-serif text-xl font-semibold text-[#20231F]">
            Smart Packing Assistant
          </h3>
        </div>
        <span className="rounded-full bg-[#EBF0E5] px-3 py-1 text-xs font-medium text-[#5C6B4B]">
          {packedCount} / {items.length} packed ({pct}%)
        </span>
      </div>

      <form onSubmit={handleAddCustom} className="flex gap-2">
        <input
          type="text"
          value={customName}
          onChange={(e) => setCustomName(e.target.value)}
          placeholder="Add custom packing item..."
          className="flex-1 rounded-xl border border-[#E8E6DF] bg-[#FAF9F6] px-3 py-2 text-xs text-[#20231F] focus:border-[#8B9B78] focus:bg-white focus:outline-none"
        />
        <Button type="submit" variant="outline" size="sm">
          <Plus className="h-3.5 w-3.5" />
          Add
        </Button>
      </form>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {CATEGORIES.map((cat) => (
          <PackingCategory
            key={cat}
            title={cat}
            items={items.filter((i) => i.category === cat)}
            onToggle={handleToggle}
            onRemove={handleRemove}
          />
        ))}
      </div>
    </div>
  );
};
