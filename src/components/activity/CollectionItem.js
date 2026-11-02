import { StyleSheet, Text, View } from 'react-native';
import { Badge, IconBubble } from '@/components/ui';
import { formatDate, formatTime } from '@/lib/format';
import { colors, spacing, typography } from '@/theme';

/** One bin the driver emptied, with whether the truck was seen there. */
export default function CollectionItem({ collection, last = false }) {
    const verified = collection.verified;

    return (
        <View style={[styles.row, !last && styles.divider]}>
            <IconBubble name="check" tone={verified === false ? 'warning' : 'good'} size={38} />
            <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.title} numberOfLines={1}>
                    {collection.bin?.name ?? 'Bin'}
                </Text>
                <Text style={typography.caption}>
                    {formatDate(collection.collectedAt)} · {formatTime(collection.collectedAt)}
                    {collection.fillBefore !== null && collection.fillBefore !== undefined ? ` · was ${collection.fillBefore}%` : ''}
                </Text>
            </View>
            {verified === true && <Badge label="Verified" tone="good" icon="verified" />}
            {verified === false && <Badge label="Review" tone="warning" />}
        </View>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
    divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
    title: { fontSize: 15, fontWeight: '600', color: colors.ink },
});
