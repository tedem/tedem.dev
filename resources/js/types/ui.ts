import type { ReactNode } from 'react';
import type { BreadcrumbItem } from '@/types/navigation';

export type AdminLayoutProps = {
  children: ReactNode;
  breadcrumbs?: BreadcrumbItem[];
};

export type FlashToast = {
  type: 'success' | 'info' | 'warning' | 'error';
  message: string;
};

export type AuthLayoutProps = {
  children?: ReactNode;
  title?: string;
  description?: string;
};
