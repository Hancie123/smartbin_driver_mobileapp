import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import CollectionItem from '@/components/activity/CollectionItem';
import SosButton from '@/components/safety/SosButton';
import ActivityChart from '@/components/dashboard/ActivityChart';
import ShiftCard from '@/components/dashboard/ShiftCard';
import StatTile from '@/components/dashboard/StatTile';
import ZoneSummary from '@/components/dashboard/ZoneSummary';
import { Avatar, Button, Card, EmptyState, ErrorBanner, Icon, SectionHeader } from '@/components/ui';
import { useRequest } from '@/hooks/useRequest';
import { useSession } from '@/hooks/useSession';
import { useShiftControls } from '@/hooks/useShiftControls';
import { firstName, formatDistance, formatDuration, greeting } from '@/lib/format';
import { callDispatch } from '@/services/dispatch';
import { driverApi } from '@/services/driverApi';
import { colors, radius, spacing, typography } from '@/theme';

/**
 * The driver's dashboard: shift and truck, today's numbers, the zone's bins, the week's
 * activity and the latest bins emptied.
 */
export default function DashboardScreen() {
    const router = useRouter();
    const { driver } = useSession();
    const shiftControls = useShiftControls();
    const { sync } = shiftControls;
    const fetchDashboard = useCallback(() => driverApi.dashboard(), []);
    const { data: stats, error, refreshing, refresh, reload } = useRequest(fetchDashboard);

    useFocusEffect(
        useCallback(() => {
            sync().catch(() => {});
        }, [sync]),
    );

    const onRefresh = async () => {
        await Promise.all([refresh(), sync().catch(() => {})]);
    };

    if (!driver || driver.offline) {
        return (
            <SafeAreaView style={styles.page}>
                <EmptyState icon="offline" title="You’re offline" message="Check your connection and try again." actionLabel="Try again" onAction={onRefresh} />
            </SafeAreaView>
        );
    }

    // Both open a form first: the vehicle check before the shift, the fuel and odometer log after it.
    const startShift = () => router.push('/checklist');
    const endShift = () => router.push('/end-shift');

    const takeBreak = () =>
        Alert.alert('Take a break?', 'Location sharing pauses until you resume. Your shift stays open.', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Start break', onPress: () => shiftControls.startBreak().then((ok) => ok && reload()) },
        ]);

    const resumeShift = async () => {
        if (await shiftControls.endBreak()) reload();
    };

    return (
        <SafeAreaView style={styles.page} edges={['top']}>
            <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} colors={[colors.onBrand]} progressBackgroundColor={colors.brand} />}>
                <View style={styles.header}>
                    <View style={{ flex: 1 }}>
                        <Text style={typography.caption}>{new Date().toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}</Text>
                        <Text style={typography.display} numberOfLines={1}>
                            {greeting()}, {firstName(driver.name)}
                        </Text>
                    </View>
                    <Pressable onPress={() => callDispatch(driver)} hitSlop={8} accessibilityLabel="Call dispatch" style={styles.headerButton}>
                        <Icon name="phone" size={20} color={colors.ink} />
                    </Pressable>
                    <SosButton />
                    <Pressable onPress={() => router.navigate('/profile')} hitSlop={8}>
                        <Avatar name={driver.name} size={46} />
                    </Pressable>
                </View>

                <ShiftCard
                    truck={driver.truck}
                    shift={driver.active_shift}
                    tracking={shiftControls.tracking}
                    busy={shiftControls.busy}
                    onStart={startShift}
                    onEnd={endShift}
                    onBreak={takeBreak}
                    onResume={resumeShift}
                    onOpenRoute={() => router.navigate('/route')}
                />

                <ErrorBanner message={shiftControls.error ?? error} onRetry={onRefresh} />

                {stats?.open_reports > 0 && (
                    <Pressable onPress={() => router.navigate({ pathname: '/activity', params: { tab: 'reports' } })} style={styles.notice}>
                        <Icon name="report" size={18} color={colors.warning} />
                        <Text style={styles.noticeText}>
                            {stats.open_reports} open report{stats.open_reports === 1 ? '' : 's'} waiting for your admin
                        </Text>
                        <Icon name="chevron" size={16} color={colors.warning} />
                    </Pressable>
                )}

                <View>
                    <SectionHeader title="Today" />
                    <View style={styles.tiles}>
                        <StatTile icon="bins" value={stats ? String(stats.today.bins_emptied) : '—'} label="Bins emptied" />
                        <StatTile icon="distance" tone="info" value={stats ? formatDistance(stats.today.distance_metres) : '—'} label="Distance" />
                        <StatTile icon="clock" tone="warning" value={stats ? formatDuration(stats.today.seconds_on_shift) : '—'} label="On shift" />
                    </View>
                </View>

                {stats && (
                    <View>
                        <SectionHeader title="Your zone" actionLabel="View bins" onAction={() => router.navigate('/bins')} />
                        <ZoneSummary zone={stats.zone} onPress={() => router.navigate('/bins')} />
                    </View>
                )}

                {stats && (
                    <View>
                        <SectionHeader title="Last 7 days" />
                        <Card style={{ gap: spacing.lg }}>
                            <View style={styles.weekRow}>
                                <WeekFigure value={stats.week.bins_emptied} label="Bins" />
                                <WeekFigure value={formatDistance(stats.week.distance_metres)} label="Driven" />
                                <WeekFigure value={stats.week.shifts} label="Shifts" />
                                <WeekFigure value={stats.week.verified_percent === null ? '—' : `${stats.week.verified_percent}%`} label="Verified" />
                            </View>
                            <ActivityChart days={stats.days} />
                        </Card>
                    </View>
                )}

                {stats && (
                    <View>
                        <SectionHeader title="Recent collections" actionLabel="See all" onAction={() => router.navigate({ pathname: '/activity', params: { tab: 'collections' } })} />
                        <Card style={{ paddingVertical: spacing.xs }}>
                            {stats.recent_collections.length ? (
                                stats.recent_collections.map((collection, index) => <CollectionItem key={collection.id} collection={collection} last={index === stats.recent_collections.length - 1} />)
                            ) : (
                                <EmptyState compact icon="bins" title="No collections yet" message="Bins you mark as emptied will show up here." />
                            )}
                        </Card>
                    </View>
                )}

                {!driver.active_shift && driver.truck?.active && (
                    <Button title="Preview today’s route" icon="route" variant="secondary" onPress={() => router.navigate('/route')} />
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

function WeekFigure({ value, label }) {
    return (
        <View style={{ alignItems: 'center', flex: 1 }}>
            <Text style={styles.weekValue}>{value}</Text>
            <Text style={[typography.caption, { fontSize: 12 }]}>{label}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    page: { flex: 1, backgroundColor: colors.page },
    content: { padding: spacing.lg, gap: spacing.xl, paddingBottom: spacing.xxxl },
    header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.sm },
    headerButton: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    tiles: { flexDirection: 'row', gap: spacing.sm },
    notice: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.warningSoft },
    noticeText: { flex: 1, color: colors.warning, fontWeight: '600', fontSize: 13 },
    weekRow: { flexDirection: 'row' },
    weekValue: { fontSize: 18, fontWeight: '800', color: colors.ink },
});
