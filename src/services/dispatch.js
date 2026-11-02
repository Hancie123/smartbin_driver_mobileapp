import * as Location from 'expo-location';
import { Alert, Linking, Platform } from 'react-native';
import { DISPATCH_PHONE } from '@/constants/config';
import { driverApi } from '@/services/driverApi';

// An SOS can't wait for a perfect fix: after this, use the last known position instead.
const FIX_TIMEOUT_MS = 8000;

/**
 * The phone's position right now, or the last known one if a fresh fix is slow or location
 * is off. Never throws; resolves to null when there is no position at all.
 *
 * @returns {Promise<{latitude: number, longitude: number, accuracy: number|null, recorded_at: string}|null>}
 */
export async function currentPosition() {
    try {
        let { granted } = await Location.getForegroundPermissionsAsync();
        if (!granted) ({ granted } = await Location.requestForegroundPermissionsAsync());
        if (!granted) return null;

        const timeout = new Promise((resolve) => setTimeout(() => resolve(null), FIX_TIMEOUT_MS));
        const fix =
            (await Promise.race([Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }).catch(() => null), timeout])) ??
            (await Location.getLastKnownPositionAsync().catch(() => null));
        if (!fix) return null;

        return {
            latitude: fix.coords.latitude,
            longitude: fix.coords.longitude,
            accuracy: fix.coords.accuracy ?? null,
            recorded_at: new Date(fix.timestamp).toISOString(),
        };
    } catch {
        return null;
    }
}

/**
 * Send an incident (or an SOS) to dispatch with the truck's position.
 *
 * @param {{kind: string, note?: string|null}} fields
 * @returns {Promise<{position: object|null}>}
 */
export async function sendIncident({ kind, note = null }) {
    const position = await currentPosition();
    await driverApi.incident({ kind, note, ...(position ?? {}) });

    return { position };
}

/** Dispatch's number: from the driver's profile, else the app's configured fallback. */
export const dispatchPhone = (driver) => driver?.dispatch?.phone || DISPATCH_PHONE || null;

export function callDispatch(driver) {
    const phone = dispatchPhone(driver);
    if (!phone) {
        Alert.alert('No dispatch number', 'Your admin hasn’t set a dispatch phone number. Send a message instead.');
        return;
    }

    Linking.openURL(`tel:${phone.replace(/[^\d+]/g, '')}`).catch(() => Alert.alert('Can’t place a call', `Call dispatch on ${phone}.`));
}

export const mapsLink = (position) => `https://maps.google.com/?q=${position.latitude.toFixed(6)},${position.longitude.toFixed(6)}`;

/**
 * Open the SMS app to dispatch with the truck's location filled in: the fallback when the
 * server can't be reached.
 */
export function textDispatch(driver, message, position) {
    const phone = dispatchPhone(driver)?.replace(/[^\d+]/g, '') ?? '';
    const body = position ? `${message} ${mapsLink(position)}` : message;
    const separator = Platform.OS === 'ios' ? '&' : '?';

    Linking.openURL(`sms:${phone}${separator}body=${encodeURIComponent(body)}`).catch(() => Alert.alert('Can’t open messages', body));
}
