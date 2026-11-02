/**
 * How the server's bin values are shown in the app.
 */
export const FILL_LEVELS = {
    full: { label: 'Full', tone: 'critical' },
    nearly_full: { label: 'Nearly full', tone: 'warning' },
    ok: { label: 'OK', tone: 'good' },
};

export const ODOUR_LEVELS = {
    fresh: { label: 'Fresh', tone: 'good' },
    moderate: { label: 'Moderate', tone: 'warning' },
    strong: { label: 'Strong', tone: 'critical' },
};

export const WASTE_TYPES = {
    general: 'General',
    recycling: 'Recycling',
    organic: 'Organic',
    glass: 'Glass',
};

export const REPORT_KINDS = [
    { value: 'overflowing', label: 'Overflowing', icon: 'overflow' },
    { value: 'damaged', label: 'Damaged', icon: 'damaged' },
    { value: 'blocked', label: 'Blocked', icon: 'blocked' },
    { value: 'other', label: 'Other', icon: 'info' },
];

export const reportKindLabel = (kind) => REPORT_KINDS.find((option) => option.value === kind)?.label ?? kind;
