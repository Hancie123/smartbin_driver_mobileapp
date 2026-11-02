import MapWebView from './MapWebView';
import { mapHtml } from './mapHtml';

/**
 * The round on the map: the truck as an arrow pointing the way it drives, numbered stops
 * shaded by fill, the planned line between them, and the next stop highlighted. Updates in
 * place, so the view does not jump while driving unless `follow` is on.
 */
export default function RouteMap({ truck, stops, nextStopId, follow = true, road = null, style }) {
    return <MapWebView html={HTML} data={{ truck, stops, nextStopId, follow, road }} style={style} />;
}

const HTML = mapHtml(`
  var layer = L.layerGroup().addTo(map);
  var truckMarker = null;
  var fitted = false;

  window.update = function (data) {
    layer.clearLayers();
    var points = [];

    if (data.truck) points.push([data.truck.latitude, data.truck.longitude]);

    (data.stops || []).forEach(function (stop) {
      if (stop.latitude == null || stop.longitude == null) return;
      var next = stop.id === data.nextStopId;
      points.push([stop.latitude, stop.longitude]);
      L.marker([stop.latitude, stop.longitude], { zIndexOffset: next ? 500 : 0, icon: stopIcon(stop, next) }).addTo(layer);
    });

    // Real roads when the server has OSRM; straight dashes between stops otherwise.
    // Black with a white casing, so the line reads on any part of the colour map.
    if (data.road && data.road.length > 1) {
      L.polyline(data.road, { color: '#fff', weight: 9, opacity: 0.9 }).addTo(layer);
      L.polyline(data.road, { color: '#000', weight: 5 }).addTo(layer);
    } else if (points.length > 1) {
      L.polyline(points, { color: '#fff', weight: 7, opacity: 0.8 }).addTo(layer);
      L.polyline(points, { color: '#000', weight: 3, dashArray: '8 8' }).addTo(layer);
    }

    if (data.truck) {
      var at = [data.truck.latitude, data.truck.longitude];
      if (!truckMarker) truckMarker = L.marker(at, { zIndexOffset: 1000 }).addTo(map);
      truckMarker.setLatLng(at).setIcon(truckIcon(data.truck.heading));
    }

    if (data.follow && data.truck) {
      map.setView([data.truck.latitude, data.truck.longitude], Math.max(map.getZoom(), 15), { animate: true });
    } else if (!fitted && points.length) {
      map.fitBounds(points, { padding: [40, 40], maxZoom: 16 });
      fitted = true;
    }
  };

  window.ReactNativeWebView.postMessage('ready');
`);
