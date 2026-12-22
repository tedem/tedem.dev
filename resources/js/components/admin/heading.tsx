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
    <header className={cn('flex flex-col', variant === 'small' ? 'gap-2' : 'mb-8 gap-6 md:mb-10', className)}>
      <h2
        className={
          variant === 'small'
            ? 'text-base font-medium'
            : 'text-[2rem]/[1.15] font-medium tracking-[-0.03em] text-balance'
        }
      >
        {title}
      </h2>
      {description && (
        <p className={cn('text-muted-foreground', variant === 'small' ? 'text-sm' : 'text-base/6 text-pretty')}>
          {description}
        </p>
      )}
    </header>
  );
}
