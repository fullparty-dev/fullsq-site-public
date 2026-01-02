'use client';

import { UserPlus, Plus, Minus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

interface CompanionCountSelectorProps {
  value: number;
  onChange: (value: number) => void;
  maxCount: number;
  disabled?: boolean;
}

export function CompanionCountSelector({
  value,
  onChange,
  maxCount,
  disabled = false
}: CompanionCountSelectorProps) {
  return (
    <div className="space-y-2">
      <Label className="text-sm flex items-center gap-2">
        <UserPlus className="h-4 w-4" />
        参加する仲間の数
      </Label>
      <div className="flex items-center justify-center gap-4">
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => onChange(Math.max(0, value - 1))}
          disabled={value === 0 || disabled}
          className="h-10 w-10"
        >
          <Minus className="h-6 w-6" />
        </Button>
        <div className="text-2xl font-semibold min-w-[3rem] text-center">
          {value}
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => onChange(Math.min(maxCount, value + 1, 10))}
          disabled={value >= maxCount || disabled || value >= 10}
          className="h-10 w-10"
        >
          <Plus className="h-6 w-6" />
        </Button>
      </div>
    </div>
  );
}












