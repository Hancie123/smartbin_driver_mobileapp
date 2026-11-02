import * as Location from 'expo-location';
import { useCallback, useState } from 'react';
import { Alert, Linking } from 'react-native';
import { useSession } from '@/hooks/useSession';
import { driverApi } from '@/services/driverApi';
import { flushPositions, isTracking, requestPermissions, startTracking, stopTracking } from '@/services/tracking';

/**
 * Start and end the driver's shift. Starting turns on background GPS so dispatch sees the
 * truck move live; ending stops it. `sync` resumes tracking if the shift is still running
 * after the phone restarted.
 */
export function useShiftControls() {
    const { refresh } = useSession();
    const [tracking, setTracking] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);

    const sync = useCallback(async () => {
        await flushPositions();
        const fresh = await refresh();
        const running = await isTracking();
        setTracking(running);

        if (fresh.active_shift && !running) {
            await startTracking();
            setTracking(true);
        }

        return fresh;
    }, [refresh]);

    /** @returns {Promise<boolean>} whether the shift started */
    const start = useCallback(async () => {
        setBusy(true);
        setError(null);
        try {
            const permission = await requestPermissions();
            if (permission === 'denied') {
                Alert.alert('Location needed', 'Allow location access so dispatch can see your truck and plan your route.', [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Open settings', onPress: () => Linking.openSettings() },
                ]);
                return false;
            }
            if (permission === 'foreground') {
                Alert.alert('Tracking pauses in the background', 'Choose “Allow all the time” in settings so your truck keeps showing while you use Google Maps or lock the phone.');
            }

            const here = await Location.getLastKnownPositionAsync().catch(() => null);
            await driverApi.startShift(here?.coords);
            await startTracking();
            setTracking(true);
            await refresh();

            return true;
        } catch (e) {
            setError(e.message);

            return false;
        } finally {
            setBusy(false);
        }
    }, [refresh]);

    const end = useCallback(
        () =>
            new Promise((resolve) =>
                Alert.alert('End shift?', 'Location sharing stops and your shift is closed.', [
                    { text: 'Keep driving', style: 'cancel', onPress: () => resolve(false) },
                    {
                        text: 'End shift',
                        style: 'destructive',
                        onPress: async () => {
                            setBusy(true);
                            setError(null);
                            try {
                                await stopTracking();
                                await driverApi.endShift();
                                setTracking(false);
                                await refresh();
                                resolve(true);
                            } catch (e) {
                                setError(e.message);
                                resolve(false);
                            } finally {
                                setBusy(false);
                            }
                        },
                    },
                ]),
            ),
        [refresh],
    );

    return { tracking, busy, error, setError, sync, start, end };
}
