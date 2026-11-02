import { CHECKLIST_ITEMS, fuelLevelLabel } from '@/constants/shift';
import { formatDate, formatDistance, formatDuration, formatTime } from '@/lib/format';

/**
 * The end-of-shift summary as display rows, shared by the summary screen and the PDF so both
 * show the same figures. Fields the server doesn't send come out as "—".
 */
export function shiftFigures(shift) {
    const breakSeconds = shift.break_seconds ?? 0;
    const odometerDriven = shift.odometer_start_km !== null && shift.odometer_start_km !== undefined && shift.odometer_km !== null && shift.odometer_km !== undefined ? shift.odometer_km - shift.odometer_start_km : null;

    return {
        metrics: [
            { label: 'On shift', value: formatDuration(shift.duration_seconds) },
            { label: 'Breaks', value: shift.breaks_count ? `${formatDuration(breakSeconds)} · ${shift.breaks_count}×` : formatDuration(breakSeconds) },
            { label: 'Driven (GPS)', value: formatDistance(shift.distance_metres) },
            { label: 'Planned', value: formatDistance(shift.planned_metres) },
            { label: 'Bins emptied', value: String(shift.bins_emptied ?? 0) },
            { label: 'Reports', value: String(shift.reports_count ?? 0) },
        ],
        vehicle: [
            { label: 'Odometer', value: shift.odometer_km !== null && shift.odometer_km !== undefined ? `${shift.odometer_km} km` : '—' },
            { label: 'Odometer distance', value: odometerDriven !== null ? `${odometerDriven.toFixed(1)} km` : '—' },
            { label: 'Fuel gauge', value: fuelLevelLabel(shift.fuel_level) },
            { label: 'Fuel added', value: shift.fuel_litres ? `${shift.fuel_litres} L` : 'None' },
        ],
        checklist: (shift.checklist ?? []).map((entry) => ({
            label: CHECKLIST_ITEMS.find((item) => item.value === entry.item)?.label ?? entry.item,
            ok: entry.ok,
            note: entry.note,
        })),
    };
}

export const shiftTitle = (shift) => formatDate(shift.started_at, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export const shiftHours = (shift) => `${formatTime(shift.started_at)} – ${shift.ended_at ? formatTime(shift.ended_at) : 'now'}`;

const escape = (text) => String(text ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/**
 * The summary as a printable A4 page for expo-print. Black on white so it prints cleanly.
 */
export function shiftReportHtml(shift, driver) {
    const { metrics, vehicle, checklist } = shiftFigures(shift);
    const cell = ({ label, value }) => `<div class="cell"><div class="value">${escape(value)}</div><div class="label">${escape(label)}</div></div>`;
    const truck = shift.truck ?? driver?.truck;

    return `<!doctype html>
<html><head><meta charset="utf-8">
<style>
  @page { size: A4; margin: 18mm; }
  body { font-family: -apple-system, Roboto, Helvetica, Arial, sans-serif; color: #000; margin: 0; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  h2 { font-size: 12px; text-transform: uppercase; letter-spacing: 1px; color: #555; margin: 26px 0 8px; }
  .muted { color: #555; font-size: 13px; }
  .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .grid.two { grid-template-columns: repeat(2, 1fr); }
  .cell { border: 1px solid #ccc; border-radius: 8px; padding: 10px 12px; }
  .value { font-size: 18px; font-weight: 800; }
  .label { font-size: 11px; color: #555; text-transform: uppercase; letter-spacing: 0.5px; margin-top: 2px; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  td { padding: 8px 4px; border-bottom: 1px solid #ddd; vertical-align: top; }
  .status { font-weight: 700; text-align: right; white-space: nowrap; }
  .problem { background: #000; color: #fff; padding: 2px 8px; border-radius: 10px; }
  .note { border-left: 3px solid #000; padding: 6px 10px; font-size: 13px; white-space: pre-wrap; }
  footer { margin-top: 30px; font-size: 11px; color: #777; }
</style></head><body>
  <h1>Shift summary</h1>
  <div class="muted">${escape(shiftTitle(shift))} · ${escape(shiftHours(shift))}</div>
  <div class="muted">${escape(driver?.name ?? '')}${truck ? ` · ${escape(truck.name)} (${escape(truck.plate)})` : ''}</div>

  <h2>Shift</h2>
  <div class="grid">${metrics.map(cell).join('')}</div>

  <h2>Vehicle</h2>
  <div class="grid two">${vehicle.map(cell).join('')}</div>

  <h2>Pre-shift check</h2>
  ${
      checklist.length
          ? `<table>${checklist
                .map((entry) => `<tr><td><strong>${escape(entry.label)}</strong>${entry.note ? `<br><span class="muted">${escape(entry.note)}</span>` : ''}</td><td class="status">${entry.ok ? 'OK' : '<span class="problem">Problem</span>'}</td></tr>`)
                .join('')}</table>`
          : '<div class="muted">No vehicle check recorded.</div>'
  }

  ${shift.end_note ? `<h2>Handover notes</h2><div class="note">${escape(shift.end_note)}</div>` : ''}

  <footer>Smart Bin · shift #${escape(shift.id)} · generated ${escape(new Date().toLocaleString())}</footer>
</body></html>`;
}
