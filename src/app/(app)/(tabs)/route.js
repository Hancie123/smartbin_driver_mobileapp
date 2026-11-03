import * as Location from 'expo-location';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Alert, FlatList, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import FillBar from '@/components/bins/FillBar';
import StopNumber from '@/components/bins/StopNumber';
import RouteMap from '@/components/map/RouteMap';
import { Badge, Button, Card, EmptyState, ErrorBanner, Icon, LoadingState } from '@/components/ui';
import { WASTE_TYPES } from '@/constants/bins';
import { ARRIVED_METRES } from '@/constants/navigation';
import { useSession } from '@/hooks/useSession';
import { formatDistance, formatEta } from '@/lib/format';
import { metresBetween } from '@/lib/geo';
import { navigateWithGoogleMaps } from '@/lib/maps';
import { driverApi } from '@/services/driverApi';
import { colors, radius, shadow, spacing, typography } from '@/theme';

// Re-plan the round from the truck's position this often while the screen is open.
const REPLAN_MS = 60000;

/**
 * The live round: the truck moving on the map, the next bin with one-tap turn-by-turn in
 * Google Maps or Waze, and "Emptied" to tick it off. The round is re-planned from where the
 * truck is after every stop and every minute while the tab is open.
 */
export default function RouteScreen() {
    const router = useRouter();
    const { driver } = useSession();
    const [position, setPosition] = useState(null);
    const [round, setRound] = useState(null);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [collecting, setCollecting] = useState(null);
    const [follow, setFollow] = useState(true);
    const positionRef = useRef(null);
    const latest = useRef(0);

    // Only the newest request may update the round, so a slow older plan can't bring back an emptied bin.
    const load = useCallback(async () => {
        const call = ++latest.current;
        try {
            const result = await driverApi.round(positionRef.current);
            if (call === latest.current) {
                setRound(result);
                setError(null);
            }
        } catch (e) {
            if (call === latest.current) setError(e.message);
        } finally {
            if (call === latest.current) setLoading(false);
        }
    }, []);

    const refresh = useCallback(async () => {
        setRefreshing(true);
        await load();
        setRefreshing(false);
    }, [load]);

    // GPS for the map only while the tab is visible; background tracking for dispatch runs separately.
    useFocusEffect(
        useCallback(() => {
            let subscription;
            let cancelled = false;
            let planned = false;

            (async () => {
                const { granted } = await Location.getForegroundPermissionsAsync();
                if (!granted || cancelled) return load();

                subscription = await Location.watchPositionAsync({ accuracy: Location.Accuracy.BestForNavigation, distanceInterval: 5, timeInterval: 2000 }, ({ coords }) => {
                    const next = { latitude: coords.latitude, longitude: coords.longitude, heading: coords.heading >= 0 ? coords.heading : null, speed: coords.speed };
                    positionRef.current = next;
                    setPosition(next);

                    // Plan from the first fix rather than the depot.
                    if (!planned) {
                        planned = true;
                        load();
                    }
                });
                if (cancelled) subscription.remove();
            })();

            const timer = setInterval(load, REPLAN_MS);

            return () => {
                cancelled = true;
                subscription?.remove();
                clearInterval(timer);
            };
        }, [load]),
    );

    const next = round?.next_stop ?? null;
    const toNext = next && position && next.latitude != null && next.longitude != null ? metresBetween(position, next) : null;
    const arrived = toNext !== null && toNext <= ARRIVED_METRES;
    const stops = round?.stops ?? [];

    const navigate = (stop) => {
        if (stop.latitude == null || stop.longitude == null) return Alert.alert('No location', 'This bin has no GPS position yet.');
        navigateWithGoogleMaps(stop);
    };

    const collect = (stop) =>
        Alert.alert(`Mark ${stop.name} emptied?`, 'It is removed from your round and logged against your shift.', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Emptied',
                onPress: async () => {
                    setCollecting(stop.id);
                    try {
                        const result = await driverApi.collect(stop.id);
                        if (result.verified === false) Alert.alert('Flagged for review', result.message);
                        await load();
                    } catch (e) {
                        Alert.alert('Not saved', e.message);
                    } finally {
                        setCollecting(null);
                    }
                },
            },
        ]);

    const report = (stop) => router.push({ pathname: '/report', params: { binId: String(stop.id), name: stop.name } });

    if (loading && !round) return <LoadingState label="Planning your route…" />;

    return (
        <View style={styles.page}>
            <View style={styles.mapWrap}>
                <RouteMap truck={position} stops={stops} nextStopId={next?.id} follow={follow} road={round?.road?.geometry ?? null} />
                <SafeAreaView edges={['top']} style={styles.mapOverlay} pointerEvents="box-none">
                    <View style={styles.summary}>
                        <Icon name="route" size={18} color={colors.brand} />
                        <Text style={styles.summaryText} numberOfLines={1}>
                            {stops.length ? `${stops.length} stop${stops.length === 1 ? '' : 's'} · ${formatDistance(round.road?.metres ?? round.total_metres)}` : 'No stops'}
                            {round?.road ? ` · ${formatEta(round.road.seconds)}` : ''}
                        </Text>
                    </View>
                    <Pressable onPress={() => setFollow((f) => !f)} style={[styles.follow, follow && styles.followActive]} accessibilityLabel="Follow truck">
                        <Icon name="target" size={20} color={follow ? colors.onBrand : colors.ink} />
                    </Pressable>
                </SafeAreaView>
            </View>

            <FlatList
                data={stops.slice(1)}
                keyExtractor={(stop) => String(stop.id)}
                onRefresh={refresh}
                refreshing={refreshing}
                contentContainerStyle={styles.list}
                ListHeaderComponent={
                    <View style={{ gap: spacing.md }}>
                        <ErrorBanner message={error} onRetry={load} />
                        {!driver?.active_shift && (
                            <View style={styles.preview}>
                                <Icon name="info" size={16} color={colors.info} />
                                <Text style={styles.previewText}>Preview only. Start your shift on Home to share your location.</Text>
                            </View>
                        )}
                        {next ? (
                            <NextStop stop={next} distance={toNext} arrived={arrived} collecting={collecting === next.id} onNavigate={navigate} onCollect={collect} onReport={report} />
                        ) : (
                            <Card>
                                <EmptyState
                                    compact
                                    icon="check"
                                    title="All clear"
                                    message={`${round?.emptied_today?.length ? `${round.emptied_today.length} emptied today. ` : ''}No bins need emptying right now. Pull to check again.`}
                                />
                            </Card>
                        )}
                        {stops.length > 1 && (
                            <View style={styles.upNext}>
                                <Text style={typography.overline}>Then {stops.length - 1} more</Text>
                                {round.maps_links?.length ? (
                                    <Text style={styles.link} onPress={() => Linking.openURL(round.maps_links[0])}>
                                        Whole route in Maps
                                    </Text>
                                ) : null}
                            </View>
                        )}
                    </View>
                }
                renderItem={({ item }) => (
                    <Card style={styles.stopRow} padded={false} onPress={() => router.push({ pathname: '/bins/[id]', params: { id: String(item.id) } })}>
                        <StopNumber stop={item} />
                        <View style={{ flex: 1, gap: 4 }}>
                            <Text style={styles.stopName} numberOfLines={1}>
                                {item.name}
                            </Text>
                            <Text style={typography.caption} numberOfLines={1}>
                                {formatDistance(item.road_leg_metres ?? item.leg_metres)} from previous
                                {item.eta_seconds ? ` · in ${formatEta(item.eta_seconds)}` : ''}
                            </Text>
                            <FillBar percent={item.fill_percent} level={item.fill_level} height={5} />
                        </View>
                        <Pressable onPress={() => collect(item)} hitSlop={8} style={styles.quickCollect} accessibilityLabel={`Mark ${item.name} emptied`}>
                            <Icon name="check" size={22} color={collecting === item.id ? colors.subtle : colors.good} />
                        </Pressable>
                    </Card>
                )}
                ListFooterComponent={round?.unlocated?.length ? <Text style={[typography.caption, { textAlign: 'center' }]}>{round.unlocated.length} bin(s) have no GPS position and are not on the map.</Text> : null}
            />
        </View>
    );
}

