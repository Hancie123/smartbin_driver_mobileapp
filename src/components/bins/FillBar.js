import { StyleSheet, Text, View } from 'react-native';
import { colors, fillShades } from '@/theme';

/** A bin's fill as a horizontal bar, brighter the fuller it is, with the percentage. */
export default function FillBar({ percent, level, showLabel = true, height = 8 }) {
    const shade = fillShades[level] ?? colors.subtle;
    const width = `${Math.max(0, Math.min(100, percent ?? 0))}%`;

    return (
        <View style={styles.row}>
            <View style={[styles.track, { height, borderRadius: height / 2 }]}>
                <View style={{ width, height, borderRadius: height / 2, backgroundColor: shade }} />
            </View>
            {showLabel && <Text style={styles.label}>{percent === null || percent === undefined ? '—' : `${percent}%`}</Text>}
        </View>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    track: { flex: 1, overflow: 'hidden', backgroundColor: colors.border },
    label: { width: 42, textAlign: 'right', fontWeight: '800', fontSize: 13, color: colors.ink },
});
