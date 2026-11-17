import { useCallback, useEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { adminSupabase } from './supabaseClient';

export type AdminAuthState =
  | { status: 'loading' }
  | { status: 'signed-out'; notice: string | null }
  | { status: 'verifying' }
  | { status: 'authorized'; session: Session };

/**
 * Session + admin verification. `authorized` is only reached after
 * `is_analytics_admin()` returns true; any other authenticated user is signed out.
 */
export function useAdminAuth() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [state, setState] = useState<AdminAuthState>({ status: 'loading' });
  const noticeRef = useRef<string | null>(null);

  useEffect(() => {
    if (!adminSupabase) return;
    let active = true;

    // Always resolve the initial state: a failed lookup is treated as "no session".
    void adminSupabase.auth
      .getSession()
      .then(({ data }) => data.session)
      .catch(() => null)
      .then((initial) => {
        if (active) setSession((prev) => (prev === undefined ? initial : prev));
      });

    const { data } = adminSupabase.auth.onAuthStateChange((_event, next) => {
      // Never await Supabase calls inside this callback; just record the session.
      if (active) setSession(next);
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const userId = session?.user.id ?? null;
  // Distinguishes "not yet known" (undefined) from "known: signed out" (null).
  // Both have userId === null, so this MUST be an effect dependency; otherwise the
  // undefined -> null transition never re-runs the effect and the UI stays on "loading".
  const resolved = session !== undefined;

  useEffect(() => {
    const client = adminSupabase;
    if (!client || session === undefined) return;

    if (!session) {
      const notice = noticeRef.current;
      noticeRef.current = null;
      setState((prev) =>
        prev.status === 'signed-out' && !notice ? prev : { status: 'signed-out', notice }
      );
      return;
    }

    let cancelled = false;
    setState((prev) =>
      prev.status === 'authorized' && prev.session.user.id === session.user.id
        ? { status: 'authorized', session }
        : { status: 'verifying' }
    );

    void (async () => {
      let isAdmin: unknown = false;
      let failed = false;
      try {
        const res = await client.rpc('is_analytics_admin');
        isAdmin = res.data;
        failed = res.error !== null;
      } catch {
        failed = true;
      }
      if (cancelled) return;
      if (failed || isAdmin !== true) {
        // The notice is picked up by the signed-out branch above once the session clears.
        noticeRef.current = failed
          ? 'Could not verify administrator access. You have been signed out.'
          : 'This account is not authorized to view STAGE analytics.';
        setState({ status: 'verifying' });
        try {
          await client.auth.signOut();
        } catch {
          // Fall through: force the signed-out UI even if sign-out could not complete.
        }
        if (!cancelled) {
          // Covers the case where signOut did not emit a session change.
          const notice = noticeRef.current;
          noticeRef.current = null;
          setState({ status: 'signed-out', notice });
        }
        return;
      }
      setState({ status: 'authorized', session });
    })();

    return () => {
      cancelled = true;
    };
    // Re-verify only when the signed-in user changes; token refreshes keep access.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, resolved]);

  // Keep the freshest session object once authorized (token refresh).
  useEffect(() => {
    if (session) {
      setState((prev) =>
        prev.status === 'authorized' && prev.session.user.id === session.user.id
          ? { status: 'authorized', session }
          : prev
      );
    }
  }, [session]);

  const signIn = useCallback(async (email: string, password: string): Promise<string | null> => {
    if (!adminSupabase) return 'Dashboard is not configured.';
    const { error } = await adminSupabase.auth.signInWithPassword({ email, password });
    if (error) return 'Sign-in failed. Check your email and password and try again.';
    return null;
  }, []);

  const signOut = useCallback(async () => {
    if (!adminSupabase) return;
    await adminSupabase.auth.signOut();
  }, []);

  return { state, signIn, signOut };
}
