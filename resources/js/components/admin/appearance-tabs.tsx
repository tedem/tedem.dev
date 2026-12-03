import type { LucideIcon } from 'lucide-react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { Appearance } from '@/hooks/use-appearance';
import { useAppearance } from '@/hooks/use-appearance';

const OPTIONS: { value: Appearance; icon: LucideIcon; label: string }[] = [
  { value: 'light', icon: Sun, label: 'Light' },
  { value: 'dark', icon: Moon, label: 'Dark' },
  { value: 'system', icon: Monitor, label: 'System' },
];

/** Light / dark / system, as a shadcn/ui toggle group; one is always selected. */
export default function AppearanceToggleTab({ className }: { className?: string }) {
  const { appearance, updateAppearance } = useAppearance();

  return (
    <ToggleGroup
      type="single"
      variant="outline"
      spacing={0}
      value={appearance}
      onValueChange={(value) => value && updateAppearance(value as Appearance)}
      aria-label="Theme"
      className={className}
    >
      {OPTIONS.map(({ value, icon: Icon, label }) => (
        <ToggleGroupItem key={value} value={value} className="data-[state=on]:text-foreground px-3.5">
          <Icon aria-hidden="true" />
          {label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
