import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { ToggleGroup, ToggleGroupItem } from '@/ui/toggle-group';
import type { Appearance } from '@/hooks/use-appearance';
import { useAppearance } from '@/hooks/use-appearance';

const OPTIONS: { value: Appearance; icon: LucideIcon; label: string }[] = [
  { value: 'light', icon: Sun, label: 'Light' },
  { value: 'dark', icon: Moon, label: 'Dark' },
  { value: 'system', icon: Monitor, label: 'System' },
];

/** Light / dark / system, as a toggle group; one is always selected. */
export default function AppearanceToggleTab({
  className,
  'aria-describedby': describedBy,
}: {
  className?: string;
  'aria-describedby'?: string;
}) {
  const { appearance, updateAppearance } = useAppearance();

  return (
    <ToggleGroup
      type="single"
      spacing={0}
      value={appearance}
      onValueChange={(value) => value && updateAppearance(value as Appearance)}
      aria-label="Theme"
      aria-describedby={describedBy}
      className={cn('glass gap-0.5 rounded-full p-1', className)}
    >
      {OPTIONS.map(({ value, icon: Icon, label }) => (
        <ToggleGroupItem
          key={value}
          value={value}
          className="text-muted-foreground data-[state=on]:bg-foreground/10 data-[state=on]:text-foreground rounded-full!"
        >
          <Icon data-icon="inline-start" aria-hidden="true" />
          {label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
