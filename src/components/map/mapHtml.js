/**
 * The page behind every map in the app: full-colour OpenStreetMap tiles in Leaflet (no API key
 * needed) so streets and landmarks are easy to read, with black-and-white markers and lines
 * that stand out on top of them. `window.setTheme('dark')` darkens the same free tiles with a
 * CSS filter for night driving (no tile service or key needed), and sets `dark` so the script
 * can draw lines that stand out on them. `script`
 * defines what the map draws and calls `ReactNativeWebView.postMessage('ready')` once it can
 * take updates.
 */
export function mapHtml(script) {
    return `<!doctype html>
<html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>
  html, body, #map { margin: 0; height: 100%; background: #000; }
  .leaflet-control-attribution { font-size: 9px; }
  /* Night map: invert the light tiles, then turn the hues back so water stays blue and parks green. */
  .night-tiles { filter: invert(1) hue-rotate(180deg) brightness(0.85) contrast(0.9) saturate(0.6); }
  .stop { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 13px; font: 700 12px system-ui; border: 2px solid #000; box-shadow: 0 0 0 1.5px #fff; }
  .next { width: 34px; height: 34px; border-radius: 17px; font-size: 14px; }
  .bin { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 20px; background: #fff; border: 3px solid #000; box-shadow: 0 0 0 2px #fff; }
</style>
</head><body><div id="map"></div>
<script>
  var map = L.map('map', { zoomControl: false }).setView([20, 0], 2);
  var osm = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
  var tiles = {
    light: L.tileLayer(osm, { maxZoom: 19, attribution: '&copy; OpenStreetMap' }),
    dark: L.tileLayer(osm, { maxZoom: 19, attribution: '&copy; OpenStreetMap', className: 'night-tiles' }),
  };
  var dark = false;
  tiles.light.addTo(map);

  // Scripts that colour lines by theme call redraw() from here after a switch.
  var redraw = function () {};
  window.setTheme = function (theme) {
    var next = theme === 'dark';
    if (next === dark) return;
    map.removeLayer(tiles[dark ? 'dark' : 'light']);
    dark = next;
    tiles[dark ? 'dark' : 'light'].addTo(map);
    redraw();
  };
  var shades = { full: ['#fff', '#000'], nearly_full: ['#a3a3a3', '#000'], ok: ['#5c5c5c', '#fff'] };

  function truckIcon(heading, size) {
    size = size || 36;
    var arrow = heading === null || heading === undefined
      ? '<circle cx="12" cy="12" r="4" fill="#000"/>'
      : '<path d="M12 4l6 14-6-3.5L6 18z" fill="#000" transform="rotate(' + heading + ' 12 12)"/>';
    return L.divIcon({ className: '', iconSize: [size, size], iconAnchor: [size / 2, size / 2],
      html: '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '"><circle cx="12" cy="12" r="11" fill="#fff" stroke="#000" stroke-width="1.5"/>' + arrow + '</svg>' });
  }

  function stopIcon(stop, next) {
    var shade = shades[stop.fill_level] || ['#404040', '#fff'];
    return L.divIcon({ className: '', iconSize: next ? [34, 34] : [26, 26], iconAnchor: next ? [17, 17] : [13, 13],
      html: '<div class="stop' + (next ? ' next' : '') + '" style="background:' + shade[0] + ';color:' + shade[1] + '">' + (stop.stop || '') + '</div>' });
  }

  ${script}
</script></body></html>`;
}
