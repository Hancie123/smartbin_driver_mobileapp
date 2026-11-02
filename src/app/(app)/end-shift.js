import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Card, ErrorBanner, SectionHeader, Segmented, TextField } from '@/components/ui';
import { FUEL_LEVELS } from '@/constants/shift';
import { useNow } from '@/hooks/useNow';
import { useSession } from '@/hooks/useSession';
import { useShiftControls } from '@/hooks/useShiftControls';
import { formatDistance, formatDuration } from '@/lib/format';
import { colors, spacing, typography } from '@/theme';

// Accept "12,5" as well as "12.5": drivers type on whatever keyboard their phone has.
const toNumber = (text) => (text.trim() === '' ? null : Number(text.replace(',', '.')));

/**
 * The end-of-shift log: odometer and fuel, then the shift closes and its summary opens.
 */
export default function EndShiftScreen() {
    const router = useRouter();
    const { driver } = useSession();
    const { end, busy, error } = useShiftControls();
    const [odometer, setOdometer] = useState('');
    const [fuelLevel, setFuelLevel] = useState(null);
    const [litres, setLitres] = useState('');
    const [note, setNote] = useState('');
    const [showErrors, setShowErrors] = useState(false);
    const now = useNow(30000);

    const shift = driver?.active_shift;
    const lastOdometer = driver?.truck?.odometer_km ?? null;
    const odometerKm = toNumber(odometer);
    const litresValue = toNumber(litres);

    const odometerError =
        odometerKm === null ? 'Enter the odometer reading.' : !Number.isFinite(odometerKm) || odometerKm < 0 ? 'Enter a number.' : lastOdometer !== null && odometerKm < lastOdometer ? `Lower than the last reading (${lastOdometer} km).` : null;
    const litresError = litresValue !== null && (!Number.isFinite(litresValue) || litresValue < 0 || litresValue > 1000) ? 'Enter the litres added, or leave it empty.' : null;
    const fuelError = fuelLevel ? null : 'Choose the fuel gauge level.';

    const finish = async () => {
        const ended = await end({ odometer_km: odometerKm, fuel_level: fuelLevel, fuel_litres: litresValue, note: note.trim() || null });
        if (ended) router.replace({ pathname: '/shift/[id]', params: { id: String(ended.id), ended: '1' } });
    };

    const submit = () => {
        if (odometerError || litresError || fuelError) {
            setShowErrors(true);
            return;
        }

        Alert.alert('End shift?', 'Location sharing stops and your shift is closed.', [
            { text: 'Keep driving', style: 'cancel' },
            { text: 'End shift', style: 'destructive', onPress: finish },
        ]);
    };

    if (!shift) {
        return (
            <View style={[styles.page, styles.content]}>
                <Text style={typography.heading}>No shift running.</Text>
                <Button title="Close" variant="secondary" onPress={() => router.back()} />
            </View>
        );
    }

    const elapsed = Math.max(0, (now - new Date(shift.started_at).getTime()) / 1000);

    return (
        <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                <Card style={styles.metrics}>
                    <Metric label="On shift" value={formatDuration(elapsed)} />
                    <Metric label="Driven" value={formatDistance(shift.distance_metres)} />
                    <Metric label="Emptied" value={String(shift.bins_emptied ?? 0)} />
                </Card>

                <TextField
                    label="Odometer (km)"
                    icon="odometer"
                    placeholder={lastOdometer !== null ? `Last: ${lastOdometer}` : 'e.g. 48213'}
                    keyboardType="decimal-pad"
                    value={odometer}
                    onChangeText={setOdometer}
                    error={showErrors ? odometerError : null}
                />

                <View>
                    <SectionHeader title="Fuel gauge" />
                    <Segmented options={FUEL_LEVELS} value={fuelLevel} onChange={setFuelLevel} />
                    {showErrors && fuelError && <Text style={styles.error}>{fuelError}</Text>}
                </View>

                <TextField label="Fuel added this shift (litres, optional)" icon="fuel" placeholder="0" keyboardType="decimal-pad" value={litres} onChangeText={setLitres} error={showErrors ? litresError : null} />

                <TextField label="Notes for your admin (optional)" placeholder="Anything to hand over…" multiline maxLength={1000} value={note} onChangeText={setNote} />

                <ErrorBanner message={error} />

                <Button title="End shift" icon="stop" onPress={submit} loading={busy} />
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

function Metric({ label, value }) {
    return (
        <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={styles.metricValue}>{value}</Text>
            <Text style={typography.caption}>{label}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    page: { flex: 1, backgroundColor: colors.page },
    content: { padding: spacing.lg, gap: spacing.xl, paddingBottom: spacing.xxxl },
    metrics: { flexDirection: 'row' },
    metricValue: { fontSize: 18, fontWeight: '800', color: colors.ink },
    error: { color: colors.critical, fontSize: 12, marginTop: spacing.xs },
});
