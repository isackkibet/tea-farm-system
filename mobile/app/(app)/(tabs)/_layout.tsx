import { StyleSheet } from 'react-native';
import type { ComponentProps } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';

const ACTIVE = '#15803d';
const INACTIVE = '#9ca3af';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

function icon(focused: boolean, active: IoniconName, inactive: IoniconName): IoniconName {
  return focused ? active : inactive;
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: ACTIVE,
        tabBarInactiveTintColor: INACTIVE,
        headerShown: true,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.label,
        tabBarItemStyle: styles.item,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          headerTitle: 'Driver',
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons
              name={icon(focused, 'home', 'home-outline')}
              size={size}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="pickups"
        options={{
          title: 'Pickups',
          headerTitle: 'My Pickups',
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons
              name={icon(focused, 'list', 'list-outline')}
              size={size}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="routes"
        options={{
          title: 'Routes',
          headerTitle: 'My Routes',
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons
              name={icon(focused, 'git-branch', 'git-branch-outline')}
              size={size}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          headerTitle: 'Settings',
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons
              name={icon(focused, 'settings', 'settings-outline')}
              size={size}
              color={color}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#ffffff',
    borderTopColor: '#e5e7eb',
    borderTopWidth: 1,
    height: 64,
    paddingTop: 6,
    paddingBottom: 8,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
  item: {},
});
