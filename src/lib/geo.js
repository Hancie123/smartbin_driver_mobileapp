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
