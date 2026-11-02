import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { getToken } from '@/lib/api';
import { driverApi } from '@/services/driverApi';

/**
 * Background GPS tracking while a shift runs. Fixes are queued on the phone and uploaded in
 * batches, so a dead zone never loses the truck's route: the queue is sent once the signal
 * is back. This module must be imported at app start (see src/app/_layout.js) so the task is
 * defined before the OS wakes the app to deliver locations.
 */
export const LOCATION_TASK = 'smartbin-truck-location';

// The queue is split into chunks, each under its own key: one key holding thousands of points
// outgrows Android's ~2 MB per-entry read limit, and a failed read would wipe the backlog.
const QUEUE_PREFIX = 'smartbin.positions.';
const META_KEY = `${QUEUE_PREFIX}meta`;
const LEGACY_KEY = 'smartbin.positions';
const BATCH_SIZE = 500;
const MAX_CHUNKS = 40; // 20,000 points

const chunkKey = (n) => `${QUEUE_PREFIX}${n}`;

TaskManager.defineTask(LOCATION_TASK, async ({ data, error }) => {
    // Signed out: a late fix must not end up in the next driver's queue.
    if (error || !data?.locations?.length || !(await getToken())) {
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

// Every queue read-modify-write runs through this chain, so a fix arriving from the background
// task while a batch uploads can't interleave with removing that batch.
let queueTail = Promise.resolve();

function locked(fn) {
    const run = queueTail.then(fn);
    queueTail = run.catch(() => {});

    return run;
}

/** Chunks live at keys [first, next); the numbers only grow, so a stale chunk number is detectable. */
async function readMeta() {
    try {
        const meta = JSON.parse(await AsyncStorage.getItem(META_KEY));
        if (meta) return meta;
    } catch {
        // Fall through to an empty queue.
    }

    return { first: 0, next: 0 };
}

async function readChunk(n) {
    try {
        return JSON.parse((await AsyncStorage.getItem(chunkKey(n))) ?? '[]');
    } catch {
        return [];
    }
}

async function append(positions) {
    let { first, next } = await readMeta();
    let pending = positions;
    const writes = [];

    if (next > first) {
        const last = await readChunk(next - 1);
        const room = BATCH_SIZE - last.length;
        if (room > 0) {
            writes.push([chunkKey(next - 1), JSON.stringify([...last, ...pending.slice(0, room)])]);
            pending = pending.slice(room);
        }
    }
    for (let i = 0; i < pending.length; i += BATCH_SIZE) {
        writes.push([chunkKey(next++), JSON.stringify(pending.slice(i, i + BATCH_SIZE))]);
    }

    // Full: drop the oldest chunks.
    const dropped = [];
    while (next - first > MAX_CHUNKS) dropped.push(chunkKey(first++));

    writes.push([META_KEY, JSON.stringify({ first, next })]);
    await AsyncStorage.multiSet(writes);
    if (dropped.length) await AsyncStorage.multiRemove(dropped);
}

const enqueue = (positions) => locked(() => append(positions));

/** The oldest chunk, to upload as one batch. */
const peekBatch = () =>
    locked(async () => {
        const { first, next } = await readMeta();

        return first < next ? { chunk: first, positions: await readChunk(first) } : null;
    });

/** Remove the first `count` points of `chunk` once they are uploaded. */
const dropSent = (chunk, count) =>
    locked(async () => {
        const { first, next } = await readMeta();
        // Trimmed or cleared while uploading: these points are gone already.
        if (chunk < first) return;

        const rest = (await readChunk(chunk)).slice(count);
        if (rest.length > 0) {
            await AsyncStorage.setItem(chunkKey(chunk), JSON.stringify(rest));
            return;
        }
        await AsyncStorage.setItem(META_KEY, JSON.stringify({ first: chunk + 1, next: Math.max(next, chunk + 1) }));
        await AsyncStorage.removeItem(chunkKey(chunk));
    });

/** Throw away every queued position, e.g. when the driver signs out. */
export const clearPositions = () =>
    locked(async () => {
        const { first, next } = await readMeta();
        const keys = [LEGACY_KEY];
        for (let n = first; n < next; n++) keys.push(chunkKey(n));

        await AsyncStorage.setItem(META_KEY, JSON.stringify({ first: next, next }));
        await AsyncStorage.multiRemove(keys);
    });

// Move a queue saved by an older version (one array under one key) into chunks. It may be too
// big to read on Android; then it is lost either way, so just remove it.
locked(async () => {
    let legacy = null;
    try {
        legacy = JSON.parse(await AsyncStorage.getItem(LEGACY_KEY));
    } catch {
        // Unreadable.
    }
    if (Array.isArray(legacy) && legacy.length) await append(legacy.slice(-BATCH_SIZE * MAX_CHUNKS));
    await AsyncStorage.removeItem(LEGACY_KEY);
}).catch(() => {});

let flushing = null;

/**
 * Upload queued positions, oldest first. Stops at the first network error and keeps the rest
 * for next time; drops the queue and stops tracking if the server says the shift has ended.
 * A call during an upload waits for that upload to finish.
 */
export function flushPositions() {
    flushing ??= upload().finally(() => {
        flushing = null;
    });

    return flushing;
}

async function upload() {
    for (let batch = await peekBatch(); batch; batch = await peekBatch()) {
        if (batch.positions.length > 0) {
            try {
                await driverApi.sendPositions(batch.positions);
            } catch (error) {
                // No shift on the server any more (e.g. an admin ended it): these points have
                // nowhere to go, and tracking would only drain the battery.
                if (error.status === 422 && error.errors?.shift) {
                    await clearPositions();
                    await stopUpdates();
                }

                // Offline or server trouble: keep the batch for the next try.
                return;
            }
        }

        await dropSent(batch.chunk, batch.positions.length);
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

async function stopUpdates() {
    try {
        if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK)) {
            await Location.stopLocationUpdatesAsync(LOCATION_TASK);
        }
    } catch {
        // Not started on this device.
    }
}

/** Stop GPS and upload what is still queued (ending a shift). */
export async function stopTracking() {
    await stopUpdates();
    await flushPositions();
}

/** Stop GPS and throw the queue away (signing out): it must not be sent under the next driver. */
export async function discardTracking() {
    await stopUpdates();
    await clearPositions();
}

export async function isTracking() {
    try {
        return await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK);
    } catch {
        return false;
    }
}
