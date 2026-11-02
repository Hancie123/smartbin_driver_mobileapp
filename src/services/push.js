import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';
import { driverApi } from '@/services/driverApi';

const TOKEN_KEY = 'smartbin.pushToken';

// Show "Bin full" and "Your round changed" even while the app is open.
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
    }),
});

/**
 * Ask for notification permission and register this phone's Expo push token with the server.
 * Needs a real device and an EAS project id (`npx eas-cli@latest init` adds it to app.json).
 * Fails quietly: the app works without notifications.
 *
 * @returns {Promise<boolean>} whether notifications are on
 */
export async function registerForPush() {
    if (!Device.isDevice) return false;

    try {
        if (Platform.OS === 'android') {
            await Notifications.setNotificationChannelAsync('default', {
                name: 'Bins and round changes',
                importance: AndroidImportance.HIGH,
            });
        }

        let { granted } = await Notifications.getPermissionsAsync();
        if (!granted) {
            ({ granted } = await Notifications.requestPermissionsAsync());
        }
        if (!granted) return false;

        const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
        if (!projectId) return false;

        const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
        await driverApi.registerPushToken(token, Platform.OS);
        await AsyncStorage.setItem(TOKEN_KEY, token);

        return true;
    } catch {
        return false;
    }
}

/**
 * Whether the driver allowed notifications on this phone, without prompting.
 */
export async function notificationsAllowed() {
    try {
        return (await Notifications.getPermissionsAsync()).granted;
    } catch {
        return false;
    }
}

/**
 * Stop notifications to this phone, before signing out.
 */
export async function unregisterForPush() {
    const token = await AsyncStorage.getItem(TOKEN_KEY);
    if (!token) return;

    try {
        await driverApi.removePushToken(token);
    } catch {
        // The server forgets it anyway once Expo reports the phone as unregistered.
    }
    await AsyncStorage.removeItem(TOKEN_KEY);
}

/**
 * Call `onOpen(data)` when the driver taps a notification, including the tap that launched
 * the app from closed.
 */
export function onNotificationTap(onOpen) {
    let lastHandled = null;

    const handle = (response) => {
        const id = response.notification.request.identifier;
        if (id === lastHandled) return;
        lastHandled = id;

        // Forget it so a remount (e.g. signing in again) doesn't open it a second time.
        Notifications.clearLastNotificationResponseAsync().catch(() => {});
        onOpen(response.notification.request.content.data ?? {});
    };

    let active = true;
    Notifications.getLastNotificationResponseAsync()
        .then((response) => active && response && handle(response))
        .catch(() => {});

    const subscription = Notifications.addNotificationResponseReceivedListener(handle);

    return () => {
        active = false;
        subscription.remove();
    };
}