function NextStop({ stop, distance, arrived, collecting, onNavigate, onCollect, onReport }) {
    const away = distance !== null ? formatDistance(distance) : formatDistance(stop.road_leg_metres ?? stop.leg_metres);

    return (
        <Card style={[styles.next, arrived && styles.nextArrived]}>
            <View style={styles.nextHeader}>
                <Badge label={arrived ? 'You have arrived' : `Next stop · ${away}${stop.road_leg_seconds ? ` · ${formatEta(stop.road_leg_seconds)}` : ''}`} tone={arrived ? 'good' : 'brand'} icon={arrived ? 'check' : 'navigate'} />
                {stop.visited && <Badge label="Stopped here" tone="good" />}
            </View>

            <View style={styles.nextBody}>
                <StopNumber stop={stop} size={40} />
                <View style={{ flex: 1, gap: 2 }}>
                    <Text style={typography.title} numberOfLines={1}>
                        {stop.name}
                    </Text>
                    <Text style={typography.caption} numberOfLines={2}>
                        {[stop.address, WASTE_TYPES[stop.waste_type] ?? stop.waste_type].filter(Boolean).join(' · ')}
                    </Text>
                </View>
            </View>

            <FillBar percent={stop.fill_percent} level={stop.fill_level} />

            {arrived ? (
                <Button title="Mark emptied" icon="check" variant="success" onPress={() => onCollect(stop)} loading={collecting} />
            ) : (
                <View style={styles.nextActions}>
                    <Button title="Navigate" icon="navigate" onPress={() => onNavigate(stop)} style={{ flex: 1 }} />
                    <Button title="Emptied" variant="secondary" onPress={() => onCollect(stop)} loading={collecting} />
                </View>
            )}

            <Pressable onPress={() => onReport(stop)} style={styles.reportLink} hitSlop={6}>
                <Icon name="report" size={15} color={colors.muted} />
                <Text style={typography.caption}>Report a problem with this bin</Text>
            </Pressable>
        </Card>
    );
}

