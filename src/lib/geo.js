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
 * Distance from `position` to the segment `a`–`b`, and how far along it (0–1) the closest point
 * is. Uses a flat projection around `position`, which is exact enough over a road segment.
 */
function toSegment(position, a, b) {
    const scale = Math.cos(rad(position.latitude));
    const project = ([latitude, longitude]) => ({ x: rad(longitude - position.longitude) * scale * 6371000, y: rad(latitude - position.latitude) * 6371000 });
    const p = project(a);
    const q = project(b);
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    const lengthSq = dx * dx + dy * dy;
    const t = lengthSq ? Math.min(1, Math.max(0, -(p.x * dx + p.y * dy) / lengthSq)) : 0;

    return { distance: Math.hypot(p.x + t * dx, p.y + t * dy), t };
}

/**
 * Where `position` is along a route line of [latitude, longitude] pairs: the segment it is on
 * (`index` is the vertex it last passed), how far off the line it is, how far it already is
 * into that segment, and the distance still to drive.
 *
 * Long straight roads have few vertices, so the distance is measured to the segments, not the
 * vertices. With `from` (the index from the previous fix), the search runs forward from there
 * and takes the first stretch within `within` metres, so a route that loops back past the same
 * street doesn't make progress jump; it falls back to the whole line when nothing ahead is close.
 *
 * @param {{latitude: number, longitude: number}} position
 * @param {[number, number][]} line
 * @param {{from?: number, within?: number}} [options]
 */
export function progressAlong(position, line, { from = 0, within = Infinity } = {}) {
    if (!line?.length) return { index: 0, offRoute: 0, into: 0, remaining: 0 };
    if (line.length === 1) {
        const d = metresBetween(position, toPoint(line[0]));
        return { index: 0, offRoute: d, into: 0, remaining: d };
    }

    const search = (start, firstStretch) => {
        let best = { index: start, distance: Infinity, t: 0 };
        for (let i = start; i < line.length - 1; i++) {
            const { distance, t } = toSegment(position, line[i], line[i + 1]);
            if (distance < best.distance) best = { index: i, distance, t };
            // Past the first close stretch: a later pass of the same street is further along the route.
            else if (firstStretch && best.distance <= within && distance > within) break;
        }
        return best;
    };

    const start = Math.min(Math.max(0, from), line.length - 2);
    let best = search(start, true);
    if (best.distance > within && start > 0) {
        const anywhere = search(0, false);
        if (anywhere.distance < best.distance) best = anywhere;
    }

    const segment = metresBetween(toPoint(line[best.index]), toPoint(line[best.index + 1]));
    const into = best.t * segment;
    let remaining = segment - into;
    for (let i = best.index + 1; i < line.length - 1; i++) remaining += metresBetween(toPoint(line[i]), toPoint(line[i + 1]));

    return { index: best.index, offRoute: best.distance, into, remaining };
}

/** Index of the line vertex nearest to a point, to place maneuvers along the route. */
export function nearestIndex(point, line) {
    let index = 0;
    let nearest = Infinity;
    line.forEach((vertex, i) => {
        const d = metresBetween(point, toPoint(vertex));
        if (d < nearest) {
            nearest = d;
            index = i;
        }
    });

    return index;
}

/** Distance along the line between two vertex indexes. */
export function lengthBetween(line, from, to) {
    let total = 0;
    for (let i = Math.max(0, from); i < Math.min(to, line.length - 1); i++) total += metresBetween(toPoint(line[i]), toPoint(line[i + 1]));

    return total;
}

const deg = (r) => (r * 180) / Math.PI;

/**
 * The sun's height above the horizon in degrees at a place and time (the low-precision solar
 * position from the Astronomical Almanac, good to about a degree).
 */
export function sunElevation(date, { latitude, longitude }) {
    const d = date.getTime() / 86400000 - 10957.5; // days since J2000.0
    const anomaly = rad(357.529 + 0.98560028 * d);
    const meanLongitude = 280.459 + 0.98564736 * d;
    const eclipticLongitude = rad(meanLongitude + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly));
    const obliquity = rad(23.439 - 0.00000036 * d);

    const rightAscension = deg(Math.atan2(Math.cos(obliquity) * Math.sin(eclipticLongitude), Math.cos(eclipticLongitude)));
    const declination = Math.asin(Math.sin(obliquity) * Math.sin(eclipticLongitude));
    const siderealDegrees = (18.697374558 + 24.06570982441908 * d) * 15 + longitude;
    const hourAngle = rad(siderealDegrees - rightAscension);
    const lat = rad(latitude);

    return deg(Math.asin(Math.sin(lat) * Math.sin(declination) + Math.cos(lat) * Math.cos(declination) * Math.cos(hourAngle)));
}

/**
 * Whether it is dark enough for the night map: after sunset and before sunrise where the truck
 * is, or between 19:00 and 06:00 on the phone's clock before there's a GPS fix.
 */
export function isNight(date, position) {
    if (!position) {
        const hour = date.getHours();

        return hour >= 19 || hour < 6;
    }

    return sunElevation(date, position) < -0.833;
}
