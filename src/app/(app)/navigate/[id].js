import { useKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import NavigationMap from '@/components/map/NavigationMap';
import SosButton from '@/components/safety/SosButton';
import { Button, EmptyState, ErrorBanner, Icon, LoadingState } from '@/components/ui';
import { maneuverIcon } from '@/constants/navigation';
import { MAP_THEME_MODES, useMapTheme } from '@/hooks/useMapTheme';
import { useNow } from '@/hooks/useNow';
import { useTurnByTurn } from '@/hooks/useTurnByTurn';
import { useVoicePrompts } from '@/hooks/useVoicePrompts';
import { formatDistance, formatEta, formatTime } from '@/lib/format';
import { compassDirection } from '@/lib/geo';
import { driverApi } from '@/services/driverApi';
import { colors, radius, spacing, typography } from '@/theme';

/**
 * The app's own navigation to a bin: a full-screen map following the truck, the next turn at
 * the top, and the distance, time and arrival at the bottom. Turns are read out, the screen
 * stays on, and the map darkens after sunset. When the driver arrives they can mark the bin
 * emptied or report a problem without leaving the screen.
 */
export default function NavigateScreen() {
    const router = useRouter();
    const { id } = useLocalSearchParams();
    const { position, route, destination, progress, error, permissionDenied, rerouting, retry } = useTurnByTurn(id);
    const [follow, setFollow] = useState(true);
    const [collecting, setCollecting] = useState(false);
    const now = useNow(15000);
    const voice = useVoicePrompts({ route, progress, rerouting, destination });
    const mapTheme = useMapTheme(position);
    // The driver glances at the map rather than touching it; don't let the phone lock mid-route.
    useKeepAwake('navigation', { suppressDeactivateWarnings: true });

    if (permissionDenied) {
        return (
            <SafeAreaView style={styles.page}>
                <EmptyState icon="location" title="Location needed" message="Allow location access to navigate to this bin." actionLabel="Open settings" onAction={() => Linking.openSettings()} />
                <Button title="Close" variant="ghost" onPress={() => router.back()} />
            </SafeAreaView>
        );
    }

    if (!route) {
        return (
            <View style={styles.page}>
                {error ? (
                    <SafeAreaView style={{ padding: spacing.lg, gap: spacing.md }}>
                        <ErrorBanner message={error} onRetry={retry} />
                        <Button title="Close" variant="secondary" onPress={() => router.back()} />
                    </SafeAreaView>
                ) : (
                    <LoadingState label={position ? 'Finding the best route…' : 'Getting your location…'} />
                )}
            </View>
        );
    }

    const collect = () =>
        Alert.alert(`Mark ${destination.name} emptied?`, undefined, [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Emptied',
                onPress: async () => {
                    setCollecting(true);
                    try {
                        const result = await driverApi.collect(destination.id);
                        if (result.verified === false) Alert.alert('Flagged for review', result.message);
                        router.back();
                    } catch (e) {
                        Alert.alert('Not saved', e.message);
                    } finally {
                        setCollecting(false);
                    }
                },
            },
        ]);

    const endNavigation = () => router.back();

    return (
        <View style={styles.page}>
            <NavigationMap truck={position} destination={destination} geometry={route.geometry} passedIndex={progress?.passedIndex ?? 0} follow={follow} theme={mapTheme.theme} />

            <SafeAreaView edges={['top']} style={styles.top} pointerEvents="box-none">
                <Instruction route={route} progress={progress} rerouting={rerouting} />
                <View style={styles.mapButtons}>
                    <SosButton size={48} />
                    <View style={{ gap: spacing.sm }}>
                        <RoundButton icon={follow ? 'overview' : 'target'} label={follow ? 'Show whole route' : 'Follow truck'} onPress={() => setFollow((f) => !f)} active={!follow} />
                        <RoundButton icon={voice.enabled ? 'volume' : 'mute'} label={voice.enabled ? 'Mute voice guidance' : 'Turn on voice guidance'} onPress={voice.toggle} />
                        <RoundButton icon={MAP_THEME_MODES[mapTheme.mode].icon} label={MAP_THEME_MODES[mapTheme.mode].label} onPress={mapTheme.cycle} />
                    </View>
                </View>
            </SafeAreaView>

            <SafeAreaView edges={['bottom']} style={styles.sheet}>
                {error && <ErrorBanner message={error} onRetry={retry} />}

                {progress?.arrived ? (
                    <View style={{ gap: spacing.md }}>
                        <View style={styles.arrivedRow}>
                            <Icon name="arrive" size={28} color={colors.ink} />
                            <View style={{ flex: 1 }}>
                                <Text style={typography.title}>You have arrived</Text>
                                <Text style={typography.caption} numberOfLines={1}>
                                    {destination.name}
                                    {destination.address ? ` · ${destination.address}` : ''}
                                </Text>
                            </View>
                        </View>
                        <Button title="Mark emptied" icon="check" onPress={collect} loading={collecting} />
                        <View style={styles.row}>
                            <Button
                                title="Report problem"
                                icon="report"
                                variant="secondary"
                                size="md"
                                onPress={() => router.replace({ pathname: '/report', params: { binId: String(destination.id), name: destination.name } })}
                                style={{ flex: 1 }}
                            />
                            <Button title="Done" variant="secondary" size="md" onPress={endNavigation} style={{ flex: 1 }} />
                        </View>
                    </View>
                ) : (
                    <View style={styles.summaryRow}>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.eta}>{progress ? formatEta(progress.seconds) : '—'}</Text>
                            <Text style={typography.caption} numberOfLines={1}>
                                {progress ? `${formatDistance(progress.remaining)} · arrive ${formatTime(new Date(now + progress.seconds * 1000).toISOString())}` : 'Waiting for GPS…'}
                            </Text>
                            <Text style={[typography.caption, { color: colors.subtle, marginTop: 2 }]} numberOfLines={1}>
                                To {destination.name}
                            </Text>
                        </View>
                        <Button title="End" icon="close" variant="secondary" size="md" onPress={endNavigation} />
                    </View>
                )}
            </SafeAreaView>
        </View>
    );
}

