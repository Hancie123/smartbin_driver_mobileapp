import { StyleSheet, Text, View } from 'react-native';
import { Button, Icon, StatusPill, shiftStatus } from '@/components/ui';
import { useNow } from '@/hooks/useNow';
import { formatDistance, formatDuration, formatTime } from '@/lib/format';
import { colors, radius, spacing } from '@/theme';

/**
 * The hero card on the dashboard: the driver's truck and shift, with the main action. On a
 * break the main action is resuming the shift.
 */
export default function ShiftCard({ truck, shift, tracking, busy, onStart, onEnd, onBreak, onResume, onOpenRoute }) {
    const now = useNow(30000);
    const elapsed = shift ? Math.max(0, (now - new Date(shift.started_at).getTime()) / 1000) : 0;
    const canStart = truck && truck.active;
    const status = shiftStatus(shift, tracking);
    const onBreakSince = shift?.break_started_at;

    return (
        <View style={styles.card}>
            <View style={styles.header}>
                <StatusPill status={status} />
                {shift && <Text style={styles.since}>{onBreakSince ? `Break since ${formatTime(onBreakSince)}` : `Since ${formatTime(shift.started_at)}`}</Text>}
            </View>

            <View style={styles.truckRow}>
                <View style={styles.truckIcon}>
                    <Icon name="truck" size={26} color={colors.white} />
                </View>
                <View style={{ flex: 1 }}>
                    <Text style={styles.truckName} numberOfLines={1}>
                        {truck ? truck.name : 'No truck assigned'}
                    </Text>
                    <Text style={styles.truckPlate}>{truck ? truck.plate : 'Ask your admin to assign one'}</Text>
                </View>
            </View>

            {truck && !truck.active && (
                <View style={styles.notice}>
                    <Icon name="warning" size={16} color={colors.white} />
                    <Text style={styles.noticeText}>This truck is out of service. Ask your admin.</Text>
                </View>
            )}

            {shift && (
                <View style={styles.metrics}>
                    <Metric label="On shift" value={formatDuration(elapsed)} />
                    <View style={styles.divider} />
                    <Metric label="Driven" value={formatDistance(shift.distance_metres)} />
                    <View style={styles.divider} />
                    <Metric label="Emptied" value={String(shift.bins_emptied ?? 0)} />
                </View>
            )}

            {/* One main action on top, the less frequent ones as a slim row underneath. */}
            {shift && onBreakSince ? (
                <View style={styles.actions}>
                    <Button title="Resume shift" icon="play" variant="light" size="md" onPress={onResume} loading={busy} />
                    <Button title="End shift" icon="stop" variant="dark" size="sm" onPress={onEnd} disabled={busy} />
                </View>
            ) : shift ? (
                <View style={styles.actions}>
                    <Button title="Open route" icon="route" variant="light" size="md" onPress={onOpenRoute} />
                    <View style={styles.secondary}>
                        <Button title="Break" icon="coffee" variant="dark" size="sm" onPress={onBreak} loading={busy} style={{ flex: 1 }} />
                        <Button title="End shift" icon="stop" variant="dark" size="sm" onPress={onEnd} disabled={busy} style={{ flex: 1 }} />
                    </View>
                </View>
            ) : (
                <Button title="Start shift" icon="play" variant="light" onPress={onStart} loading={busy} disabled={!canStart} style={{ marginTop: spacing.lg }} />
            )}
        </View>
    );
}

function Metric({ label, value }) {
    return (
        <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={styles.metricValue}>{value}</Text>
            <Text style={styles.metricLabel}>{label}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    card: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.xl, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    since: { color: 'rgba(255, 255, 255, 0.75)', fontSize: 12, fontWeight: '600' },
    truckRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.lg },
    truckIcon: { width: 52, height: 52, borderRadius: radius.md, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center' },
    truckName: { color: colors.white, fontSize: 20, fontWeight: '800' },
    truckPlate: { color: 'rgba(255, 255, 255, 0.75)', fontSize: 14, fontWeight: '600', marginTop: 2, letterSpacing: 0.5 },
    notice: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: spacing.md, padding: 10, borderRadius: radius.sm, backgroundColor: colors.overlay },
    noticeText: { color: colors.white, fontSize: 13, flex: 1 },
    metrics: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.lg, paddingVertical: spacing.md, borderRadius: radius.md, backgroundColor: colors.surfaceAlt, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
    divider: { width: 1, height: 28, backgroundColor: 'rgba(255, 255, 255, 0.18)' },
    metricValue: { color: colors.white, fontSize: 18, fontWeight: '800' },
    metricLabel: { color: 'rgba(255, 255, 255, 0.7)', fontSize: 11, fontWeight: '600', marginTop: 2, textTransform: 'uppercase', letterSpacing: 0.5 },
    actions: { gap: spacing.sm, marginTop: spacing.lg },
    secondary: { flexDirection: 'row', gap: spacing.sm },
});
