import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { driverApi } from '@/services/driverApi';

/**
 * Background GPS tracking while a shift runs. Fixes are queued on the phone and uploaded in
 * batches, so a dead zone never loses the truck's route: the queue is sent once the signal
 * is back. This module must be imported at app start (see src/app/_layout.js) so the task is
 * defined before the OS wakes the app to deliver locations.
 */
export const LOCATION_TASK = 'smartbin-truck-location';

const QUEUE_KEY = 'smartbin.positions';
const BATCH_SIZE = 500;
const MAX_QUEUED = 20000;

TaskManager.defineTask(LOCATION_TASK, async ({ data, error }) => {
    if (error || !data?.locations?.length) {
        return;
    }

    await enqueue(data.locations.map(toPosition));
    await flushPositions();
});

function toPosition({ coords, timestamp }) {
    return {
        latitude: coords.latitude,
        longitude: coords.longitude,
        speed: coords.speed,
        heading: coords.heading,
        accuracy: coords.accuracy,
        recorded_at: new Date(timestamp).toISOString(),
    };
}

async function readQueue() {
    try {
        return JSON.parse((await AsyncStorage.getItem(QUEUE_KEY)) ?? '[]');
    } catch {
        return [];
    }
}

async function enqueue(positions) {
    const queue = [...(await readQueue()), ...positions].slice(-MAX_QUEUED);
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
}

let flushing = false;

/**
 * Upload queued positions, oldest first. Stops at the first network error and keeps the rest
 * for next time; drops the queue if the server says the shift has ended.
 */
export async function flushPositions() {
    if (flushing) return;
    flushing = true;

    try {
        let queue = await readQueue();

        while (queue.length > 0) {
            const batch = queue.slice(0, BATCH_SIZE);

            try {
                await driverApi.sendPositions(batch);
            } catch (error) {
                // No shift on the server any more: these points have nowhere to go.
                if (error.status === 422 && error.errors?.shift) {
                    await AsyncStorage.removeItem(QUEUE_KEY);
                }

                // Offline or server trouble: keep the batch for the next try.
                return;
            }

            // Re-read: the task may have queued new fixes while this batch was uploading.
            queue = (await readQueue()).slice(batch.length);
            await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
        }
    } finally {
        flushing = false;
    }
}

/**
 * Ask for location permission, including "Allow all the time", which keeps the truck on the
 * dispatch map while the driver uses Google Maps or the phone is locked.
 *
 * @returns {Promise<'background'|'foreground'|'denied'>}
 */
export async function requestPermissions() {
    const foreground = await Location.requestForegroundPermissionsAsync();
    if (!foreground.granted) return 'denied';

    const background = await Location.requestBackgroundPermissionsAsync();

    return background.granted ? 'background' : 'foreground';
}

/**
 * The location permission currently granted, without prompting.
 *
 * @returns {Promise<'background'|'foreground'|'denied'>}
 */
export async function permissionStatus() {
    const foreground = await Location.getForegroundPermissionsAsync();
    if (!foreground.granted) return 'denied';
    const background = await Location.getBackgroundPermissionsAsync();

    return background.granted ? 'background' : 'foreground';
}

export async function startTracking() {
    if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK)) return;

    await Location.startLocationUpdatesAsync(LOCATION_TASK, {
        accuracy: Location.Accuracy.High,
        timeInterval: 5000,
        distanceInterval: 15,
        activityType: Location.ActivityType.AutomotiveNavigation,
        pausesUpdatesAutomatically: false,
        showsBackgroundLocationIndicator: true,
        foregroundService: {
            notificationTitle: 'Shift running',
            notificationBody: 'Sharing your truck’s location with dispatch.',
            notificationColor: '#000000',
        },
    });
}

export async function stopTracking() {
    try {
        if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK)) {
            await Location.stopLocationUpdatesAsync(LOCATION_TASK);
        }
    } catch {
        // Not started on this device.
    }

    await flushPositions();
}

export async function isTracking() {
    try {
        return await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK);
    } catch {
        return false;
    }
}
