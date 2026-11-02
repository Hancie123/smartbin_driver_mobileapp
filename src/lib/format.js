/**
 * Display formatting shared by every screen.
 */

export function formatDistance(metres) {
    if (metres === null || metres === undefined) return '—';

    return metres >= 1000 ? `${(metres / 1000).toFixed(1)} km` : `${Math.round(metres)} m`;
}

/** Driving time as "6 min" or "1 h 20 min". */
export function formatEta(seconds) {
    const minutes = Math.max(1, Math.round(seconds / 60));

    return minutes >= 60 ? `${Math.floor(minutes / 60)} h ${minutes % 60} min` : `${minutes} min`;
}

/** Elapsed time as "45m" or "3h 05m". */
export function formatDuration(seconds) {
    if (seconds === null || seconds === undefined) return '—';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m`;

    return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`;
}

export function formatTime(iso) {
    return iso ? new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—';
}

export function formatDate(iso, options = { weekday: 'short', day: 'numeric', month: 'short' }) {
    return iso ? new Date(iso).toLocaleDateString([], options) : '—';
}

/** "Just now", "5 min ago", "3 h ago", "2 d ago", or the date. */
export function formatRelative(iso) {
    if (!iso) return 'Never';
    const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes} min ago`;
    if (minutes < 60 * 24) return `${Math.round(minutes / 60)} h ago`;
    if (minutes < 60 * 24 * 7) return `${Math.round(minutes / 60 / 24)} d ago`;

    return formatDate(iso);
}

export function greeting(date = new Date()) {
    const hour = date.getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';

    return 'Good evening';
}

export const firstName = (name = '') => name.trim().split(/\s+/)[0] ?? '';

export const initials = (name = '') =>
    name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('');
