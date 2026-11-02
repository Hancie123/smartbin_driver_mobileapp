import MapWebView from './MapWebView';
import { mapHtml } from './mapHtml';

/**
 * Turn-by-turn map to one bin: the route still to drive as a bold line, the part already
 * driven faded, the truck arrow, and the bin as the destination. While `follow` is on the map
 * stays zoomed in on the truck; otherwise it shows the whole route once. `theme="dark"` is the
 * night map: dark streets with a white route line.
 *
 * @param {{ truck: object|null, destination: {latitude: number, longitude: number}, geometry: [number, number][], passedIndex: number, follow: boolean, theme?: 'light'|'dark' }} props
 */
export default function NavigationMap({ truck, destination, geometry, passedIndex = 0, follow = true, theme = 'light', style }) {
    return <MapWebView html={HTML} data={{ truck, destination, geometry, passedIndex, follow }} theme={theme} style={style} />;
}

const HTML = mapHtml(`
  var layer = L.layerGroup().addTo(map);
  var truckMarker = null;
  var binMarker = null;
  var overview = false;
  var last = null;
  redraw = function () { if (last) window.update(last); };

  window.update = function (data) {
    last = data;
    layer.clearLayers();
    var line = data.geometry || [];
    var cut = Math.min(Math.max(data.passedIndex || 0, 0), Math.max(line.length - 1, 0));

    if (line.length > 1) {
      // A dark line with a white casing by day; inverted at night so it reads on dark streets.
      var casing = dark ? '#000' : '#fff';
      var stroke = dark ? '#fff' : '#000';
      if (cut > 0) L.polyline(line.slice(0, cut + 1), { color: dark ? '#525252' : '#737373', weight: 6, opacity: 0.7 }).addTo(layer);
      L.polyline(line.slice(cut), { color: casing, weight: 12, opacity: 0.95 }).addTo(layer);
      L.polyline(line.slice(cut), { color: stroke, weight: 7 }).addTo(layer);
    }

    if (data.destination) {
      var end = [data.destination.latitude, data.destination.longitude];
      if (!binMarker) {
        binMarker = L.marker(end, { zIndexOffset: 500, icon: L.divIcon({ className: '', iconSize: [40, 40], iconAnchor: [20, 20],
          html: '<div class="bin"><svg viewBox="0 0 24 24" width="20" height="20"><path fill="#000" d="M9 3h6l1 2h4v2H4V5h4l1-2zm-3 6h12l-1 12H7L6 9z"/></svg></div>' }) }).addTo(map);
      }
      binMarker.setLatLng(end);
    }

    if (data.truck) {
      var at = [data.truck.latitude, data.truck.longitude];
      if (!truckMarker) truckMarker = L.marker(at, { zIndexOffset: 1000 }).addTo(map);
      truckMarker.setLatLng(at).setIcon(truckIcon(data.truck.heading, 44));
    }

    if (data.follow && data.truck) {
      overview = false;
      map.setView([data.truck.latitude, data.truck.longitude], Math.max(map.getZoom(), 17), { animate: true });
    } else if (!overview) {
      var points = line.length ? line.slice() : [];
      if (data.truck) points.push([data.truck.latitude, data.truck.longitude]);
      if (data.destination) points.push([data.destination.latitude, data.destination.longitude]);
      if (points.length) map.fitBounds(points, { padding: [60, 60], maxZoom: 17 });
      overview = true;
    }
  };

  window.ReactNativeWebView.postMessage('ready');
`);
