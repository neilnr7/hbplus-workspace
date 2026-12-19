import React, { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { supabase, web } from './src/auth/client';
import { denied, finishLogin, login } from './src/auth/google';
import WorkspaceScreen from './src/screens/WorkspaceScreen';

export default function App() {
  const [profile, setProfile] = useState(null);
  const [members, setMembers] = useState([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    let active = true;
    let version = 0;
    let subscription;
    let lifecycle;

    async function loadProfile(session) {
      const current = ++version;
      setProfile(null);
      setMembers([]);
      if (!session) {
        setBusy(false);
        return;
      }
      setBusy(true);
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('id,email,role')
          .eq('id', session.user.id)
          .maybeSingle();
        if (error) throw error;
        if (!data) throw new Error(denied);
        let directory = [];
        if (data.role === 'admin') {
          const result = await supabase
            .from('profiles')
            .select('email,role')
            .order('email');
          if (result.error) throw result.error;
          directory = result.data;
        }
        if (active && current === version) {
          setProfile(data);
          setMembers(directory);
          setMessage('');
        }
      } catch (error) {
        if (active && current === version) setMessage(error.message);
      } finally {
        if (active && current === version) setBusy(false);
      }
    }

    async function start() {
      if (!supabase) {
        setBusy(false);
        return;
      }
      if (web) {
        const url = window.location.href;
        try {
          await finishLogin(url);
        } catch (error) {
          if (active) setMessage(error.message);
        }
        if (active) window.history.replaceState(null, '', '/');
      }
      if (!active) return;
      subscription = supabase.auth.onAuthStateChange((_event, session) => {
        // Leave the auth callback before making another Supabase request.
        setTimeout(() => {
          if (active) loadProfile(session);
        }, 0);
      }).data.subscription;
      if (!web) {
        const refresh = (state) =>
          state === 'active'
            ? supabase.auth.startAutoRefresh()
            : supabase.auth.stopAutoRefresh();
        refresh(AppState.currentState);
        lifecycle = AppState.addEventListener('change', refresh);
      }
    }
    start().catch((error) => {
      if (active) {
        setMessage(error.message);
        setBusy(false);
      }
    });
    return () => {
      active = false;
      subscription?.unsubscribe();
      lifecycle?.remove();
    };
  }, []);

  useEffect(() => {
    if (web && !busy)
      window.history.replaceState(null, '', profile ? '/dashboard' : '/');
  }, [profile, busy]);

  async function handleAction() {
    setBusy(true);
    setMessage('');
    try {
      if (profile) {
        const { error } = await supabase.auth.signOut({ scope: 'local' });
        if (error) throw error;
        setProfile(null);
        setMembers([]);
      } else {
        await login();
        if (web) return;
      }
    } catch (error) {
      setMessage(
        error.message?.includes('official domain')
          ? denied
          : error.message || 'Please try again.',
      );
    }
    setBusy(false);
  }
  return (
    <WorkspaceScreen
      {...{ profile, members, busy, message }}
      onAction={handleAction}
    />
  );
}

