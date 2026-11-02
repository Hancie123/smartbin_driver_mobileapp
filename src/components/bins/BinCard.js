import { StyleSheet, Text, View } from 'react-native';
import { Badge, Card, Icon } from '@/components/ui';
import { FILL_LEVELS, WASTE_TYPES } from '@/constants/bins';
import { formatRelative } from '@/lib/format';
import { colors, spacing, typography } from '@/theme';
import FillBar from './FillBar';

export default function BinCard({ bin, onPress }) {
    const level = FILL_LEVELS[bin.fill_level];

    return (
        <Card onPress={onPress} style={styles.card}>
            <View style={styles.top}>
                <View style={{ flex: 1, gap: 2 }}>
                    <Text style={typography.heading} numberOfLines={1}>
                        {bin.name}
                    </Text>
                    <Text style={typography.caption} numberOfLines={1}>
                        {[bin.code, bin.address].filter(Boolean).join(' · ')}
                    </Text>
                </View>
                <Icon name="chevron" size={18} color={colors.subtle} />
            </View>

            {bin.fill_percent !== null && bin.fill_percent !== undefined ? (
                <FillBar percent={bin.fill_percent} level={bin.fill_level} />
            ) : (
                <Text style={typography.caption}>No fill reading yet</Text>
            )}

            <View style={styles.badges}>
                {level && <Badge label={level.label} tone={level.tone} dot />}
                {bin.waste_type && <Badge label={WASTE_TYPES[bin.waste_type] ?? bin.waste_type} icon="leaf" />}
                {bin.online === false && <Badge label="Offline" tone="neutral" icon="offline" />}
                {bin.tilted && <Badge label="Tilted" tone="warning" icon="tilt" />}
                <Text style={[typography.caption, styles.seen]}>Emptied {formatRelative(bin.last_emptied_at).toLowerCase()}</Text>
            </View>
        </Card>
    );
}

const styles = StyleSheet.create({
    card: { gap: spacing.md },
    top: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    badges: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
    seen: { marginLeft: 'auto', fontSize: 12 },
});
