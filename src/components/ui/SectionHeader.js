import { StyleSheet, Text, View } from 'react-native';
import { colors, typography } from '@/theme';

export default function SectionHeader({ title, actionLabel, onAction, style }) {
    return (
        <View style={[styles.row, style]}>
            <Text style={typography.overline}>{title}</Text>
            {actionLabel && (
                <Text style={styles.action} onPress={onAction} suppressHighlighting>
                    {actionLabel}
                </Text>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, marginTop: 6 },
    action: { color: colors.brand, fontWeight: '700', fontSize: 13 },
});
