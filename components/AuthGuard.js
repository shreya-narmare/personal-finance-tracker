import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../lib/supabaseClient';

export default function AuthGuard({ children }) {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    if (!router.isReady) return;

    if (router.pathname === '/login') {
      setAllowed(true);
      setChecking(false);
      return;
    }

    let active = true;

    async function checkSession() {
      const { data, error } = await supabase.auth.getSession();

      if (!active) return;

      if (error || !data.session) {
        setAllowed(false);
        setChecking(false);
        router.replace('/login');
      } else {
        setAllowed(true);
        setChecking(false);
      }
    }

    checkSession();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!active) return;

        if (!session) {
          setAllowed(false);
          router.replace('/login');
        } else {
          setAllowed(true);
        }
      }
    );

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [router.isReady, router.pathname]);

  if (router.pathname === '/login') return children;

  if (checking || !allowed) {
    return <p>Checking your login...</p>;
  }

  return <>{children}</>;
}