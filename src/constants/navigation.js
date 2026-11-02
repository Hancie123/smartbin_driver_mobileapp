/**
 * The icon for an OSRM maneuver (`type` and `modifier` from the directions endpoint).
 */
export function maneuverIcon(type, modifier) {
    if (type === 'arrive') return 'arrive';
    if (type === 'roundabout' || type === 'rotary' || type === 'roundabout turn') return 'roundabout';
    if (type === 'merge') return 'merge';
    if (type === 'fork') return 'fork';
    if (type === 'on ramp' || type === 'off ramp') return 'ramp';

    return (
        {
            left: 'turnLeft',
            right: 'turnRight',
            'slight left': 'slightLeft',
            'slight right': 'slightRight',
            'sharp left': 'sharpLeft',
            'sharp right': 'sharpRight',
            uturn: 'uturn',
        }[modifier] ?? 'straight'
    );
}

// Within this distance of the bin the driver has arrived.
export const ARRIVED_METRES = 30;

// Further than this from the route line the driver has left it, and the route is re-planned.
export const OFF_ROUTE_METRES = 50;

// Never re-plan more often than this, so a poor GPS fix does not hammer the server.
export const REROUTE_MIN_MS = 15000;

// Speed assumed for the time estimate when the server has no road router (about 30 km/h).
export const FALLBACK_SPEED_MPS = 8.3;

// Below this GPS speed (about 15 km/h) the truck is parked or crawling, so the fallback is used.
export const MIN_DRIVING_SPEED_MPS = 4.2;

// Roads wind: the drive is typically about this much longer than the straight line.
export const ROAD_FACTOR = 1.3;
