import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Badge, Card, Icon } from '@/components/ui';
import { formatDate, formatDistance, formatDuration, formatTime } from '@/lib/format';
import { colors, spacing, typography } from '@/theme';

/** A shift in the history; a completed one opens its summary. */
export default function ShiftItem({ shift }) {
    const router = useRouter();
    const running = !shift.ended_at;

    return (
        <Card style={{ gap: spacing.md }} onPress={running ? undefined : () => router.push({ pathname: '/shift/[id]', params: { id: String(shift.id) } })}>
            <View style={styles.header}>
                <View style={{ flex: 1 }}>
                    <Text style={typography.heading}>{formatDate(shift.started_at, { weekday: 'long', day: 'numeric', month: 'short' })}</Text>
                    <Text style={typography.caption}>
                        {formatTime(shift.started_at)} – {running ? 'now' : formatTime(shift.ended_at)}
                        {shift.truck ? ` · ${shift.truck.name}` : ''}
                    </Text>
                </View>
                {running ? <Badge label="Running" tone="good" dot /> : <Badge label="Completed" tone="neutral" />}
            </View>
            <View style={styles.metrics}>
                <Metric icon="clock" value={formatDuration(shift.duration_seconds)} label="Duration" />
                <Metric icon="distance" value={formatDistance(shift.distance_metres)} label="Driven" />
                <Metric icon="bins" value={String(shift.bins_emptied ?? 0)} label="Emptied" />
            </View>
        </Card>
    );
}

function Metric({ icon, value, label }) {
    return (
        <View style={styles.metric}>
            <Icon name={icon} size={16} color={colors.brand} />
            <View>
                <Text style={styles.value}>{value}</Text>
                <Text style={[typography.caption, { fontSize: 11 }]}>{label}</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
    metrics: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: spacing.md, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
    metric: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    value: { fontSize: 15, fontWeight: '800', color: colors.ink },
});
