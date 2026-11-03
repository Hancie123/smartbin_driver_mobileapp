import * as SecureStore from 'expo-secure-store';
import { API_URL } from '@/constants/config';

const TOKEN_KEY = 'smartbin.token';

// The background location task reads the token while the phone is locked.
const STORE_OPTIONS = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK };

export const getToken = () => SecureStore.getItemAsync(TOKEN_KEY, STORE_OPTIONS);
export const setToken = (token) => SecureStore.setItemAsync(TOKEN_KEY, token, STORE_OPTIONS);
export const clearToken = () => SecureStore.deleteItemAsync(TOKEN_KEY, STORE_OPTIONS);

export class ApiError extends Error {
    constructor(message, status, errors = {}) {
        super(message);
        this.status = status;
        this.errors = errors;
    }
}

let onUnauthorized = () => {};

/**
 * Called when the server rejects the token (expired, or an admin signed the driver out).
 */
export function setUnauthorizedHandler(handler) {
    onUnauthorized = handler;
}

// Give up on a stalled connection so spinners stop and the background task finishes in time.
const REQUEST_TIMEOUT_MS = 20000;
const UPLOAD_TIMEOUT_MS = 60000;

// The phone's own reason (e.g. "Network request failed") is kept, so a report from a driver says what broke.
const unreachable = (cause) => new ApiError(`Cannot reach the server at ${API_URL}. Check your connection.${cause?.message ? ` (${cause.message})` : ''}`, 0);
const timedOut = () => new ApiError('The server is taking too long to answer. Check your connection and try again.', 0);

/**
 * fetch that aborts after `ms`, throwing an ApiError (status 0) when offline or too slow.
 * The timer also covers reading the body, so a response that stalls mid-way is cut off too.
 */
async function send(url, options, ms, read) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), ms);

    try {
        const result = await read(await fetch(url, { ...options, signal: controller.signal }));
        // parse() tolerates an unreadable body, so check whether the timer cut it off.
        if (controller.signal.aborted) throw timedOut();

        return result;
    } catch (error) {
        if (error instanceof ApiError) throw error;
        throw controller.signal.aborted ? timedOut() : unreachable(error);
    } finally {
        clearTimeout(timer);
    }
}

/**
 * Turn a non-2xx response into an ApiError carrying the server's first validation message, so
 * screens can show it as is.
 */
async function parse(response, token, fallback) {
    const data = await response.json().catch(() => ({}));

    if (response.status === 401 && token) {
        await clearToken();
        onUnauthorized();
    }

    if (!response.ok) {
        const errors = data.errors ?? {};
        throw new ApiError(Object.values(errors)[0]?.[0] ?? data.message ?? `${fallback} (${response.status})`, response.status, errors);
    }

    return data;
}

/**
 * JSON request to /api/v1 with the stored token.
 */
export async function api(path, { method = 'GET', body, query } = {}) {
    const token = await getToken();
    const search = query ? `?${new URLSearchParams(Object.entries(query).filter(([, v]) => v !== null && v !== undefined && v !== ''))}` : '';

    return send(
        `${API_URL}/api/v1${path}${search}`,
        {
            method,
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: body ? JSON.stringify(body) : undefined,
        },
        REQUEST_TIMEOUT_MS,
        (response) => parse(response, token, 'Request failed'),
    );
}

/**
 * Multipart upload to /api/v1 (e.g. a photo), with the stored token.
 *
 * @param {Record<string, string|{uri: string, name: string, type: string}|null|undefined>} fields
 */
export async function upload(path, fields) {
    const token = await getToken();
    const form = new FormData();
    for (const [key, value] of Object.entries(fields)) {
        if (value !== null && value !== undefined) form.append(key, value);
    }

    return send(
        `${API_URL}/api/v1${path}`,
        {
            method: 'POST',
            headers: { Accept: 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
            body: form,
        },
        UPLOAD_TIMEOUT_MS,
        (response) => parse(response, token, 'Upload failed'),
    );
}
