// Registers the background location task before anything else, so the OS can deliver
// locations even when the app was started in the background.
import '@/services/tracking';

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { LoadingState } from '@/components/ui';
import { useSession } from '@/hooks/useSession';
import { SessionProvider } from '@/providers/SessionProvider';
import { colors } from '@/theme';

export default function RootLayout() {
    return (
        <SessionProvider>
            <StatusBar style="light" />
            <RootNavigator />
        </SessionProvider>
    );
}

function RootNavigator() {
    const { loading, driver } = useSession();

    if (loading) return <LoadingState label="Starting Smart Bin…" />;

    return (
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.page } }}>
            <Stack.Protected guard={!!driver}>
                <Stack.Screen name="(app)" />
            </Stack.Protected>
            <Stack.Protected guard={!driver}>
                <Stack.Screen name="sign-in" />
            </Stack.Protected>
        </Stack>
    );
}
