import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '@/theme';

/**
 * Pick one of a few options. `scrollable` turns it into a row of filter chips.
 *
 * @param {{ options: {value: string, label: string, count?: number}[], value: string, onChange: (value: string) => void, scrollable?: boolean }} props
 */
export default function Segmented({ options, value, onChange, scrollable = false }) {
    if (scrollable) {
        return (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                {options.map((option) => {
                    const active = option.value === value;

                    return (
                        <Pressable key={option.value} onPress={() => onChange(option.value)} style={[styles.chip, active && styles.chipActive]}>
                            <Text style={[styles.chipText, active && styles.chipTextActive]}>
                                {option.label}
                                {option.count !== undefined ? ` · ${option.count}` : ''}
                            </Text>
                        </Pressable>
                    );
                })}
            </ScrollView>
        );
    }

    return (
        <View style={styles.track}>
            {options.map((option) => {
                const active = option.value === value;

                return (
                    <Pressable key={option.value} onPress={() => onChange(option.value)} style={[styles.segment, active && styles.segmentActive]}>
                        <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{option.label}</Text>
                    </Pressable>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    track: { flexDirection: 'row', backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: 4, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
    segment: { flex: 1, paddingVertical: 9, borderRadius: radius.sm, alignItems: 'center' },
    segmentActive: { backgroundColor: colors.brand },
    segmentText: { fontSize: 13, fontWeight: '600', color: colors.muted },
    segmentTextActive: { color: colors.onBrand },
    chips: { gap: 8, paddingVertical: 2 },
    chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
    chipActive: { backgroundColor: colors.brand, borderColor: colors.brand },
    chipText: { fontSize: 13, fontWeight: '600', color: colors.ink2 },
    chipTextActive: { color: colors.onBrand },
});
