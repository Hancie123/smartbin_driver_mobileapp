import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, ErrorBanner, Icon, SectionHeader, TextField } from '@/components/ui';
import { INCIDENT_KINDS } from '@/constants/shift';
import { useSession } from '@/hooks/useSession';
import { callDispatch, sendIncident } from '@/services/dispatch';
import { colors, radius, spacing, typography } from '@/theme';

/**
 * Report an incident on the road (an accident, a breakdown, a blocked road…). It reaches
 * dispatch with the truck's location. For an emergency the SOS button is quicker.
 */
export default function IncidentScreen() {
    const router = useRouter();
    const { driver } = useSession();
    const [kind, setKind] = useState(null);
    const [note, setNote] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);

    const send = async () => {
        if (!kind) return setError('Choose what happened.');
        setBusy(true);
        setError(null);
        try {
            const { position } = await sendIncident({ kind, note: note.trim() || null });
            Alert.alert('Incident reported', position ? 'Dispatch has your report and your location.' : 'Dispatch has your report, but your location could not be found.');
            router.back();
        } catch (e) {
            setError(e.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                <View>
                    <SectionHeader title="What happened?" />
                    <View style={styles.kinds}>
                        {INCIDENT_KINDS.map((option) => {
                            const active = kind === option.value;

                            return (
                                <Pressable key={option.value} onPress={() => setKind(option.value)} style={[styles.kind, active && styles.kindActive]}>
                                    <Icon name={option.icon} size={22} color={active ? colors.onBrand : colors.ink} />
                                    <Text style={[styles.kindLabel, active && { color: colors.onBrand }]}>{option.label}</Text>
                                </Pressable>
                            );
                        })}
                    </View>
                </View>

                <TextField label="Details (optional)" placeholder="Where, who is involved, is anyone hurt…" multiline maxLength={1000} value={note} onChangeText={setNote} />

                <View style={styles.notice}>
                    <Icon name="location" size={16} color={colors.muted} />
                    <Text style={[typography.caption, { flex: 1 }]}>Your current location is sent with the report.</Text>
                </View>

                <ErrorBanner message={error} />

                <Button title="Send to dispatch" icon="send" onPress={send} loading={busy} />
                <Button title="Call dispatch" icon="phone" variant="secondary" onPress={() => callDispatch(driver)} />
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    page: { flex: 1, backgroundColor: colors.page },
    content: { padding: spacing.lg, gap: spacing.xl, paddingBottom: spacing.xxxl },
    kinds: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    kind: {
        width: '48.5%',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        padding: spacing.md,
        borderRadius: radius.md,
        borderWidth: 1.5,
        borderColor: colors.border,
        backgroundColor: colors.surface,
    },
    kindActive: { backgroundColor: colors.brand, borderColor: colors.brand },
    kindLabel: { fontWeight: '700', color: colors.ink, fontSize: 14, flexShrink: 1 },
    notice: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
