import { useEffect, useState } from 'react';

/**
 * The current time, ticking every `intervalMs`, for live "on shift for 2h 05m" counters.
 */
export function useNow(intervalMs = 30000) {
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), intervalMs);

        return () => clearInterval(timer);
    }, [intervalMs]);

    return now;
}
