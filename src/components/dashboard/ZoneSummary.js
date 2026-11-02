import { StyleSheet, Text, View } from 'react-native';
import { Card, Icon } from '@/components/ui';
import { colors, fillShades, radius, spacing, typography } from '@/theme';

/**
 * How full the bins in the driver's zone are: a stacked bar and the count per level.
 */
export default function ZoneSummary({ zone, onPress }) {
    const segments = [
        { key: 'full', label: 'Full', color: fillShades.full, value: zone.full },
        { key: 'nearly_full', label: 'Nearly full', color: fillShades.nearly_full, value: zone.nearly_full },
        { key: 'ok', label: 'OK', color: fillShades.ok, value: zone.ok },
    ];
    const total = Math.max(1, segments.reduce((sum, s) => sum + s.value, 0));

    return (
        <Card onPress={onPress} style={{ gap: spacing.md }}>
            <View style={styles.header}>
                <View style={{ flex: 1 }}>
                    <Text style={typography.heading}>{zone.name ?? 'All zones'}</Text>
                    <Text style={typography.caption}>
                        {zone.bins} bins{zone.offline ? ` · ${zone.offline} offline` : ''}
                    </Text>
                </View>
                <Icon name="chevron" size={18} color={colors.subtle} />
            </View>

            <View style={styles.bar}>
                {segments.map((s) => (s.value ? <View key={s.key} style={{ flex: s.value / total, backgroundColor: s.color }} /> : null))}
                {segments.every((s) => !s.value) && <View style={{ flex: 1, backgroundColor: colors.border }} />}
            </View>

            <View style={styles.legend}>
                {segments.map((s) => (
                    <View key={s.key} style={styles.legendItem}>
                        <View style={[styles.swatch, { backgroundColor: s.color }]} />
                        <Text style={styles.legendValue}>{s.value}</Text>
                        <Text style={typography.caption}>{s.label}</Text>
                    </View>
                ))}
            </View>
        </Card>
    );
}

const styles = StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center' },
    bar: { flexDirection: 'row', height: 10, borderRadius: radius.pill, overflow: 'hidden', gap: 2 },
    legend: { flexDirection: 'row', justifyContent: 'space-between' },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    swatch: { width: 8, height: 8, borderRadius: 4 },
    legendValue: { fontWeight: '800', color: colors.ink, fontSize: 14 },
});
