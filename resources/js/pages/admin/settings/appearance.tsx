import { Head } from '@inertiajs/react';
import AppearanceTabs from '@/components/admin/appearance-tabs';
import SettingsSection from '@/components/admin/settings-section';
import { edit as editAppearance } from '@/routes/admin/appearance';

export default function Appearance() {
  return (
    <>
      <Head title="Appearance settings" />

      <h1 className="sr-only">Appearance settings</h1>

      <SettingsSection title="Appearance settings" description="Update the appearance settings for your account">
        <div className="flex flex-col items-start gap-3">
          <AppearanceTabs aria-describedby="theme-kept" />
          <p id="theme-kept" className="text-muted-foreground text-sm/6 text-pretty">
            A theme you choose is kept in this browser for about six months. "System" deletes it.
          </p>
        </div>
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
