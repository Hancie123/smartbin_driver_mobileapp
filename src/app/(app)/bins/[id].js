import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import FillBar from '@/components/bins/FillBar';
import { Badge, Button, Card, ErrorBanner, IconBubble, LoadingState } from '@/components/ui';
import { FILL_LEVELS, ODOUR_LEVELS, WASTE_TYPES } from '@/constants/bins';
import { useRequest } from '@/hooks/useRequest';
import { formatRelative } from '@/lib/format';
import { navigateWithGoogleMaps } from '@/lib/maps';
import { driverApi } from '@/services/driverApi';
import { colors, radius, spacing, typography } from '@/theme';

export default function BinDetailsScreen() {
    const router = useRouter();
    const { id } = useLocalSearchParams();
    const [collecting, setCollecting] = useState(false);
    const fetchBin = useCallback(() => driverApi.bin(id).then((response) => response.data), [id]);
    const { data: bin, error, loading, refreshing, refresh, reload } = useRequest(fetchBin);

    if (loading && !bin) return <LoadingState />;
    if (!bin)
        return (
            <View style={{ padding: spacing.lg }}>
                <ErrorBanner message={error} onRetry={reload} />
            </View>
        );

    const level = FILL_LEVELS[bin.fill_level];
    const odour = ODOUR_LEVELS[bin.odour_level];

    const collect = () =>
        Alert.alert(`Mark ${bin.name} emptied?`, undefined, [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Emptied',
                onPress: async () => {
                    setCollecting(true);
                    try {
                        const result = await driverApi.collect(bin.id);
                        Alert.alert(result.verified === false ? 'Flagged for review' : 'Marked emptied', result.verified === false ? result.message : undefined);
                        await reload();
                    } catch (e) {
                        Alert.alert('Not saved', e.message);
                    } finally {
                        setCollecting(false);
                    }
                },
            },
        ]);

    return (
        <ScrollView style={styles.page} contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.brand} colors={[colors.onBrand]} progressBackgroundColor={colors.brand} />}>
            <Stack.Screen options={{ title: bin.name }} />
            <ErrorBanner message={error} onRetry={reload} />

            <Card style={{ gap: spacing.md }}>
                <View style={styles.titleRow}>
                    <View style={{ flex: 1, gap: 2 }}>
                        <Text style={typography.title}>{bin.name}</Text>
                        <Text style={typography.caption}>{[bin.code, bin.zone].filter(Boolean).join(' · ')}</Text>
                    </View>
                    {level && <Badge label={level.label} tone={level.tone} dot />}
                </View>
                {bin.fill_percent !== null && bin.fill_percent !== undefined ? (
                    <>
                        <View>
                            <Text style={styles.percent}>{bin.fill_percent}%</Text>
                            <Text style={typography.caption}>full{bin.full_at ? ` · full around ${new Date(bin.full_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}</Text>
                        </View>
                        <FillBar percent={bin.fill_percent} level={bin.fill_level} height={12} showLabel={false} />
                    </>
                ) : (
                    <View style={styles.noReading}>
                        <IconBubble name="offline" tone="neutral" size={36} />
                        <View style={{ flex: 1 }}>
                            <Text style={typography.heading}>No fill reading yet</Text>
                            <Text style={typography.caption}>The sensor hasn’t reported how full this bin is.</Text>
                        </View>
                    </View>
                )}
                {bin.address ? <Text style={typography.body}>{bin.address}</Text> : null}
            </Card>

            <View style={styles.grid}>
                <Metric icon="leaf" tone="brand" label="Waste type" value={WASTE_TYPES[bin.waste_type] ?? bin.waste_type ?? '—'} />
                <Metric icon="odour" tone={odour?.tone ?? 'neutral'} label="Odour" value={odour?.label ?? '—'} />
                <Metric icon="thermometer" tone="info" label="Temperature" value={bin.temperature !== null && bin.temperature !== undefined ? `${Math.round(bin.temperature)}°C` : '—'} />
                <Metric icon="battery" tone={bin.battery !== null && bin.battery < 20 ? 'critical' : 'good'} label="Battery" value={bin.battery !== null && bin.battery !== undefined ? `${bin.battery}%` : '—'} />
                <Metric icon="offline" tone={bin.online === false ? 'critical' : 'good'} label="Sensor" value={bin.online === false ? 'Offline' : `Seen ${formatRelative(bin.last_seen_at).toLowerCase()}`} />
                <Metric icon="check" tone="good" label="Last emptied" value={formatRelative(bin.last_emptied_at)} />
            </View>

            {bin.tilted && (
                <Card style={styles.warning}>
                    <IconBubble name="tilt" tone="warning" size={36} />
                    <Text style={[typography.body, { flex: 1 }]}>The sensor reports this bin is tilted or knocked over.</Text>
                </Card>
            )}

            <View style={{ gap: spacing.sm }}>
                {bin.latitude != null && bin.longitude != null ? (
                    <Button title="Start navigation" icon="navigate" onPress={() => navigateWithGoogleMaps(bin)} />
                ) : (
                    <Text style={[typography.caption, { textAlign: 'center' }]}>This bin has no GPS position yet, so it can’t be navigated to.</Text>
                )}
                <Button title="Mark emptied" icon="check" variant="dark" onPress={collect} loading={collecting} />
                <Button title="Report a problem" icon="report" variant="secondary" onPress={() => router.push({ pathname: '/report', params: { binId: String(bin.id), name: bin.name } })} />
            </View>
        </ScrollView>
    );
}

function Metric({ icon, tone, label, value }) {
    return (
        <Card style={styles.metric}>
            <IconBubble name={icon} tone={tone} size={32} />
            <Text style={typography.caption}>{label}</Text>
            <Text style={styles.metricValue} numberOfLines={1}>
                {value}
            </Text>
        </Card>
    );
}

const styles = StyleSheet.create({
    page: { flex: 1, backgroundColor: colors.page },
    content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl },
    titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
    percent: { fontSize: 40, fontWeight: '800', color: colors.ink, letterSpacing: -1 },
    noReading: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surfaceAlt },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    metric: { width: '48.5%', gap: 6, padding: spacing.md },
    metricValue: { fontSize: 15, fontWeight: '700', color: colors.ink },
    warning: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.warningSoft },
    row: { flexDirection: 'row', gap: spacing.sm },
});
