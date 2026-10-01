import React from 'react';
import { Minus, Plus } from 'lucide-react';

interface QtyStepperProps {
  quantity: number;
  onIncrement: () => void;
  onDecrement: () => void;
  min?: number;
  max?: number;
  size?: 'sm' | 'md';
}

export const QtyStepper: React.FC<QtyStepperProps> = ({
  quantity,
  onIncrement,
  onDecrement,
  min = 1,
  max = 99,
  size = 'md',
}) => {
  const isSm = size === 'sm';

  return (
    <div className="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg p-0.5 select-none">
      <button
        type="button"
        aria-label="Decrease quantity"
        onClick={(e) => {
          e.stopPropagation();
          onDecrement();
        }}
        disabled={quantity <= min}
        className={`${
          isSm ? 'w-6 h-6' : 'w-7 h-7'
        } flex items-center justify-center rounded bg-white text-slate-700 hover:bg-slate-100 active:bg-slate-200 disabled:opacity-30 disabled:pointer-events-none transition-colors shadow-2xs border border-slate-200/60 cursor-pointer`}
      >
        <Minus className={isSm ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
      </button>

      <span
        className={`${
          isSm ? 'w-6 text-xs' : 'w-8 text-sm'
        } font-semibold text-center text-slate-800`}
      >
        {quantity}
      </span>

      <button
        type="button"
        aria-label="Increase quantity"
        onClick={(e) => {
          e.stopPropagation();
          onIncrement();
        }}
        disabled={quantity >= max}
        className={`${
          isSm ? 'w-6 h-6' : 'w-7 h-7'
        } flex items-center justify-center rounded bg-white text-slate-700 hover:bg-slate-100 active:bg-slate-200 disabled:opacity-30 disabled:pointer-events-none transition-colors shadow-2xs border border-slate-200/60 cursor-pointer`}
      >
        <Plus className={isSm ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
      </button>
    </div>
  );
};
