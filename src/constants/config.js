import Constants from 'expo-constants';

/**
 * The Smart Bin server. Set EXPO_PUBLIC_API_URL in .env. Over USB use http://127.0.0.1:8000
 * with `adb reverse tcp:8000 tcp:8000`; over Wi-Fi use the computer's LAN address.
 */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:8000').replace(/\/$/, '');

export const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';

export const SUPPORT_MESSAGE = 'Forgot your password? Ask your fleet administrator to reset it.';

/**
 * Dispatch's phone number when the server doesn't send one with the driver's profile
 * (`driver.dispatch.phone`). Set EXPO_PUBLIC_DISPATCH_PHONE in .env.
 */
export const DISPATCH_PHONE = process.env.EXPO_PUBLIC_DISPATCH_PHONE ?? '';
