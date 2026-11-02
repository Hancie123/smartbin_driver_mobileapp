import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EmptyState, ErrorBanner, Icon, LoadingState } from '@/components/ui';
import { usePaginated } from '@/hooks/usePaginated';
import { useSession } from '@/hooks/useSession';
import { formatRelative, formatTime } from '@/lib/format';
import { callDispatch } from '@/services/dispatch';
import { driverApi } from '@/services/driverApi';
import { colors, radius, spacing, typography } from '@/theme';

// New messages from dispatch show up within this long while the thread is open.
const POLL_MS = 15000;

/**
 * The driver's conversation with dispatch, newest at the bottom, with a call button. Messages
 * from dispatch also arrive as push notifications that open this screen.
 */
export default function DispatchScreen() {
    const { driver } = useSession();
    const fetchPage = useCallback((page) => driverApi.messages(page), []);
    const { items, error, loading, loadingMore, refresh, loadMore } = usePaginated(fetchPage);
    const [draft, setDraft] = useState('');
    const [sending, setSending] = useState(false);
    const [sendError, setSendError] = useState(null);

    useFocusEffect(
        useCallback(() => {
            const timer = setInterval(refresh, POLL_MS);

            return () => clearInterval(timer);
        }, [refresh]),
    );

    const send = async () => {
        const body = draft.trim();
        if (!body || sending) return;
        setSending(true);
        setSendError(null);
        try {
            await driverApi.sendMessage(body);
            setDraft('');
            await refresh();
        } catch (e) {
            setSendError(e.message);
        } finally {
            setSending(false);
        }
    };

    return (
        <SafeAreaView style={styles.page} edges={['bottom']}>
            <Stack.Screen
                options={{
                    headerRight: () => (
                        <Pressable onPress={() => callDispatch(driver)} hitSlop={10} accessibilityLabel="Call dispatch" style={styles.call}>
                            <Icon name="phone" size={18} color={colors.onBrand} />
                            <Text style={styles.callText}>Call</Text>
                        </Pressable>
                    ),
                }}
            />
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}>
                {loading ? (
                    <LoadingState />
                ) : (
                    // Inverted: the newest message (first in the list) sits at the bottom, above the composer.
                    <FlatList
                        data={items}
                        inverted={items.length > 0}
                        keyExtractor={(item) => String(item.id)}
                        contentContainerStyle={styles.list}
                        onEndReached={loadMore}
                        onEndReachedThreshold={0.4}
                        renderItem={({ item }) => <Bubble message={item} />}
                        ListEmptyComponent={<EmptyState icon="message" title="No messages yet" message="Send dispatch a message about your round, traffic or the truck." />}
                        ListFooterComponent={loadingMore ? <ActivityIndicator color={colors.brand} style={{ marginVertical: spacing.lg }} /> : null}
                    />
                )}

                <View style={styles.composerArea}>
                    <ErrorBanner message={sendError ?? error} onRetry={sendError ? send : refresh} />
                    <View style={styles.composer}>
                        <TextInput
                            style={styles.input}
                            placeholder="Message dispatch…"
                            placeholderTextColor={colors.subtle}
                            keyboardAppearance="dark"
                            selectionColor={colors.ink}
                            multiline
                            maxLength={1000}
                            value={draft}
                            onChangeText={setDraft}
                        />
                        <Pressable onPress={send} disabled={!draft.trim() || sending} accessibilityLabel="Send" style={[styles.send, (!draft.trim() || sending) && { opacity: 0.4 }]}>
                            {sending ? <ActivityIndicator color={colors.onBrand} /> : <Icon name="send" size={18} color={colors.onBrand} />}
                        </Pressable>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

function Bubble({ message }) {
    const mine = message.from === 'driver';
    const today = new Date(message.created_at).toDateString() === new Date().toDateString();

    return (
        <View style={[styles.bubbleRow, mine && { justifyContent: 'flex-end' }]}>
            <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
                {!mine && message.sender_name ? <Text style={styles.sender}>{message.sender_name}</Text> : null}
                <Text style={[styles.body, mine && { color: colors.onBrand }]}>{message.body}</Text>
                <Text style={[styles.time, mine && { color: 'rgba(0, 0, 0, 0.55)' }]}>{today ? formatTime(message.created_at) : formatRelative(message.created_at)}</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    page: { flex: 1, backgroundColor: colors.page },
    list: { padding: spacing.lg, gap: spacing.sm, flexGrow: 1 },
    call: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.brand },
    callText: { color: colors.onBrand, fontWeight: '700', fontSize: 13 },
    bubbleRow: { flexDirection: 'row' },
    bubble: { maxWidth: '80%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.lg, gap: 2 },
    mine: { backgroundColor: colors.brand, borderBottomRightRadius: 4 },
    theirs: { backgroundColor: colors.surfaceAlt, borderBottomLeftRadius: 4, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
    sender: { ...typography.overline, fontSize: 10 },
    body: { fontSize: 15, color: colors.ink, lineHeight: 20 },
    time: { fontSize: 11, color: colors.subtle, alignSelf: 'flex-end' },
    composerArea: { paddingHorizontal: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.sm, gap: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, backgroundColor: colors.surface },
    composer: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
    input: { flex: 1, minHeight: 44, maxHeight: 120, paddingHorizontal: 14, paddingTop: 12, paddingBottom: 12, borderRadius: 22, backgroundColor: colors.surfaceAlt, color: colors.ink, fontSize: 15, borderWidth: 1, borderColor: colors.border },
    send: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
});
