import React, { useEffect, useState } from 'react';
import { supabase } from '../auth/client';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  StatusBar,
  Platform,
} from 'react-native';

const ink = '#20352f';
const accent = '#a5c699';

function Detail({ label, value }) {
  return (
    <View style={s.row}>
      <Text style={s.label}>{label}</Text>
      <Text selectable style={s.value}>
        {value}
      </Text>
    </View>
  );
}

export default function WorkspaceScreen({
  profile,
  members,
  busy,
  message,
  onAction,
}) {
  const [domain, setDomain] = useState('');
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.rpc('workspace_domain').then(({ data }) => {
      if (active && typeof data === 'string') setDomain(data);
    });
    return () => { active = false; };
  }, []);

  const compact = useWindowDimensions().width < 700;
  return (
    <ScrollView style={s.page} contentContainerStyle={s.container}>
      <StatusBar barStyle="dark-content" />
      <View style={[s.header, { paddingHorizontal: compact ? 24 : 56 }]}>
        <Text style={s.headerText}>Team workspace</Text>
      </View>
      <View style={[s.main, { padding: compact ? 20 : 48 }]}>
        <View style={[s.card, { flexDirection: compact ? 'column' : 'row' }]}>
          <View
            style={[
              s.panel,
              compact ? { padding: 26 } : { flex: 0.8, padding: 40 },
            ]}
          >
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={s.mark}
            >
              <View style={s.crossH} />
              <View style={s.crossV} />
            </View>
            <Text style={s.panelTitle}>Team access</Text>
            {!!domain && <Text style={s.domain}>{domain}</Text>}
          </View>
          <View
            style={[
              s.content,
              compact ? { padding: 26 } : { flex: 1.2, padding: 44 },
            ]}
          >
            <Text accessibilityRole="header" style={s.title}>
              {profile ? 'Your dashboard' : 'Welcome back'}
            </Text>
            <Text style={s.copy}>
              {profile
                ? 'Your workspace account details.'
                : 'Sign in with your work Google account to open your workspace.'}
            </Text>
            {profile && (
              <>
                <Detail label="Email" value={profile.email} />
                <Detail label="Role" value={profile.role} />
              </>
            )}
            {profile?.role === 'admin' && (
              <View>
                <Text style={s.section}>Team directory</Text>
                {members.map((m) => (
                  <Detail key={m.email} label={m.role} value={m.email} />
                ))}
              </View>
            )}
            {!!message && (
              <Text accessibilityRole="alert" style={s.error}>
                {message}
              </Text>
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: busy, busy }}
              disabled={busy}
              onPress={onAction}
              style={({ pressed }) => [s.button, pressed && { opacity: 0.8 }]}
            >
              {busy && <ActivityIndicator size="small" color="white" />}
              <Text style={s.buttonText}>
                {busy
                  ? 'Please wait…'
                  : profile
                    ? 'Log out'
                    : 'Login with Google'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#f5f5ef' },
  container: {
    flexGrow: 1,
    paddingTop:
      Platform.OS === 'ios'
        ? 52
        : Platform.OS === 'android'
          ? StatusBar.currentHeight
          : 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 76,
    borderBottomWidth: 1,
    borderColor: '#d8ded5',
    gap: 16,
  },
  headerText: { fontSize: 15, color: ink },
  main: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  card: {
    width: '100%',
    maxWidth: 900,
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#d2dbd1',
  },
  panel: { backgroundColor: ink, justifyContent: 'center' },
  mark: {
    width: 52,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 28,
  },
  crossH: {
    position: 'absolute',
    width: 52,
    height: 16,
    backgroundColor: accent,
  },
  crossV: { width: 16, height: 52, backgroundColor: accent },
  panelTitle: {
    fontSize: 32,
    letterSpacing: -1,
    fontWeight: '600',
    color: '#fff',
  },
  domain: { fontSize: 15, color: '#bfd3c0', marginTop: 6 },
  content: { justifyContent: 'center' },
  title: { color: ink, fontSize: 32, fontWeight: '700', letterSpacing: -1 },
  copy: {
    color: '#56665e',
    fontSize: 16,
    lineHeight: 24,
    marginTop: 10,
    marginBottom: 18,
  },
  row: {
    paddingVertical: 10,
    borderTopWidth: 1,
    borderColor: '#e1e6de',
    gap: 3,
  },
  label: { fontSize: 13, color: '#53645b' },
  value: { fontSize: 16, color: ink },
  section: { fontWeight: '700', color: ink, marginVertical: 12 },
  button: {
    backgroundColor: ink,
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginTop: 10,
  },
  buttonText: { fontSize: 16, color: 'white', fontWeight: '600' },
  error: {
    padding: 12,
    backgroundColor: '#fff0eb',
    color: '#813021',
    lineHeight: 20,
    borderRadius: 6,
  },
});

