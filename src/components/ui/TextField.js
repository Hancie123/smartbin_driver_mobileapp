import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, radius, spacing, typography } from '@/theme';
import Icon from './Icon';

/**
 * A labelled input with an optional leading icon, an inline error, and a show/hide toggle for
 * passwords (`secure`).
 */
export default function TextField({ ref, label, icon, error, secure = false, style, multiline, ...inputProps }) {
    const [focused, setFocused] = useState(false);
    const [hidden, setHidden] = useState(secure);

    return (
        <View style={style}>
            {label && <Text style={styles.label}>{label}</Text>}
            <View style={[styles.field, multiline && styles.multiline, focused && styles.focused, error && styles.invalid]}>
                {icon && <Icon name={icon} size={18} color={focused ? colors.brand : colors.subtle} />}
                <TextInput
                    ref={ref}
                    style={[styles.input, multiline && styles.inputMultiline]}
                    placeholderTextColor={colors.subtle}
                    keyboardAppearance="dark"
                    selectionColor={colors.ink}
                    secureTextEntry={hidden}
                    multiline={multiline}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    {...inputProps}
                />
                {secure && (
                    <Pressable onPress={() => setHidden((h) => !h)} hitSlop={10} accessibilityLabel={hidden ? 'Show password' : 'Hide password'}>
                        <Icon name={hidden ? 'eye' : 'eyeOff'} size={18} color={colors.muted} />
                    </Pressable>
                )}
            </View>
            {error && <Text style={styles.error}>{error}</Text>}
        </View>
    );
}

const styles = StyleSheet.create({
    label: { ...typography.caption, color: colors.ink2, fontWeight: '600', marginBottom: 6 },
    field: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        height: 52,
        paddingHorizontal: 14,
        borderRadius: radius.md,
        borderWidth: 1.5,
        borderColor: colors.border,
        backgroundColor: colors.surfaceAlt,
    },
    multiline: { height: 110, alignItems: 'flex-start', paddingVertical: 12 },
    focused: { borderColor: colors.brand, backgroundColor: colors.surface },
    invalid: { borderColor: colors.critical },
    input: { flex: 1, fontSize: 16, color: colors.ink, paddingVertical: 0 },
    inputMultiline: { height: '100%', textAlignVertical: 'top' },
    error: { color: colors.critical, fontSize: 12, marginTop: spacing.xs },
});
