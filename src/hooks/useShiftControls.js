import * as Location from 'expo-location';
import { useCallback, useState } from 'react';
import { Alert, Linking } from 'react-native';
import { useSession } from '@/hooks/useSession';
import { driverApi } from '@/services/driverApi';
import { flushPositions, isTracking, requestPermissions, startTracking, stopTracking } from '@/services/tracking';

const trackingFailed = (e) => `Your shift is running but your location isn’t being shared (${e.message}). Allow location “All the time” in Settings, then tap Retry.`;

/**
 * Start and end the driver's shift, and take breaks. Starting turns on background GPS so
 * dispatch sees the truck move live; a break pauses it without closing the shift; ending stops
 * it. `sync` resumes tracking if the shift is still running after the phone restarted
 * (reporting it in `error` if tracking can't run), and stops it if the shift was ended
 * elsewhere or the driver is on a break.
 */
export function useShiftControls() {
    const { refresh } = useSession();
    const [tracking, setTracking] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);
    const [trackingError, setTrackingError] = useState(null);

    const sync = useCallback(async () => {
        await flushPositions();
        const fresh = await refresh();
        const running = await isTracking();
        setTracking(running);

        const onBreak = !!fresh.active_shift?.break_started_at;

        if (fresh.active_shift && !onBreak && !running) {
            try {
                await startTracking();
                setTracking(true);
                setTrackingError(null);
            } catch (e) {
                setTrackingError(trackingFailed(e));
            }
        } else {
            // Shift ended elsewhere (e.g. by an admin), or a break started before the app was
            // killed: stop GPS instead of draining the battery.
            if ((!fresh.active_shift || onBreak) && running) {
                await stopTracking();
                setTracking(false);
            }
            setTrackingError(null);
        }

        return fresh;
    }, [refresh]);

    /**
     * @param {{item: string, ok: boolean, note: string|null}[]} checklist the pre-shift vehicle check
     * @returns {Promise<boolean>} whether the shift started
     */
    const start = useCallback(async (checklist) => {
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
            await driverApi.startShift(here?.coords, checklist);
            try {
                await startTracking();
                setTracking(true);
                setTrackingError(null);
            } catch (e) {
                // The shift is open on the server either way; make sure the driver knows dispatch can't see them.
                const message = trackingFailed(e);
                setTrackingError(message);
                Alert.alert('Location not shared', message, [
                    { text: 'OK', style: 'cancel' },
                    { text: 'Open settings', onPress: () => Linking.openSettings() },
                ]);
            }
            await refresh();

            return true;
        } catch (e) {
            setError(e.message);

            return false;
        } finally {
            setBusy(false);
        }
    }, [refresh]);

    /**
     * Close the shift with the end-of-shift log. The end-shift screen confirms with the driver.
     *
     * @param {{odometer_km: number, fuel_level: string, fuel_litres: number|null, note: string|null}} log
     * @returns {Promise<object|null>} the ended shift, or null if it failed (see `error`)
     */
    const end = useCallback(
        async (log) => {
            setBusy(true);
            setError(null);
            try {
                await stopTracking();
                const { data } = await driverApi.endShift(log);
                setTracking(false);
                setTrackingError(null);
                await refresh();

                return data;
            } catch (e) {
                setError(e.message);
                // The shift is still open: keep the truck on the dispatch map.
                await sync().catch(() => {});

                return null;
            } finally {
                setBusy(false);
            }
        },
        [refresh, sync],
    );

    /** Pause location sharing without ending the shift. */
    const startBreak = useCallback(async () => {
        setBusy(true);
        setError(null);
        try {
            await driverApi.startBreak();
            await stopTracking();
            setTracking(false);
            setTrackingError(null);
            await refresh();

            return true;
        } catch (e) {
            setError(e.message);

            return false;
        } finally {
            setBusy(false);
        }
    }, [refresh]);

    const endBreak = useCallback(async () => {
        setBusy(true);
        setError(null);
        try {
            await driverApi.endBreak();
            try {
                await startTracking();
                setTracking(true);
                setTrackingError(null);
            } catch (e) {
                setTrackingError(trackingFailed(e));
            }
            await refresh();

            return true;
        } catch (e) {
            setError(e.message);

            return false;
        } finally {
            setBusy(false);
        }
    }, [refresh]);

    return { tracking, busy, error: error ?? trackingError, setError, sync, start, end, startBreak, endBreak };
}
