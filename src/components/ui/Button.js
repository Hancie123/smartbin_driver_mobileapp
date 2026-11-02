import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '@/theme';
import Icon from './Icon';

const VARIANTS = {
    primary: { bg: colors.brand, fg: colors.onBrand, border: colors.brand },
    dark: { bg: colors.surfaceAlt, fg: colors.ink, border: colors.borderStrong },
    secondary: { bg: colors.surface, fg: colors.ink, border: colors.borderStrong },
    danger: { bg: 'transparent', fg: colors.ink, border: colors.borderStrong },
    success: { bg: colors.brand, fg: colors.onBrand, border: colors.brand },
    ghost: { bg: 'transparent', fg: colors.ink2, border: 'transparent' },
    light: { bg: colors.white, fg: colors.black, border: colors.white },
};

const SIZES = {
    lg: { height: 54, fontSize: 16, paddingHorizontal: 20, icon: 20 },
    md: { height: 46, fontSize: 15, paddingHorizontal: 16, icon: 18 },
    sm: { height: 36, fontSize: 13, paddingHorizontal: 12, icon: 16 },
};

export default function Button({ title, onPress, variant = 'primary', size = 'lg', icon, loading = false, disabled = false, style }) {
    const tone = VARIANTS[variant];
    const dims = SIZES[size];
    const inactive = disabled || loading;

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: inactive, busy: loading }}
            onPress={onPress}
            disabled={inactive}
            style={({ pressed }) => [
                styles.base,
                { height: dims.height, paddingHorizontal: dims.paddingHorizontal, backgroundColor: tone.bg, borderColor: tone.border },
                pressed && styles.pressed,
                disabled && !loading && styles.disabled,
                style,
            ]}
        >
            {loading ? (
                <ActivityIndicator color={tone.fg} />
            ) : (
                <View style={styles.content}>
                    {icon && <Icon name={icon} size={dims.icon} color={tone.fg} />}
                    <Text style={[styles.label, { color: tone.fg, fontSize: dims.fontSize }]} numberOfLines={1}>
                        {title}
                    </Text>
                </View>
            )}
        </Pressable>
    );
}

const styles = StyleSheet.create({
    base: { borderRadius: radius.md, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
    content: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    label: { fontWeight: '700', letterSpacing: 0.2 },
    pressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
    disabled: { opacity: 0.45 },
});
