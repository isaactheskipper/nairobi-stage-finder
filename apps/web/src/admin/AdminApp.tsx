import { useState } from 'react';
import { adminConfigured } from './supabaseClient';
import { useAdminAuth } from './useAdminAuth';
import { useAnalyticsSummary } from './useAnalyticsSummary';
import type { PeriodDays } from './types';
import { LoginScreen } from './components/LoginScreen';
import { DashboardView } from './components/DashboardView';

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="sa-login">
      <div className="sa-login__card" role="status">
        <p className="sa-eyebrow">STAGE Nairobi</p>
        <h1 className="sa-login__title">{title}</h1>
        <p className="sa-muted">{children}</p>
      </div>
    </main>
  );
}

function AuthorizedDashboard({ email, onSignOut }: { email: string | undefined; onSignOut: () => void }) {
  const [days, setDays] = useState<PeriodDays>(30);
  const { data, loading, error, refresh } = useAnalyticsSummary(days, true);
  return (
    <DashboardView
      email={email}
      days={days}
      onDaysChange={setDays}
      data={data}
      loading={loading}
      error={error}
      onRefresh={() => void refresh()}
      onSignOut={onSignOut}
    />
  );
}

export function AdminApp() {
  if (!adminConfigured) {
    return (
      <Notice title="Dashboard not configured">
        Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> (public anon
        key only) in <code>apps/web/.env</code>, then restart the app.
      </Notice>
    );
  }
  return <ConfiguredAdminApp />;
}

function ConfiguredAdminApp() {
  const { state, signIn, signOut } = useAdminAuth();

  switch (state.status) {
    case 'loading':
      return <Notice title="Loading…">Checking your session.</Notice>;
    case 'verifying':
      return <Notice title="Verifying access…">Confirming administrator permissions.</Notice>;
    case 'signed-out':
      return <LoginScreen notice={state.notice} onSignIn={signIn} />;
    case 'authorized':
      return (
        <AuthorizedDashboard
          email={state.session.user.email}
          onSignOut={() => void signOut()}
        />
      );
  }
}
