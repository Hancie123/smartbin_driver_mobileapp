import { Stack, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { onNotificationTap, registerForPush } from '@/services/push';
import { colors } from '@/theme';

export default function AppLayout() {
    const router = useRouter();

    // A message from dispatch opens the conversation; "Bin full" and "Your round changed" open
    // the route, which re-plans.
    useEffect(() => {
        registerForPush();

        return onNotificationTap((data) => (data.type === 'message' ? router.push('/dispatch') : router.navigate('/route')));
    }, [router]);

    return (
        <Stack
            screenOptions={{
                headerShadowVisible: false,
                headerStyle: { backgroundColor: colors.page },
                headerTintColor: colors.ink,
                headerTitleStyle: { fontWeight: '700' },
                contentStyle: { backgroundColor: colors.page },
            }}
        >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="bins/[id]" options={{ title: 'Bin details' }} />
            <Stack.Screen name="navigate/[id]" options={{ headerShown: false, animation: 'fade_from_bottom', gestureEnabled: false }} />
            <Stack.Screen name="report" options={{ title: 'Report a problem', presentation: 'modal' }} />
            <Stack.Screen name="edit-profile" options={{ title: 'Edit profile' }} />
            <Stack.Screen name="change-password" options={{ title: 'Change password' }} />
            <Stack.Screen name="checklist" options={{ title: 'Vehicle check', presentation: 'modal' }} />
            <Stack.Screen name="end-shift" options={{ title: 'End shift', presentation: 'modal' }} />
            <Stack.Screen name="shift/[id]" options={{ title: 'Shift summary' }} />
            <Stack.Screen name="dispatch" options={{ title: 'Dispatch' }} />
            <Stack.Screen name="incident" options={{ title: 'Report an incident', presentation: 'modal' }} />
        </Stack>
    );
}
