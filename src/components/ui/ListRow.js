import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '@/theme';
import Icon from './Icon';
import IconBubble from './IconBubble';

/**
 * A settings-style row: icon, title and subtitle, and a value or chevron on the right.
 */
export default function ListRow({ icon, tone = 'neutral', title, subtitle, value, right, onPress, destructive = false, last = false }) {
    const body = (
        <View style={[styles.row, !last && styles.divider]}>
            {icon && <IconBubble name={icon} tone={destructive ? 'critical' : tone} size={36} />}
            <View style={styles.text}>
                <Text style={[styles.title, destructive && { color: colors.critical }]} numberOfLines={1}>
                    {title}
                </Text>
                {subtitle ? (
                    <Text style={typography.caption} numberOfLines={2}>
                        {subtitle}
                    </Text>
                ) : null}
            </View>
            {value ? (
                <Text style={styles.value} numberOfLines={1}>
                    {value}
                </Text>
            ) : null}
            {right}
            {onPress && !right && <Icon name="chevron" size={18} color={colors.subtle} />}
        </View>
    );

    if (!onPress) return body;

    return (
        <Pressable onPress={onPress} style={({ pressed }) => pressed && { backgroundColor: colors.surfaceAlt }}>
            {body}
        </Pressable>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, paddingHorizontal: spacing.lg },
    divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
    text: { flex: 1, gap: 2 },
    title: { fontSize: 15, fontWeight: '600', color: colors.ink },
    value: { ...typography.caption, maxWidth: '45%' },
});
