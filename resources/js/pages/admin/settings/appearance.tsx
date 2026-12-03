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
        <AppearanceTabs />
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
