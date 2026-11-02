import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * An endless list over a paginated endpoint returning `{ data, meta: { current_page, last_page } }`.
 *
 * @param {(page: number) => Promise<{data: any[], meta: {current_page: number, last_page: number, total: number}}>} fetchPage
 *        must be stable (wrap it in useCallback)
 */
export function usePaginated(fetchPage) {
    const [items, setItems] = useState([]);
    const [meta, setMeta] = useState(null);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const busy = useRef(false);

    const load = useCallback(
        async (page) => {
            busy.current = true;
            try {
                const result = await fetchPage(page);
                setItems((current) => (page === 1 ? result.data : [...current, ...result.data]));
                setMeta(result.meta);
                setError(null);
            } catch (e) {
                setError(e.message);
            } finally {
                busy.current = false;
            }
        },
        [fetchPage],
    );

    // First page on mount. Remount (e.g. with a `key`) to start over with a different endpoint.
    useEffect(() => {
        let active = true;
        fetchPage(1)
            .then((result) => {
                if (!active) return;
                setItems(result.data);
                setMeta(result.meta);
            })
            .catch((e) => active && setError(e.message))
            .finally(() => active && setLoading(false));

        return () => {
            active = false;
        };
    }, [fetchPage]);

    const refresh = useCallback(async () => {
        setRefreshing(true);
        await load(1);
        setRefreshing(false);
    }, [load]);

    const hasMore = meta ? meta.current_page < meta.last_page : false;

    const loadMore = useCallback(async () => {
        if (busy.current || !hasMore) return;
        setLoadingMore(true);
        await load(meta.current_page + 1);
        setLoadingMore(false);
    }, [hasMore, load, meta]);

    return { items, total: meta?.total ?? 0, error, loading, refreshing, loadingMore, hasMore, refresh, loadMore };
}
