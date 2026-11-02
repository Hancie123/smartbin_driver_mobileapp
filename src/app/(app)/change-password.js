import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import { Button, Card, ErrorBanner, TextField } from '@/components/ui';
import { driverApi } from '@/services/driverApi';
import { colors, spacing, typography } from '@/theme';

export default function ChangePasswordScreen() {
    const router = useRouter();
    const [current, setCurrent] = useState('');
    const [password, setPassword] = useState('');
    const [confirmation, setConfirmation] = useState('');
    const [errors, setErrors] = useState({});
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);

    const mismatch = confirmation.length > 0 && password !== confirmation;

    const save = async () => {
        setBusy(true);
        setError(null);
        setErrors({});
        try {
            await driverApi.changePassword({ current_password: current, password, password_confirmation: confirmation });
            Alert.alert('Password changed', 'Use your new password next time you sign in.');
            router.back();
        } catch (e) {
            if (e.errors && Object.keys(e.errors).length) {
                setErrors(Object.fromEntries(Object.entries(e.errors).map(([field, messages]) => [field, messages[0]])));
            } else {
                setError(e.message);
            }
        } finally {
            setBusy(false);
        }
    };

    return (
        <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                <Card style={{ gap: spacing.lg }}>
                    <TextField label="Current password" icon="lock" secure autoComplete="current-password" value={current} onChangeText={setCurrent} error={errors.current_password} />
                    <TextField label="New password" icon="lock" secure autoComplete="new-password" value={password} onChangeText={setPassword} error={errors.password} />
                    <TextField label="Confirm new password" icon="lock" secure autoComplete="new-password" value={confirmation} onChangeText={setConfirmation} error={mismatch ? 'Passwords do not match.' : undefined} />
                    <Text style={typography.caption}>Use at least 8 characters. Other phones you are signed in on stay signed in.</Text>
                </Card>
                <ErrorBanner message={error} />
                <Button title="Update password" onPress={save} loading={busy} disabled={!current || !password || mismatch || !confirmation} />
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    page: { flex: 1, backgroundColor: colors.page },
    content: { padding: spacing.lg, gap: spacing.lg },
});
