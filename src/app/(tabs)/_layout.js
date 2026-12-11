import { Tabs } from 'expo-router';
import { View } from 'react-native';

import ComplaintButton from '../../components/ComplaintButton';
import Icon from '../../components/Icon';
import { COLORS, FONTS } from '../../lib/constants';

// Three tabs: what can I order, what did I order, and my account (which is also
// where a seller or a courier switches to their dashboard).
export default function TabsLayout() {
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
          height: 64,
          paddingBottom: 8,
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
        name="account"
        options={{
          title: 'حسابي',
          tabBarIcon: ({ color, focused }) => (
            <Icon name={focused ? 'person' : 'person-outline'} size={23} color={color} />
          ),
        }}
      />
    </Tabs>
    <ComplaintButton />
    </View>
  );
}
