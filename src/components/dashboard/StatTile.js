import { StyleSheet, Text, View } from 'react-native';
import { Card, IconBubble } from '@/components/ui';
import { spacing, typography } from '@/theme';

export default function StatTile({ icon, tone = 'brand', value, label }) {
    return (
        <Card style={styles.tile}>
            <IconBubble name={icon} tone={tone} size={34} />
            <View>
                <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
                    {value}
                </Text>
                <Text style={typography.caption} numberOfLines={1}>
                    {label}
                </Text>
            </View>
        </Card>
    );
}

const styles = StyleSheet.create({
    tile: { flex: 1, gap: spacing.md, padding: spacing.md },
    value: { ...typography.title, fontSize: 20 },
});
