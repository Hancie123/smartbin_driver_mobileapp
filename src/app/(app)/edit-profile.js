import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import { Button, Card, ErrorBanner, TextField } from '@/components/ui';
import { useSession } from '@/hooks/useSession';
import { driverApi } from '@/services/driverApi';
import { colors, spacing, typography } from '@/theme';

/**
 * The driver keeps their contact phone up to date. Name and email are managed by admins.
 */
export default function EditProfileScreen() {
    const router = useRouter();
    const { driver, setDriver } = useSession();
    const [phone, setPhone] = useState(driver?.phone ?? '');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);

    const save = async () => {
        setBusy(true);
        setError(null);
        try {
            const { data } = await driverApi.updateProfile({ phone: phone.trim() || null });
            setDriver(data);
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
                <Card style={{ gap: spacing.lg }}>
                    <TextField label="Full name" icon="profile" value={driver?.name} editable={false} />
                    <TextField label="Email" icon="email" value={driver?.email} editable={false} />
                    <TextField label="Phone" icon="phone" placeholder="+27 82 000 0000" keyboardType="phone-pad" autoComplete="tel" maxLength={30} value={phone} onChangeText={setPhone} />
                    <Text style={typography.caption}>Dispatch uses your phone number to reach you during a shift. Ask your admin to change your name or email.</Text>
                </Card>
                <ErrorBanner message={error} />
                <Button title="Save changes" onPress={save} loading={busy} disabled={phone.trim() === (driver?.phone ?? '')} />
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    page: { flex: 1, backgroundColor: colors.page },
    content: { padding: spacing.lg, gap: spacing.lg },
});
