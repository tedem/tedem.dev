import BrandMark from '@/components/shared/brand-mark';
import { WORDMARK } from '@/content/profile';

/** The site logo in the admin sidebar, at the site header's size; only the mark stays visible when the sidebar is collapsed. */
export default function AppLogo() {
  return (
    <>
      <BrandMark className="size-8 text-sm" />
      <span className="ml-1 truncate text-base font-semibold tracking-[-0.02em]">{WORDMARK}</span>
    </>
  );
}
