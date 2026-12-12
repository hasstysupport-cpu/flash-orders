import { Tabs } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DrawerProvider, useDrawer } from '../../components/DrawerProvider';
import AppDrawer from '../../components/AppDrawer';
import Icon from '../../components/Icon';
import { COLORS, FONTS } from '../../lib/constants';

// Three tabs: what can I order, what did I order, and my account (which is also
// where a seller or a courier switches to their dashboard).
export default function TabsLayout() {
  return (
    <DrawerProvider>
      <CustomerTabs />
    </DrawerProvider>
  );
}

function CustomerTabs() {
  // The bar has to sit above the phone's gesture bar. Without the bottom inset
  // the labels end up under the navigation pill and the tabs are half
  // untappable on a phone using gesture navigation.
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
          title: 'الرئيسية',
          tabBarIcon: ({ color, focused }) => (
            <Icon name={focused ? 'home' : 'home-outline'} size={23} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: 'طلباتي',
          tabBarIcon: ({ color, focused }) => (
            <Icon name={focused ? 'receipt' : 'receipt-outline'} size={23} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="favourites"
        options={{
          title: 'المفضلة',
          tabBarIcon: ({ color, focused }) => (
            <Icon name={focused ? 'heart' : 'heart-outline'} size={22} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="offers"
        options={{
          title: 'العروض',
          tabBarIcon: ({ color, focused }) => (
            <Icon name={focused ? 'pricetag' : 'pricetag-outline'} size={22} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: 'حسابي',
          // Reachable from the drawer, not from the bar: five tabs at his width
          // squeeze the labels. It has to stay a real route — `href: null` also
          // takes it out of the router, and the drawer's «الحساب» row then
          // closes the drawer and goes nowhere. Hiding only the button keeps the
          // route alive.
          tabBarButton: () => null,
          tabBarIcon: ({ color, focused }) => (
            <Icon name={focused ? 'person' : 'person-outline'} size={23} color={color} />
          ),
        }}
      />
    </Tabs>
    <AppDrawer open={open} onClose={closeDrawer} />
    </View>
  );
}
