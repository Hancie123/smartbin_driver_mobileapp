import * as Print from 'expo-print';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useCallback, useRef, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { Badge, Button, Card, ErrorBanner, Icon, LoadingState, SectionHeader } from '@/components/ui';
import { useRequest } from '@/hooks/useRequest';
import { useSession } from '@/hooks/useSession';
import { shiftFigures, shiftHours, shiftReportHtml, shiftTitle } from '@/lib/shiftReport';
import { driverApi } from '@/services/driverApi';
import { colors, radius, spacing, typography } from '@/theme';

/**
 * One shift's summary: time, breaks, distance, bins, the vehicle check and the fuel and
 * odometer log. Opens right after the shift ends and from Activity › Shifts, and exports as an
 * image or a PDF to share with the fleet office.
 */
export default function ShiftSummaryScreen() {
    const router = useRouter();
    const { id, ended } = useLocalSearchParams();
    const { driver } = useSession();
    const fetchShift = useCallback(() => driverApi.shift(id), [id]);
    const { data, error, loading, refreshing, refresh } = useRequest(fetchShift);
    const [exporting, setExporting] = useState(null);
    const summary = useRef(null);

    const shift = data?.data;

    const share = async (kind, makeFile) => {
        setExporting(kind);
        try {
            if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing isn’t available on this phone.');
            const { uri, mimeType, UTI } = await makeFile();
            await Sharing.shareAsync(uri, { mimeType, UTI, dialogTitle: 'Share shift summary' });
        } catch (e) {
            Alert.alert('Export failed', e.message);
        } finally {
            setExporting(null);
        }
    };

    const exportImage = () =>
        share('image', async () => ({
            uri: await captureRef(summary, { format: 'png', quality: 1, result: 'tmpfile' }),
            mimeType: 'image/png',
            UTI: 'public.png',
        }));

    const exportPdf = () =>
        share('pdf', async () => {
            const { uri } = await Print.printToFileAsync({ html: shiftReportHtml(shift, driver) });

            return { uri, mimeType: 'application/pdf', UTI: 'com.adobe.pdf' };
        });

    if (loading) return <LoadingState />;

    if (!shift) {
        return (
            <View style={[styles.page, styles.content]}>
                <ErrorBanner message={error ?? 'Shift not found.'} onRetry={refresh} />
            </View>
        );
    }

    const { metrics, vehicle, checklist } = shiftFigures(shift);
    const truck = shift.truck ?? driver?.truck;

    return (
        <ScrollView style={styles.page} contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.brand} />}>
            {/* Everything in here is what "Save image" captures; the background keeps the PNG opaque. */}
            <View ref={summary} collapsable={false} style={styles.capture}>
                <View style={styles.hero}>
                    {ended ? (
                        <View style={styles.done}>
                            <Icon name="check" size={18} color={colors.onBrand} />
                            <Text style={styles.doneText}>Shift complete</Text>
                        </View>
                    ) : null}
                    <Text style={typography.title}>{shiftTitle(shift)}</Text>
                    <Text style={typography.caption}>
                        {shiftHours(shift)}
                        {truck ? ` · ${truck.name} · ${truck.plate}` : ''}
                    </Text>
                    {driver?.name ? <Text style={[typography.caption, { color: colors.subtle }]}>{driver.name}</Text> : null}
                </View>

                <View style={styles.grid}>
                    {metrics.map((metric) => (
                        <Figure key={metric.label} {...metric} />
                    ))}
                </View>

                <View>
                    <SectionHeader title="Vehicle" />
                    <View style={styles.grid}>
                        {vehicle.map((row) => (
                            <Figure key={row.label} {...row} wide />
                        ))}
                    </View>
                </View>

                <View>
                    <SectionHeader title="Pre-shift check" />
                    <Card padded={false}>
                        {checklist.length ? (
                            checklist.map((entry, index) => (
                                <View key={entry.label} style={[styles.checkRow, index < checklist.length - 1 && styles.divider]}>
                                    <View style={{ flex: 1, gap: 2 }}>
                                        <Text style={styles.checkLabel}>{entry.label}</Text>
                                        {entry.note ? <Text style={typography.caption}>{entry.note}</Text> : null}
                                    </View>
                                    <Badge label={entry.ok ? 'OK' : 'Problem'} tone={entry.ok ? 'good' : 'critical'} />
                                </View>
                            ))
                        ) : (
                            <Text style={[typography.caption, { padding: spacing.lg }]}>No vehicle check recorded.</Text>
                        )}
                    </Card>
                </View>

                {shift.end_note ? (
                    <View>
                        <SectionHeader title="Handover notes" />
                        <Card>
                            <Text style={typography.body}>{shift.end_note}</Text>
                        </Card>
                    </View>
                ) : null}
            </View>

            <View style={styles.actions}>
                <Button title="Save image" icon="image" variant="secondary" size="md" onPress={exportImage} loading={exporting === 'image'} disabled={!!exporting} style={{ flex: 1 }} />
                <Button title="Export PDF" icon="pdf" variant="secondary" size="md" onPress={exportPdf} loading={exporting === 'pdf'} disabled={!!exporting} style={{ flex: 1 }} />
            </View>

            {ended ? <Button title="Done" onPress={() => router.back()} /> : null}
        </ScrollView>
    );
}

function Figure({ label, value, wide }) {
    return (
        <View style={[styles.figure, { flexBasis: wide ? '45%' : '30%' }]}>
            <Text style={styles.figureValue} numberOfLines={1} adjustsFontSizeToFit>
                {value}
            </Text>
            <Text style={styles.figureLabel} numberOfLines={1}>
                {label}
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    page: { flex: 1, backgroundColor: colors.page },
    content: { padding: spacing.lg, gap: spacing.xl, paddingBottom: spacing.xxxl },
    capture: { gap: spacing.xl, backgroundColor: colors.page, paddingVertical: spacing.sm },
    hero: { gap: 4 },
    done: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill, backgroundColor: colors.brand, marginBottom: spacing.sm },
    doneText: { color: colors.onBrand, fontWeight: '800', fontSize: 12 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    figure: { flexGrow: 1, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
    figureValue: { color: colors.ink, fontSize: 17, fontWeight: '800' },
    figureLabel: { color: colors.muted, fontSize: 11, fontWeight: '600', marginTop: 2, textTransform: 'uppercase', letterSpacing: 0.4 },
    checkRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, paddingHorizontal: spacing.lg },
    divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
    checkLabel: { fontSize: 15, fontWeight: '600', color: colors.ink },
});
