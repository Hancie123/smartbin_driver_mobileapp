import Constants from 'expo-constants';
import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import { clearToken, getToken, setToken, setUnauthorizedHandler } from '@/lib/api';
import { driverApi } from '@/services/driverApi';
import { unregisterForPush } from '@/services/push';
import { discardTracking, stopTracking } from '@/services/tracking';

export const SessionContext = createContext(null);

/**
 * The signed-in driver: their token (in the secure store), profile, truck and running shift.
 */
export function SessionProvider({ children }) {
    const [state, setState] = useState({ loading: true, driver: null });

    const refresh = useCallback(async () => {
        const { data } = await driverApi.me();
        setState({ loading: false, driver: data });

        return data;
    }, []);

    // Replace the profile after an endpoint that returns it (e.g. updating the phone number).
    const setDriver = useCallback((driver) => setState({ loading: false, driver }), []);

    // Queued positions belong to this driver's token: never let them upload under the next one.
    const signedOut = useCallback(async () => {
        await discardTracking();
        setState({ loading: false, driver: null });
    }, []);

    useEffect(() => {
        setUnauthorizedHandler(signedOut);

        (async () => {
            if (!(await getToken())) {
                return setState({ loading: false, driver: null });
            }

            try {
                await refresh();
            } catch (error) {
                // Offline at launch: stay signed in and let screens retry.
                setState({ loading: false, driver: error.status === 401 ? null : { offline: true } });
            }
        })();
    }, [refresh, signedOut]);

    const signIn = useCallback(async (email, password) => {
        const deviceName = Constants.deviceName ?? `${Platform.OS} phone`;
        const { token, driver } = await driverApi.login(email, password, deviceName);
        await setToken(token);
        setState({ loading: false, driver });
    }, []);

    const signOut = useCallback(async () => {
        // Upload what is queued while the token is still valid; signedOut drops the rest.
        await stopTracking();
        await unregisterForPush();
        try {
            await driverApi.logout();
        } catch {
            // Signing out locally still works offline; the token expires on its own.
        }
        await clearToken();
        await signedOut();
    }, [signedOut]);

    const value = useMemo(() => ({ ...state, signIn, signOut, refresh, setDriver }), [state, signIn, signOut, refresh, setDriver]);

    return <SessionContext value={value}>{children}</SessionContext>;
}
