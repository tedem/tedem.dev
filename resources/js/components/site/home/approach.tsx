import { cell, Cells, HomeSection } from '@/components/site/home/section';
import { useMessages } from '@/i18n';

export default function Approach() {
  const t = useMessages();
  const principles = t.profile.principles;

  return (
    <HomeSection
      id="approach"
      eyebrow={t.approach.label}
      title={`${t.approach.titleStart} ${t.approach.titleEnd}`}
      description={t.approach.description}
    >
      {/* An ordered list: the steps really are a sequence. */}
      <Cells as="ol" columns={principles.length}>
        {principles.map(({ title, detail }, index) => (
          <li key={title} className={cell}>
            {/* The <ol> already announces the position, so the number is hidden from assistive tech. */}
            {/* A step's number on a disc of glass, and a thread to the next step on wide screens. */}
            <div aria-hidden="true" className="flex items-center gap-3">
              <span className="glass flex size-10 items-center justify-center rounded-full text-sm font-medium tabular-nums">
                {index + 1}
              </span>
              {index < principles.length - 1 && (
                <span className="from-foreground/15 h-px flex-1 bg-linear-to-r to-transparent max-md:hidden" />
              )}
            </div>
            <h3 className="mt-10 text-lg font-medium tracking-[-0.02em] text-balance">{title}</h3>
            <p className="text-muted-foreground mt-2 text-sm/6 text-pretty">{detail}</p>
          </li>
        ))}
      </Cells>
    </HomeSection>
  );
}
