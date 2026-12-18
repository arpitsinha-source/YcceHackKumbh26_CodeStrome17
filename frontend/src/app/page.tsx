'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { roleDashboardPath, useAuth } from '@/context/AuthContext';

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (user) {
        router.replace(roleDashboardPath(user.roleType));
      } else {
        router.replace('/login');
      }
    }
  }, [user, loading, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-950 text-zinc-300 text-sm">
      Initializing YCCE Smart Campus ERP...
    </div>
  );
}
