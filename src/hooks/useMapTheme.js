import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import { useNow } from '@/hooks/useNow';
import { isNight } from '@/lib/geo';

const MODE_KEY = 'smartbin.mapTheme';
const MODES = ['auto', 'dark', 'light'];

export const MAP_THEME_MODES = {
    auto: { icon: 'autoTheme', label: 'Map: automatic day/night' },
    dark: { icon: 'moon', label: 'Map: night' },
    light: { icon: 'sun', label: 'Map: day' },
};

/**
 * The navigation map's look: a dark map at night so it doesn't dazzle the driver, the light
 * map by day. "auto" follows sunset and sunrise where the truck is; the driver can pin either
 * one, and the choice is remembered.
 *
 * @param {{latitude: number, longitude: number}|null} position
 * @returns {{ theme: 'light'|'dark', mode: 'auto'|'light'|'dark', cycle: () => void }}
 */
export function useMapTheme(position) {
    const [mode, setMode] = useState('auto');
    // Sunset doesn't need second-by-second checks.
    const now = useNow(60000);

    useEffect(() => {
        AsyncStorage.getItem(MODE_KEY)
            .then((saved) => MODES.includes(saved) && setMode(saved))
            .catch(() => {});
    }, []);

    const cycle = useCallback(() => {
        setMode((current) => {
            const next = MODES[(MODES.indexOf(current) + 1) % MODES.length];
            AsyncStorage.setItem(MODE_KEY, next).catch(() => {});

            return next;
        });
    }, []);

    // Rounded so small GPS moves don't recompute the sun on every fix.
    const lat = position ? Math.round(position.latitude) : null;
    const lon = position ? Math.round(position.longitude) : null;
    const night = isNight(new Date(now), lat === null ? null : { latitude: lat, longitude: lon });
    const theme = mode === 'auto' ? (night ? 'dark' : 'light') : mode;

    return { theme, mode, cycle };
}
