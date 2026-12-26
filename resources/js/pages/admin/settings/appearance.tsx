import { Head } from '@inertiajs/react';
import { useRef } from 'react';
import AppearanceTabs from '@/components/admin/appearance-tabs';
import SettingsSection from '@/components/admin/settings-section';
import ThemeMemory from '@/components/admin/theme-memory';
import { edit as editAppearance } from '@/routes/admin/appearance';

export default function Appearance() {
  const themes = useRef<HTMLDivElement>(null);

  return (
    <>
      <Head title="Appearance settings" />

      <h1 className="sr-only">Appearance settings</h1>

      <SettingsSection title="Appearance settings" description="Update the appearance settings for your account">
        <div ref={themes}>
          <AppearanceTabs />
        </div>
        {/* Its button goes away with the press, so the focus goes to the theme it kept. */}
        <ThemeMemory onAllowed={() => themes.current?.querySelector<HTMLElement>('[data-state=on]')?.focus()} />
      </SettingsSection>
    </>
  );
}

Appearance.layout = {
  breadcrumbs: [
    {
      title: 'Appearance settings',
      href: editAppearance(),
    },
  ],
};
