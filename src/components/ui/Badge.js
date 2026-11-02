import { StyleSheet, Text, View } from 'react-native';
import { radius, tones } from '@/theme';
import Icon from './Icon';

export default function Badge({ label, tone = 'neutral', icon, dot = false, style }) {
    const { fg, bg } = tones[tone] ?? tones.neutral;

    return (
        <View style={[styles.badge, { backgroundColor: bg }, style]}>
            {dot && <View style={[styles.dot, { backgroundColor: fg }]} />}
            {icon && <Icon name={icon} size={12} color={fg} />}
            <Text style={[styles.label, { color: fg }]}>{label}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    badge: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 5, paddingHorizontal: 9, paddingVertical: 4, borderRadius: radius.pill },
    dot: { width: 7, height: 7, borderRadius: 4 },
    label: { fontSize: 12, fontWeight: '700' },
});