/** The next maneuver, or the straight-line heading when the server has no road router. */
function Instruction({ route, progress, rerouting }) {
    if (rerouting) {
        return (
            <View style={styles.instruction}>
                <Icon name="refresh" size={30} color={colors.onBrand} />
                <Text style={styles.instructionText}>Re-planning route…</Text>
            </View>
        );
    }

    if (!progress) return null;

    if (route.road && progress.step) {
        return (
            <View style={styles.instruction}>
                <Icon name={maneuverIcon(progress.step.type, progress.step.modifier)} size={38} color={colors.onBrand} />
                <View style={{ flex: 1 }}>
                    <Text style={styles.instructionDistance}>{formatDistance(progress.toStep)}</Text>
                    <Text style={styles.instructionText} numberOfLines={2}>
                        {progress.step.instruction}
                    </Text>
                </View>
            </View>
        );
    }

    // No road data: point the way relative to the truck's heading. Without a heading (standing
    // still, weak GPS) any arrow could point the wrong way, so show the compass direction only.
    const known = progress.heading !== null && progress.heading !== undefined;

    return (
        <View style={styles.instruction}>
            {known ? (
                <View style={{ transform: [{ rotate: `${progress.bearing - progress.heading}deg` }] }}>
                    <Icon name="straight" size={38} color={colors.onBrand} />
                </View>
            ) : (
                <Icon name="target" size={38} color={colors.onBrand} />
            )}
            <View style={{ flex: 1 }}>
                <Text style={styles.instructionDistance}>{formatDistance(progress.remaining)}</Text>
                <Text style={styles.instructionText}>Head {compassDirection(progress.bearing)} to the bin</Text>
            </View>
        </View>
    );
}

function RoundButton({ icon, label, onPress, active }) {
    return (
        <Pressable onPress={onPress} accessibilityLabel={label} style={[styles.roundButton, active && { backgroundColor: colors.brand }]}>
            <Icon name={icon} size={22} color={active ? colors.onBrand : colors.ink} />
        </Pressable>
    );
}

const styles = StyleSheet.create({
    page: { flex: 1, backgroundColor: colors.page },
    top: { position: 'absolute', top: 0, left: 0, right: 0, padding: spacing.md, gap: spacing.sm },
    instruction: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, backgroundColor: colors.brand, borderRadius: radius.lg, padding: spacing.lg },
    instructionDistance: { color: colors.onBrand, fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
    instructionText: { color: colors.onBrand, fontSize: 16, fontWeight: '600' },
    mapButtons: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
    roundButton: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.borderStrong },
    sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, borderTopWidth: 1, borderColor: colors.border, padding: spacing.xl, gap: spacing.md },
    summaryRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    eta: { color: colors.ink, fontSize: 30, fontWeight: '800', letterSpacing: -0.6 },
    arrivedRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    row: { flexDirection: 'row', gap: spacing.sm },
});
