// The courier's shell: the same bottom bar and the same drawer as the customer
// side, so the app does not feel like two products stitched together.

import { Tabs } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import AppDrawer from '../../components/AppDrawer';
import { DrawerProvider, useDrawer } from '../../components/DrawerProvider';
import Icon from '../../components/Icon';
import { COLORS, FONTS } from '../../lib/constants';

export default function CourierLayout() {
  return (
    <DrawerProvider>
      <CourierTabs />
    </DrawerProvider>
  );
}

function CourierTabs() {
  const insets = useSafeAreaInsets();
  const { open, closeDrawer } = useDrawer();
  const barHeight = 64 + insets.bottom;

  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: COLORS.orange,
          tabBarInactiveTintColor: COLORS.faint,
          tabBarStyle: {
            backgroundColor: COLORS.card,
            borderTopColor: COLORS.line,
            borderTopWidth: 1,
            height: barHeight,
            paddingBottom: insets.bottom + 8,
            paddingTop: 7,
          },
          tabBarLabelStyle: { fontFamily: FONTS.semi, fontSize: 11 },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'الطلبات المتاحة',
            tabBarIcon: ({ color, focused }) => (
              <Icon name={focused ? 'receipt' : 'receipt-outline'} size={22} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="orders"
          options={{
            title: 'طلباتي',
            tabBarIcon: ({ color, focused }) => (
              <Icon name={focused ? 'bicycle' : 'bicycle-outline'} size={22} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="account"
          options={{
            title: 'حسابي',
            tabBarIcon: ({ color, focused }) => (
              <Icon name={focused ? 'person' : 'person-outline'} size={22} color={color} />
            ),
          }}
        />
        {/* Reachable from the drawer, not the bar. */}
        <Tabs.Screen name="settings" options={{ href: null }} />
        <Tabs.Screen name="join" options={{ href: null }} />
        <Tabs.Screen name="offer/[orderId]" options={{ href: null }} />
      </Tabs>

      <AppDrawer
        open={open}
        onClose={closeDrawer}
        items={[
          { label: 'حسابي وأرباحي', icon: 'person-outline', path: '/courier/account' },
          { label: 'الإعدادات', icon: 'settings-outline', path: '/courier/settings' },
          { label: 'الدعم والشكاوى', icon: 'headset-outline', path: '/support' },
          { label: 'الإشعارات', icon: 'notifications-outline', path: '/notifications' },
        ]}
      />
    </View>
  );
}
