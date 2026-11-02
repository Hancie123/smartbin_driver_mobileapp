/**
 * Labels for the pre-shift vehicle check, the end-of-shift log and incidents. The `value`s are
 * what the server stores.
 */
export const CHECKLIST_ITEMS = [
    { value: 'tyres', label: 'Tyres', hint: 'Pressure, tread, no cuts or bulges', icon: 'tyre' },
    { value: 'lights', label: 'Lights', hint: 'Headlights, indicators, brake and beacon lights', icon: 'lights' },
    { value: 'hydraulics', label: 'Hydraulics', hint: 'Lift arms and compactor work, no leaks', icon: 'hydraulics' },
];

export const FUEL_LEVELS = [
    { value: 'empty', label: 'E' },
    { value: 'quarter', label: '¼' },
    { value: 'half', label: '½' },
    { value: 'three_quarters', label: '¾' },
    { value: 'full', label: 'F' },
];

export const fuelLevelLabel = (value) => ({ empty: 'Empty', quarter: '¼ tank', half: '½ tank', three_quarters: '¾ tank', full: 'Full' })[value] ?? '—';

// SOS is sent straight from the SOS button; these are reported from the incident screen.
export const INCIDENT_KINDS = [
    { value: 'accident', label: 'Accident', icon: 'accident' },
    { value: 'breakdown', label: 'Breakdown', icon: 'damaged' },
    { value: 'injury', label: 'Injury', icon: 'medical' },
    { value: 'road_blocked', label: 'Road blocked', icon: 'blocked' },
    { value: 'threat', label: 'Threat / abuse', icon: 'shield' },
    { value: 'other', label: 'Other', icon: 'info' },
];
