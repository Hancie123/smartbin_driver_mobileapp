import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar, Badge, Button, Card, EmptyState, ListRow, SectionHeader, StatusPill, shiftStatus } from '@/components/ui';
import { API_URL, APP_VERSION } from '@/constants/config';
import { useSession } from '@/hooks/useSession';
import { driverApi } from '@/services/driverApi';
import { notificationsAllowed } from '@/services/push';
import { flushPositions, isTracking, permissionStatus } from '@/services/tracking';
import { colors, spacing, typography } from '@/theme';

const LOCATION_LABELS = {
    background: { value: 'Always', tone: 'good' },
    foreground: { value: 'While using', tone: 'warning' },
    denied: { value: 'Off', tone: 'critical' },
};

export default function ProfileScreen() {
    const router = useRouter();
    const { driver, signOut, refresh } = useSession();
    const [location, setLocation] = useState(null);
    const [notifications, setNotifications] = useState(null);
    const [signingOut, setSigningOut] = useState(false);
    const [tracking, setTracking] = useState(false);

    // Permissions can change in system settings while the app is in the background.
    useFocusEffect(
        useCallback(() => {
            permissionStatus().then(setLocation).catch(() => setLocation('denied'));
            notificationsAllowed().then(setNotifications);
            isTracking().then(setTracking);
        }, []),
    );

    if (!driver) return null;

    const finishSignOut = async () => {
        setSigningOut(true);
        await signOut();
    };

    // Tracking needs the sign-in token, so a shift left open after signing out would show a frozen truck.
    const endShiftAndSignOut = async () => {
        setSigningOut(true);
        try {
            await flushPositions();
            await driverApi.endShift();
        } catch (e) {
            setSigningOut(false);
            Alert.alert('Shift not ended', `${e.message}

If you sign out anyway, your shift stays open but dispatch stops seeing your truck.`, [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Sign out anyway', style: 'destructive', onPress: finishSignOut },
            ]);
            return;
        }
        await finishSignOut();
    };

    const confirmSignOut = () =>
        driver.active_shift
            ? Alert.alert('End shift and sign out?', 'Location sharing stops when you sign out, so your shift is closed too.', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'End shift & sign out', style: 'destructive', onPress: endShiftAndSignOut },
              ])
            : Alert.alert('Sign out?', 'You will need your email and password to sign in again.', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Sign out', style: 'destructive', onPress: finishSignOut },
              ]);

    // Started without a connection: there's no profile to show, but the driver can still retry or sign out.
    if (driver.offline) {
        return (
            <SafeAreaView style={styles.page} edges={['top']}>
                <ScrollView contentContainerStyle={styles.content}>
                    <Text style={typography.display}>Profile</Text>
                    <EmptyState icon="offline" title="You’re offline" message="Your profile loads once you’re back online." actionLabel="Try again" onAction={() => refresh().catch(() => {})} />
                    <Button title="Sign out" icon="logout" variant="danger" onPress={confirmSignOut} loading={signingOut} />
                </ScrollView>
            </SafeAreaView>
        );
    }

    const locationLabel = LOCATION_LABELS[location];

    return (
        <SafeAreaView style={styles.page} edges={['top']}>
            <ScrollView contentContainerStyle={styles.content}>
                <Text style={typography.display}>Profile</Text>

                <Card style={styles.identity}>
                    <Avatar name={driver.name} size={64} />
                    <View style={{ flex: 1, gap: 4 }}>
                        <Text style={typography.title} numberOfLines={1}>
                            {driver.name}
                        </Text>
                        <Text style={typography.caption} numberOfLines={1}>
                            {driver.email}
                        </Text>
                        <StatusPill status={shiftStatus(driver.active_shift, tracking)} />
                    </View>
                </Card>

                <View>
                    <SectionHeader title="Assignment" />
                    <Card padded={false}>
                        <ListRow icon="zone" tone="brand" title="Zone" value={driver.zone?.name ?? 'All zones'} />
                        <ListRow icon="truck" tone="brand" title="Truck" value={driver.truck ? `${driver.truck.name} · ${driver.truck.plate}` : 'Not assigned'} />
                        <ListRow icon="phone" tone="brand" title="Phone" value={driver.phone || 'Not set'} onPress={() => router.push('/edit-profile')} last />
                    </Card>
                </View>

                <View>
                    <SectionHeader title="Permissions" />
                    <Card padded={false}>
                        <ListRow
                            icon="location"
                            tone="info"
                            title="Location"
                            subtitle={location === 'background' ? 'Your truck stays visible while the phone is locked.' : 'Choose “Allow all the time” for live tracking.'}
                            right={locationLabel ? <Badge label={locationLabel.value} tone={locationLabel.tone} /> : null}
                            onPress={() => Linking.openSettings()}
                        />
                        <ListRow
                            icon="bell"
                            tone="info"
                            title="Notifications"
                            subtitle="Bin full alerts and round changes."
                            right={notifications === null ? null : <Badge label={notifications ? 'On' : 'Off'} tone={notifications ? 'good' : 'critical'} />}
                            onPress={() => Linking.openSettings()}
                            last
                        />
                    </Card>
                </View>

                <View>
                    <SectionHeader title="Security" />
                    <Card padded={false}>
                        <ListRow icon="lock" tone="warning" title="Change password" onPress={() => router.push('/change-password')} last />
                    </Card>
                </View>

                <View>
                    <SectionHeader title="About" />
                    <Card padded={false}>
                        <ListRow icon="server" title="Server" value={API_URL.replace(/^https?:\/\//, '')} />
                        <ListRow icon="info" title="App version" value={APP_VERSION} last />
                    </Card>
                </View>

                <Button title="Sign out" icon="logout" variant="danger" onPress={confirmSignOut} loading={signingOut} />
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    page: { flex: 1, backgroundColor: colors.page },
    content: { padding: spacing.lg, gap: spacing.xl, paddingBottom: spacing.xxxl },
    identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
});
