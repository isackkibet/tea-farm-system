import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Redirect, Stack } from 'expo-router';
import { useAuth } from '../../src/context/auth-context';

export default function AppLayout() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#15803d" />
      </View>
    );
  }

  if (!isAuthenticated) {
    return <Redirect href="/login" />;
  }

  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="pickups/[id]"
        options={{ title: 'Pickup Detail', headerBackTitle: 'Back' }}
      />
      <Stack.Screen
        name="edit-profile"
        options={{ title: 'Edit Profile', headerBackTitle: 'Back' }}
      />
      <Stack.Screen
        name="notifications"
        options={{ title: 'Notifications', headerBackTitle: 'Back' }}
      />
      <Stack.Screen
        name="about"
        options={{ title: 'About TeaLink', headerBackTitle: 'Back' }}
      />
      <Stack.Screen
        name="appearance"
        options={{ title: 'Appearance', headerBackTitle: 'Back' }}
      />
      <Stack.Screen
        name="language"
        options={{ title: 'Language', headerBackTitle: 'Back' }}
      />
      <Stack.Screen
        name="security"
        options={{ title: 'Security', headerBackTitle: 'Back' }}
      />
      <Stack.Screen
        name="notification-prefs"
        options={{ title: 'Notification Settings', headerBackTitle: 'Back' }}
      />
    </Stack>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f3f4f6',
  },
});
