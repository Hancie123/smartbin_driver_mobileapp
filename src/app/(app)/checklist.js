import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Card, ErrorBanner, IconBubble, Segmented, TextField } from '@/components/ui';
import { CHECKLIST_ITEMS } from '@/constants/shift';
import { useSession } from '@/hooks/useSession';
import { useShiftControls } from '@/hooks/useShiftControls';
import { colors, spacing, typography } from '@/theme';

const ANSWERS = [
    { value: 'ok', label: 'OK' },
    { value: 'issue', label: 'Problem' },
];

/**
 * The walk-around vehicle check before a shift starts. Every item is answered; a problem needs a
 * note, and is sent with the shift so the fleet admin can see it.
 */
export default function ChecklistScreen() {
    const router = useRouter();
    const { driver } = useSession();
    const { start, busy, error } = useShiftControls();
    const [answers, setAnswers] = useState({});
    const [notes, setNotes] = useState({});
    const [showErrors, setShowErrors] = useState(false);

    const missing = CHECKLIST_ITEMS.filter((item) => !answers[item.value] || (answers[item.value] === 'issue' && !notes[item.value]?.trim()));
    const problems = CHECKLIST_ITEMS.filter((item) => answers[item.value] === 'issue');

    const begin = async () => {
        const checklist = CHECKLIST_ITEMS.map((item) => ({ item: item.value, ok: answers[item.value] === 'ok', note: notes[item.value]?.trim() || null }));
        if (await start(checklist)) {
            router.back();
            router.navigate('/route');
        }
    };

    const submit = () => {
        if (missing.length) {
            setShowErrors(true);
            return;
        }

        if (!problems.length) return begin();

        Alert.alert(
            'Start with a problem?',
            `${problems.map((item) => item.label).join(', ')} will be reported to your admin. Only drive if the truck is safe.`,
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Report & start', style: 'destructive', onPress: begin },
            ],
        );
    };

    return (
        <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                <View>
                    <Text style={typography.overline}>Before you drive</Text>
                    <Text style={typography.title}>{driver?.truck ? `${driver.truck.name} · ${driver.truck.plate}` : 'Vehicle check'}</Text>
                    <Text style={[typography.caption, { marginTop: 4 }]}>Walk around the truck and check each item.</Text>
                </View>

                {CHECKLIST_ITEMS.map((item) => {
                    const answer = answers[item.value];
                    const unanswered = showErrors && !answer;

                    return (
                        <Card key={item.value} style={{ gap: spacing.md }}>
                            <View style={styles.itemHeader}>
                                <IconBubble name={item.icon} tone={answer === 'issue' ? 'critical' : 'brand'} size={40} />
                                <View style={{ flex: 1 }}>
                                    <Text style={typography.heading}>{item.label}</Text>
                                    <Text style={typography.caption}>{item.hint}</Text>
                                </View>
                            </View>
                            <Segmented options={ANSWERS} value={answer} onChange={(value) => setAnswers((a) => ({ ...a, [item.value]: value }))} />
                            {unanswered && <Text style={styles.error}>Choose OK or Problem.</Text>}
                            {answer === 'issue' && (
                                <TextField
                                    placeholder="What’s wrong?"
                                    multiline
                                    maxLength={500}
                                    value={notes[item.value] ?? ''}
                                    onChangeText={(text) => setNotes((n) => ({ ...n, [item.value]: text }))}
                                    error={showErrors && !notes[item.value]?.trim() ? 'Describe the problem.' : null}
                                />
                            )}
                        </Card>
                    );
                })}

                <ErrorBanner message={error} />

                <Button title="Start shift" icon="play" onPress={submit} loading={busy} />
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    page: { flex: 1, backgroundColor: colors.page },
    content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl },
    itemHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    error: { ...typography.caption, color: colors.critical, fontWeight: '600' },
});
