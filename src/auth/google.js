import * as Browser from 'expo-web-browser';
import { supabase, web } from './client';

export const denied =
  'Access restricted. Please login using your official domain email.';
const redirect = web ? window.location.origin + '/' : 'hbplus://callback';

export async function finishLogin(url) {
  const callback = new URL(url);
  const fragment = new URLSearchParams(callback.hash.slice(1));
  const read = (key) => callback.searchParams.get(key) || fragment.get(key);
  if (read('error')) {
    const reason = read('error_description') || '';
    if (
      reason.includes('official domain') ||
      reason.includes('HB_DOMAIN_DENIED')
    )
      throw new Error(denied);
    throw new Error('Google sign-in did not finish. Please try again.');
  }
  const code = read('code');
  if (!code) return;
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) throw error;
}

export async function login() {
  if (!supabase)
    throw new Error(
      'Add the Supabase settings in .env and restart Expo to sign in.',
    );
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: redirect,
      skipBrowserRedirect: !web,
      queryParams: { prompt: 'select_account' },
    },
  });
  if (error) throw error;
  if (!web) {
    const result = await Browser.openAuthSessionAsync(data.url, redirect);
    if (result.type === 'success') await finishLogin(result.url);
  }
}

