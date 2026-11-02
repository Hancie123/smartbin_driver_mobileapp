import * as Location from 'expo-location';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ARRIVED_METRES, FALLBACK_SPEED_MPS, MIN_DRIVING_SPEED_MPS, OFF_ROUTE_METRES, REROUTE_MIN_MS, ROAD_FACTOR } from '@/constants/navigation';
import { bearingBetween, lengthBetween, metresBetween, nearestIndex, progressAlong } from '@/lib/geo';
import { driverApi } from '@/services/driverApi';

/**
 * Driving time over a straight-line distance when the server has no road router. Roads are
 * longer than the straight line, and the GPS speed only counts once the truck is really
 * driving: standing still or creeping in traffic it is near zero and would give hours.
 */
function straightLineSeconds(metres, speed) {
    const driving = speed !== null && speed >= MIN_DRIVING_SPEED_MPS ? speed : FALLBACK_SPEED_MPS;

    return (metres * ROAD_FACTOR) / driving;
}

/**
 * Live in-app navigation to one bin: follows the phone's GPS, fetches the route from the server,
 * tracks progress along it, picks the next maneuver, re-plans when the driver leaves the route,
 * and reports arrival.
 */
export function useTurnByTurn(binId) {
    const [position, setPosition] = useState(null);
    const [route, setRoute] = useState(null);
    const [error, setError] = useState(null);
    const [permissionDenied, setPermissionDenied] = useState(false);
    const [rerouting, setRerouting] = useState(false);
    const lastFetch = useRef(0);
    const fetching = useRef(false);
    // The segment the truck was on at the last fix, so progress only searches forward along this route.
    const [passed, setPassed] = useState({ geometry: null, index: 0 });

    const plan = useCallback(
        async (here) => {
            if (fetching.current) return;
            fetching.current = true;
            lastFetch.current = Date.now();
            try {
                const directions = await driverApi.directions(binId, here);
                // Place each maneuver on the line once, so progress checks stay cheap while driving.
                directions.steps = directions.steps.map((step) => ({
                    ...step,
                    index: nearestIndex({ latitude: step.location[0], longitude: step.location[1] }, directions.geometry),
                }));
                setRoute(directions);
                setError(null);
            } catch (e) {
                setError(e.message);
            } finally {
                fetching.current = false;
                setRerouting(false);
            }
        },
        [binId],
    );

    useEffect(() => {
        let subscription;
        let cancelled = false;

        (async () => {
            const { granted } = await Location.requestForegroundPermissionsAsync();
            if (!granted) return setPermissionDenied(true);
            if (cancelled) return;

            subscription = await Location.watchPositionAsync({ accuracy: Location.Accuracy.BestForNavigation, distanceInterval: 3, timeInterval: 1000 }, ({ coords }) =>
                setPosition({ latitude: coords.latitude, longitude: coords.longitude, heading: coords.heading >= 0 ? coords.heading : null, speed: coords.speed > 0 ? coords.speed : null }),
            );
            if (cancelled) subscription.remove();
        })();

        return () => {
            cancelled = true;
            subscription?.remove();
        };
    }, []);

    const destination = route?.destination ?? null;

    const progress = useMemo(() => {
        if (!position || !route) return null;

        const straight = metresBetween(position, destination);
        let along = { index: 0, offRoute: 0, into: 0, remaining: straight };
        if (route.road) {
            const from = passed.geometry === route.geometry ? passed.index : 0;
            along = progressAlong(position, route.geometry, { from, within: OFF_ROUTE_METRES });
        }
        const remaining = Math.max(straight, along.remaining);
        const seconds = route.road && route.seconds && route.metres ? (route.seconds * remaining) / route.metres : straightLineSeconds(remaining, position.speed);

        // The next maneuver still ahead of the truck.
        const step = route.steps.find((s) => s.index > along.index && s.type !== 'depart') ?? null;
        const toStep = step ? Math.max(0, lengthBetween(route.geometry, along.index, step.index) - along.into) : null;

        return {
            passedIndex: along.index,
            offRoute: along.offRoute,
            remaining,
            seconds,
            arrived: straight <= ARRIVED_METRES,
            step,
            toStep,
            bearing: bearingBetween(position, destination),
            heading: position.heading,
        };
    }, [position, route, destination, passed]);

    if (route?.road && progress && (passed.geometry !== route.geometry || passed.index !== progress.passedIndex)) {
        setPassed({ geometry: route.geometry, index: progress.passedIndex });
    }

    // First plan from the first fix; re-plan when the driver has left the route.
    useEffect(() => {
        if (!position) return;
        if (!route && !lastFetch.current) {
            plan(position);
            return;
        }
        if (route?.road && progress && !progress.arrived && progress.offRoute > OFF_ROUTE_METRES && Date.now() - lastFetch.current > REROUTE_MIN_MS) {
            setRerouting(true);
            plan(position);
        }
    }, [position, route, progress, plan]);

    return { position, route, destination, progress, error, permissionDenied, rerouting, retry: () => position && plan(position) };
}
