import { cell, CellLabel, Cells, HomeSection } from '@/components/site/home/section';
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
            <div aria-hidden="true">
              <CellLabel>{String(index + 1).padStart(2, '0')}</CellLabel>
            </div>
            <h3 className="mt-10 text-base font-medium tracking-[-0.015em] text-balance">{title}</h3>
            <p className="text-muted-foreground mt-2 text-sm/6 text-pretty">{detail}</p>
          </li>
        ))}
      </Cells>
    </HomeSection>
  );
}
