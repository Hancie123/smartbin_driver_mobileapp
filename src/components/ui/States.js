import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '@/theme';
import Button from './Button';
import Icon from './Icon';
import IconBubble from './IconBubble';

/** Full-screen spinner for a first load. */
export function LoadingState({ label = 'Loading…' }) {
    return (
        <View style={styles.center}>
            <ActivityIndicator color={colors.brand} size="large" />
            <Text style={[typography.caption, { marginTop: spacing.md }]}>{label}</Text>
        </View>
    );
}

/** Nothing to show, with an optional call to action. */
export function EmptyState({ icon = 'info', title, message, actionLabel, onAction, compact = false }) {
    return (
        <View style={[styles.empty, compact && { paddingVertical: spacing.xl }]}>
            <IconBubble name={icon} tone="brand" size={compact ? 44 : 60} />
            <Text style={[typography.heading, { textAlign: 'center' }]}>{title}</Text>
            {message ? <Text style={[typography.caption, { textAlign: 'center', maxWidth: 280 }]}>{message}</Text> : null}
            {actionLabel ? <Button title={actionLabel} onPress={onAction} variant="secondary" size="md" style={{ marginTop: spacing.sm }} /> : null}
        </View>
    );
}

/** An inline error with an optional retry. */
export function ErrorBanner({ message, onRetry }) {
    if (!message) return null;

    return (
        <View style={styles.banner}>
            <Icon name="warning" size={18} color={colors.critical} />
            <Text style={styles.bannerText}>{message}</Text>
            {onRetry && (
                <Text style={styles.retry} onPress={onRetry}>
                    Retry
                </Text>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.page },
    empty: { alignItems: 'center', justifyContent: 'center', gap: spacing.sm, paddingVertical: 48, paddingHorizontal: spacing.xxl },
    banner: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        padding: spacing.md,
        borderRadius: radius.md,
        backgroundColor: colors.criticalSoft,
    },
    bannerText: { flex: 1, color: colors.critical, fontSize: 13, fontWeight: '500' },
    retry: { color: colors.critical, fontWeight: '800', fontSize: 13 },
});
