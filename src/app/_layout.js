import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import ConsentScreen from '../components/ConsentScreen';
import { Txt } from '../components/ui';
import { AuthProvider, useAuth } from '../lib/auth';
import { CartProvider } from '../lib/cart';
import { readConsent, saveConsent } from '../lib/consent';
import { COLORS, SPACE } from '../lib/constants';
import { setupRtl } from '../lib/rtl';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigator({ rtlNeedsRestart }) {
  const insets = useSafeAreaInsets();
  const { session, profile, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  const [consented, setConsented] = useState(null);

  useEffect(() => {
    let alive = true;
    readConsent().then((value) => {
      if (alive) setConsented(value);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (loading || !consented) return;

    const inAuthGroup = segments[0] === '(auth)';
    const inCourier = segments[0] === 'courier';

    if (!session && !inAuthGroup) {
      router.replace('/login');
      return;
    }

    if (session && inAuthGroup) {
      router.replace(profile?.role === 'driver' ? '/courier' : '/');
      return;
    }

    // A courier account opens on the courier dashboard, everyone else on the
    // shopping tabs. Sellers reach their dashboard from the account tab.
    if (session && profile && !inAuthGroup) {
      if (profile.role === 'driver' && !inCourier) router.replace('/courier');
      if (profile.role !== 'driver' && inCourier && segments[1] === undefined) router.replace('/');
    }
  }, [session, profile, loading, consented, segments, router]);

  if (consented === null || loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.bg }}>
        <Txt size={15} color={COLORS.muted}>
          لحظة...
        </Txt>
      </View>
    );
  }

  // Nothing else renders on a fresh install until the two documents have been
  // shown and accepted. Asked once per device, before any account exists.
  if (!consented) {
    return (
      <ConsentScreen
        onAccept={async () => {
          await saveConsent();
          setConsented(true);
        }}
      />
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
      {__DEV__ && rtlNeedsRestart && segments[0] !== '(auth)' ? (
        <View
          style={{
            backgroundColor: COLORS.warnSoft,
            paddingHorizontal: SPACE.lg,
            paddingTop: insets.top + SPACE.xs,
            paddingBottom: SPACE.sm,
          }}
        >
          <Txt size={12} color={COLORS.warn}>
            اقفل التطبيق وافتحه تاني علشان الاتجاه العربي يظبط خالص
          </Txt>
        </View>
      ) : null}
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: COLORS.bg },
          animation: 'slide_from_left',
        }}
      />
    </View>
  );
}

export default function RootLayout() {
  // Almarai ships inside the app as four real weights, so the first paint is
  // already in the right face and nothing is fetched at runtime.
  const [fontsLoaded, fontError] = useFonts({
    'Almarai-Light': require('../../assets/fonts/Almarai-Light.ttf'),
    'Almarai-Regular': require('../../assets/fonts/Almarai-Regular.ttf'),
    'Almarai-Bold': require('../../assets/fonts/Almarai-Bold.ttf'),
    'Almarai-ExtraBold': require('../../assets/fonts/Almarai-ExtraBold.ttf'),
  });
  const [rtlNeedsRestart, setRtlNeedsRestart] = useState(false);

  useEffect(() => {
    setupRtl().then((result) => {
      if (result?.needsRestart) setRtlNeedsRestart(true);
    });
  }, []);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <CartProvider>
          <StatusBar style="light" />
          <RootNavigator rtlNeedsRestart={rtlNeedsRestart} />
        </CartProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
