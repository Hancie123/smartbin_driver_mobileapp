const rad = (d) => (d * Math.PI) / 180;

/**
 * Great-circle distance in metres, for "300 m away" and arrival detection.
 */
export function metresBetween(a, b) {
    const dLat = rad(b.latitude - a.latitude);
    const dLng = rad(b.longitude - a.longitude);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLng / 2) ** 2;

    return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Compass bearing from `a` to `b` in degrees (0 = north, 90 = east). */
export function bearingBetween(a, b) {
    const dLng = rad(b.longitude - a.longitude);
    const y = Math.sin(dLng) * Math.cos(rad(b.latitude));
    const x = Math.cos(rad(a.latitude)) * Math.sin(rad(b.latitude)) - Math.sin(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.cos(dLng);

    return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];

/** "north-east" for a bearing in degrees. */
export const compassDirection = (bearing) => COMPASS[Math.round(bearing / 45) % 8];

const toPoint = ([latitude, longitude]) => ({ latitude, longitude });

/**
 * Where `position` is along a route line of [latitude, longitude] pairs: the nearest vertex,
 * how far off the line the position is, and the distance still to drive from there.
 *
 * @param {{latitude: number, longitude: number}} position
 * @param {[number, number][]} line
 */
export function progressAlong(position, line) {
    if (!line?.length) return { index: 0, offRoute: 0, remaining: 0 };

    let index = 0;
    let nearest = Infinity;
    line.forEach((vertex, i) => {
        const d = metresBetween(position, toPoint(vertex));
        if (d < nearest) {
            nearest = d;
            index = i;
        }
    });

    let remaining = nearest;
    for (let i = index; i < line.length - 1; i++) remaining += metresBetween(toPoint(line[i]), toPoint(line[i + 1]));

    return { index, offRoute: nearest, remaining };
}

/** Index of the line vertex nearest to a point, to place maneuvers along the route. */
export function nearestIndex(point, line) {
    return progressAlong(point, line).index;
}

/** Distance along the line between two vertex indexes. */
export function lengthBetween(line, from, to) {
    let total = 0;
    for (let i = Math.max(0, from); i < Math.min(to, line.length - 1); i++) total += metresBetween(toPoint(line[i]), toPoint(line[i + 1]));

    return total;
}
