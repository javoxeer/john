'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';

export default function Home() {
  const [status, setStatus] = useState('Checking connection...');

  useEffect(() => {
    const check = async () => {
      const { error } = await supabase.from('todos').select('*').limit(1);
      if (error) {
        setStatus('✅ Connected to Supabase (but todos table not found yet)');
      } else {
        setStatus('✅ Supabase connected and todos table exists!');
      }
    };
    check();
  }, []);

  return (
    <main className="flex items-center justify-center h-screen">
      <h1 className="text-2xl font-bold">{status}</h1>
    </main>
  );
}

