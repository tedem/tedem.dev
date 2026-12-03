import { cn } from '@/lib/utils';

export default function Heading({
  title,
  description,
  variant = 'default',
  className,
}: {
  title: string;
  description?: string;
  variant?: 'default' | 'small';
  className?: string;
}) {
  return (
    <header className={cn(variant === 'small' ? '' : 'mb-8 space-y-2', className)}>
      <h2
        className={
          variant === 'small'
            ? 'mb-0.5 text-base font-medium'
            : 'text-[1.75rem]/[1.15] font-medium tracking-[-0.03em] text-balance'
        }
      >
        {title}
      </h2>
      {description && (
        <p className={cn('text-muted-foreground', variant === 'small' ? 'text-sm' : 'text-[0.9375rem]/6 text-pretty')}>
          {description}
        </p>
      )}
    </header>
  );
}
