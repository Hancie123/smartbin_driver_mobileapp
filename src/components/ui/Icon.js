import { SymbolView } from 'expo-symbols';
import { colors } from '@/theme';

/**
 * App icon names → SF Symbols (iOS) and Material Symbols (Android). Screens use these names so
 * a glyph can be swapped in one place.
 */
const ICONS = {
    home: { ios: 'house.fill', android: 'home' },
    route: { ios: 'map.fill', android: 'route' },
    bins: { ios: 'trash.fill', android: 'delete' },
    activity: { ios: 'clock.arrow.circlepath', android: 'history' },
    profile: { ios: 'person.crop.circle.fill', android: 'account_circle' },
    truck: { ios: 'truck.box.fill', android: 'local_shipping' },
    email: { ios: 'envelope.fill', android: 'mail' },
    lock: { ios: 'lock.fill', android: 'lock' },
    eye: { ios: 'eye', android: 'visibility' },
    eyeOff: { ios: 'eye.slash', android: 'visibility_off' },
    logout: { ios: 'rectangle.portrait.and.arrow.right', android: 'logout' },
    search: { ios: 'magnifyingglass', android: 'search' },
    warning: { ios: 'exclamationmark.triangle.fill', android: 'warning' },
    check: { ios: 'checkmark.circle.fill', android: 'check_circle' },
    clock: { ios: 'clock.fill', android: 'schedule' },
    distance: { ios: 'point.topleft.down.to.point.bottomright.curvepath', android: 'distance' },
    location: { ios: 'location.fill', android: 'my_location' },
    navigate: { ios: 'location.north.fill', android: 'near_me' },
    camera: { ios: 'camera.fill', android: 'photo_camera' },
    chevron: { ios: 'chevron.right', android: 'chevron_right' },
    battery: { ios: 'battery.75', android: 'battery_full' },
    offline: { ios: 'wifi.slash', android: 'wifi_off' },
    bell: { ios: 'bell.fill', android: 'notifications' },
    phone: { ios: 'phone.fill', android: 'phone' },
    shield: { ios: 'shield.fill', android: 'shield' },
    chart: { ios: 'chart.bar.fill', android: 'bar_chart' },
    flag: { ios: 'flag.fill', android: 'flag' },
    play: { ios: 'play.fill', android: 'play_arrow' },
    stop: { ios: 'stop.fill', android: 'stop_circle' },
    info: { ios: 'info.circle.fill', android: 'info' },
    verified: { ios: 'checkmark.seal.fill', android: 'verified' },
    zone: { ios: 'mappin.and.ellipse', android: 'location_on' },
    server: { ios: 'server.rack', android: 'dns' },
    report: { ios: 'exclamationmark.bubble.fill', android: 'report' },
    overflow: { ios: 'arrow.up.bin.fill', android: 'delete_sweep' },
    damaged: { ios: 'hammer.fill', android: 'build' },
    blocked: { ios: 'nosign', android: 'block' },
    thermometer: { ios: 'thermometer.medium', android: 'thermostat' },
    odour: { ios: 'aqi.medium', android: 'air' },
    tilt: { ios: 'arrow.triangle.2.circlepath', android: 'screen_rotation' },
    leaf: { ios: 'leaf.fill', android: 'eco' },
    edit: { ios: 'pencil', android: 'edit' },
    close: { ios: 'xmark', android: 'close' },
    refresh: { ios: 'arrow.clockwise', android: 'refresh' },
    target: { ios: 'scope', android: 'gps_fixed' },
    pause: { ios: 'pause.fill', android: 'pause' },
    coffee: { ios: 'cup.and.saucer.fill', android: 'local_cafe' },
    checklist: { ios: 'checklist', android: 'checklist' },
    tyre: { ios: 'circle.circle', android: 'tire_repair' },
    lights: { ios: 'headlight.high.beam.fill', android: 'highlight' },
    hydraulics: { ios: 'gauge.with.dots.needle.67percent', android: 'settings_input_component' },
    fuel: { ios: 'fuelpump.fill', android: 'local_gas_station' },
    odometer: { ios: 'gauge.with.needle.fill', android: 'speed' },
    send: { ios: 'paperplane.fill', android: 'send' },
    sos: { ios: 'sos', android: 'sos' },
    accident: { ios: 'car.side.rear.and.collision.and.car.side.front', android: 'car_crash' },
    medical: { ios: 'cross.case.fill', android: 'medical_services' },
    share: { ios: 'square.and.arrow.up', android: 'share' },
    image: { ios: 'photo.fill', android: 'image' },
    pdf: { ios: 'doc.richtext.fill', android: 'picture_as_pdf' },
};

export default function Icon({ name, size = 22, color = colors.ink, style }) {
    const symbol = ICONS[name] ?? ICONS.info;

    return <SymbolView name={symbol} size={size} tintColor={color} style={style} />;
}
