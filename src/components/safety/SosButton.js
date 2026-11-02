import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { useSos } from '@/hooks/useSos';
import { colors } from '@/theme';

// The one red in the app: it has to be found without looking.
const SOS_RED = '#DC2626';

/**
 * A round SOS button: sends an SOS with the truck's location, or opens the incident report.
 */
export default function SosButton({ size = 46, style }) {
    const { open, sending } = useSos();

    return (
        <Pressable
            onPress={open}
            disabled={sending}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="SOS: alert dispatch with your location"
            style={({ pressed }) => [styles.button, { width: size, height: size, borderRadius: size / 2 }, pressed && { opacity: 0.85 }, style]}
        >
            {sending ? <ActivityIndicator color={colors.white} /> : <Text style={[styles.label, { fontSize: size * 0.28 }]}>SOS</Text>}
        </Pressable>
    );
}

const styles = StyleSheet.create({
    button: { backgroundColor: SOS_RED, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255, 255, 255, 0.85)' },
    label: { color: colors.white, fontWeight: '900', letterSpacing: 0.5 },
});