const styles = StyleSheet.create({
    page: { flex: 1, backgroundColor: colors.page },
    mapWrap: { height: '42%' },
    mapOverlay: { position: 'absolute', left: 0, right: 0, top: 0, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md },
    summary: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.surface, borderRadius: radius.pill, paddingHorizontal: 14, height: 42, ...shadow },
    summaryText: { flex: 1, fontWeight: '700', color: colors.ink, fontSize: 13 },
    follow: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', ...shadow },
    followActive: { backgroundColor: colors.brand },
    list: { padding: spacing.md, gap: spacing.sm, paddingBottom: spacing.xxl },
    preview: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.infoSoft },
    previewText: { flex: 1, color: colors.info, fontSize: 13, fontWeight: '500' },
    next: { gap: spacing.md, borderWidth: 1 },
    nextArrived: { borderColor: colors.good, borderWidth: 2 },
    nextHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, flexWrap: 'wrap' },
    nextBody: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    nextActions: { flexDirection: 'row', gap: spacing.sm },
    reportLink: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
    upNext: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.sm },
    link: { color: colors.brand, fontWeight: '700', fontSize: 13 },
    stopRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md },
    stopName: { fontSize: 15, fontWeight: '600', color: colors.ink },
    quickCollect: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.goodSoft, alignItems: 'center', justifyContent: 'center' },
});
