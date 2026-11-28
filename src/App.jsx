import React, { useState, useEffect, useCallback } from 'react';
import Lenis from 'lenis';
import { supabase, isSupabaseConfigured } from './lib/supabaseClient';
import LandingPage from './components/LandingPage';
import AuthModal from './components/AuthModal';
import DashboardPage from './components/DashboardPage';
import AdminPanelPage from './components/AdminPanelPage';
import UpdatePopupModal from './components/UpdatePopupModal';

function isAdminRoute() {
  return window.location.pathname.replace(/\/+$/, '') === '/adminpanel';
}

export default function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [settings, setSettings] = useState(null);

  const [ready, setReady] = useState(!isSupabaseConfigured);
  const [authModalMode, setAuthModalMode] = useState(null);
  const [blockedNotice, setBlockedNotice] = useState('');
  const [showAdmin, setShowAdmin] = useState(isAdminRoute);
  const [showPopup, setShowPopup] = useState(false);

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true
    });

    let rafId;
    function raf(time) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  useEffect(() => {
    const onPop = () => setShowAdmin(isAdminRoute());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const fetchSettings = useCallback(async () => {
    if (!supabase || !isSupabaseConfigured) return null;
    const { data } = await supabase
      .from('site_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle();
    if (data) setSettings(data);
    return data;
  }, []);

  const checkUpdatePopup = useCallback((latestSettings, justSignedIn = false) => {
    if (!latestSettings?.popup_enabled) return;
    const key = `aurex-popup-${latestSettings.popup_updated_at || 'v1'}`;
    if (justSignedIn || localStorage.getItem(key) !== '1') {
      setShowPopup(true);
    }
  }, []);

  const handleClosePopup = () => {
    if (settings) {
      const key = `aurex-popup-${settings.popup_updated_at || 'v1'}`;
      localStorage.setItem(key, '1');
    }
    setShowPopup(false);
  };

  const hydrateAccount = useCallback(
    async (activeUser, justSignedIn = false) => {
      if (!activeUser || !supabase) {
        setProfile(null);
        setIsAdmin(false);
        return;
      }

      const [profRes, adminRes, latestSettings] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', activeUser.id).maybeSingle(),
        supabase
          .from('app_admins')
          .select('email')
          .ilike('email', activeUser.email)
          .maybeSingle(),
        fetchSettings()
      ]);

      if (profRes.data?.is_banned) {
        await supabase.auth.signOut();
        setUser(null);
        setProfile(null);
        setIsAdmin(false);
        setBlockedNotice('Akun Anda dibekukan oleh pengelola AUREX.');
        return;
      }

      setBlockedNotice('');
      setProfile(profRes.data || null);
      setIsAdmin(Boolean(adminRes.data));
      checkUpdatePopup(latestSettings, justSignedIn);
    },
    [fetchSettings, checkUpdatePopup]
  );

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    supabase.auth.getSession().then(async ({ data }) => {
      const u = data?.session?.user || null;
      setUser(u);
      if (u) {
        await hydrateAccount(u, false);
      } else {
        await fetchSettings();
        const params = new URLSearchParams(window.location.search);
        if (params.get('ref')) setAuthModalMode('register');
      }
      setReady(true);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (event, session) => {
      const u = session?.user || null;
      setUser(u);
      if (u) {
        await hydrateAccount(u, event === 'SIGNED_IN');
      } else {
        setProfile(null);
        setIsAdmin(false);
        setShowPopup(false);
      }
    });

    return () => listener?.subscription?.unsubscribe();
  }, [hydrateAccount, fetchSettings]);

  const navigateAdmin = () => {
    window.history.pushState({}, '', '/adminpanel');
    setShowAdmin(true);
  };

  const navigateHome = () => {
    window.history.pushState({}, '', '/');
    setShowAdmin(false);
  };

  const handleSignOut = async () => {
    if (supabase) await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setIsAdmin(false);
    navigateHome();
  };

  if (!ready) {
    return (
      <div className="min-h-screen bg-[#0B0C0E] text-[#A1A1AA] flex items-center justify-center text-sm">
        Memuat AUREX...
      </div>
    );
  }

  if (showAdmin) {
    if (!user) {
      return (
        <>
          <LandingPage
            onOpenAuth={(m) => setAuthModalMode(m)}
            blockedNotice="Masuk dengan akun Owner untuk membuka Admin Panel."
          />
          {authModalMode && (
            <AuthModal
              initialMode={authModalMode}
              onClose={() => setAuthModalMode(null)}
            />
          )}
        </>
      );
    }

    return (
      <AdminPanelPage
        user={user}
        isAdmin={isAdmin}
        settings={settings}
        onSettingsSaved={fetchSettings}
        onBackToDashboard={navigateHome}
      />
    );
  }

  return (
    <>
      {user ? (
        <DashboardPage
          user={user}
          profile={profile}
          isAdmin={isAdmin}
          settings={settings}
          onRefreshProfile={() => hydrateAccount(user, false)}
          onOpenAdminPanel={navigateAdmin}
          onSignOut={handleSignOut}
        />
      ) : (
        <LandingPage
          onOpenAuth={(m) => setAuthModalMode(m)}
          blockedNotice={blockedNotice}
        />
      )}

      {authModalMode && (
        <AuthModal
          initialMode={authModalMode}
          onClose={() => setAuthModalMode(null)}
        />
      )}

      <UpdatePopupModal
        isOpen={Boolean(user && showPopup)}
        settings={settings}
        onClose={handleClosePopup}
      />
    </>
  );
}
