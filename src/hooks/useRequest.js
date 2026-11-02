import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

/**
 * Load data for a screen, again whenever it comes back into focus, with pull-to-refresh.
 * Keeps showing the last data while reloading so screens don't flash a spinner.
 *
 * @template T
 * @param {() => Promise<T>} fetcher must be stable (wrap it in useCallback)
 */
export function useRequest(fetcher) {
    const [data, setData] = useState(null);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const latest = useRef(0);

    const reload = useCallback(async () => {
        const call = ++latest.current;
        try {
            const result = await fetcher();
            if (call === latest.current) {
                setData(result);
                setError(null);
            }
        } catch (e) {
            if (call === latest.current) setError(e.message);
        } finally {
            if (call === latest.current) setLoading(false);
        }
    }, [fetcher]);

    const refresh = useCallback(async () => {
        setRefreshing(true);
        await reload();
        setRefreshing(false);
    }, [reload]);

    useFocusEffect(
        useCallback(() => {
            reload();
        }, [reload]),
    );

    return { data, error, loading, refreshing, reload, refresh, setData };
}
