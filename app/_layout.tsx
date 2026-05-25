import '@/polyfills';
import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { InfoModalProvider } from '@/components/context/info-modal';
import { migrateDb } from '@/db/schema';

// biome-ignore lint/style/useNamingConvention: Expo Router convention
export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName="chatapp.db" onInit={migrateDb}>
      <InfoModalProvider>
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Home' }} />
          <Stack.Screen name="chat/[id]" options={{ headerBackTitle: 'Chats' }} />
          <Stack.Screen
            name="onboarding"
            options={{ presentation: 'fullScreenModal', headerShown: false }}
          />
        </Stack>
        <StatusBar style="auto" />
      </InfoModalProvider>
    </SQLiteProvider>
  );
}
