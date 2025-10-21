"use client";
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { isAdmin } from '@/lib/auth';
import { AppShell } from '@/components/app-shell';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    if (isAdmin()) setAuthorized(true);
    else router.replace('/login');
  }, [router]);

  if (!authorized) return null;
  return <AppShell>{children}</AppShell>;
}
