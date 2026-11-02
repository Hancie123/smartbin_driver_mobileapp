import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, ErrorBanner, Icon, TextField } from '@/components/ui';
import { APP_VERSION, SUPPORT_MESSAGE } from '@/constants/config';
import { useSession } from '@/hooks/useSession';
import { colors, radius, shadow, spacing, typography } from '@/theme';

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

const LOGO = require('../../assets/logo.png');

export default function SignInScreen() {
    const { signIn } = useSession();
    const passwordRef = useRef(null);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState(null);
    const [fieldErrors, setFieldErrors] = useState({});
    const [busy, setBusy] = useState(false);

    const submit = async () => {
        const errors = {};
        if (!EMAIL_PATTERN.test(email.trim())) errors.email = 'Enter a valid email address.';
        if (!password) errors.password = 'Enter your password.';
        setFieldErrors(errors);
        if (Object.keys(errors).length) return;

        setBusy(true);
        setError(null);
        try {
            await signIn(email.trim(), password);
        } catch (e) {
            setError(e.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <View style={styles.page}>
            <StatusBar style="light" />
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
                <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" bounces={false}>
                    <SafeAreaView edges={['top']} style={styles.hero}>
                        <View style={styles.logo}>
                            <Image source={LOGO} style={styles.logoImage} resizeMode="contain" accessibilityLabel="Smart Bin logo" />
                        </View>
                        <Text style={styles.brand}>Smart Bin</Text>
                        <Text style={styles.tagline}>Driver · Collection rounds made simple</Text>
                    </SafeAreaView>

                    <View style={styles.card}>
                        <Text style={typography.title}>Welcome back</Text>
                        <Text style={[typography.caption, { marginTop: 4, marginBottom: spacing.xl }]}>Sign in with the account your fleet admin created for you.</Text>

                        <View style={{ gap: spacing.lg }}>
                            <TextField
                                label="Email"
                                icon="email"
                                placeholder="you@company.com"
                                autoCapitalize="none"
                                autoComplete="email"
                                keyboardType="email-address"
                                textContentType="emailAddress"
                                returnKeyType="next"
                                value={email}
                                onChangeText={setEmail}
                                onSubmitEditing={() => passwordRef.current?.focus()}
                                error={fieldErrors.email}
                            />
                            <TextField
                                ref={passwordRef}
                                label="Password"
                                icon="lock"
                                placeholder="Your password"
                                secure
                                autoComplete="password"
                                textContentType="password"
                                returnKeyType="go"
                                value={password}
                                onChangeText={setPassword}
                                onSubmitEditing={submit}
                                error={fieldErrors.password}
                            />

                            <ErrorBanner message={error} />

                            <Button title="Sign in" onPress={submit} loading={busy} style={{ marginTop: spacing.xs }} />
                        </View>

                        <View style={styles.help}>
                            <Icon name="info" size={16} color={colors.muted} />
                            <Text style={[typography.caption, { flex: 1 }]}>{SUPPORT_MESSAGE}</Text>
                        </View>
                    </View>

                    <View style={styles.footer}>
                        <Text style={styles.footerText}>Version {APP_VERSION}</Text>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </View>
    );
}

const styles = StyleSheet.create({
    page: { flex: 1, backgroundColor: colors.page },
    hero: { alignItems: 'center', paddingTop: spacing.xxxl, paddingBottom: spacing.xxxl },
    logo: { width: 88, height: 88, borderRadius: 24, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg, ...shadow },
    logoImage: { width: 64, height: 64 },
    brand: { color: colors.white, fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
    tagline: { color: 'rgba(255, 255, 255, 0.8)', fontSize: 14, marginTop: 4, fontWeight: '500' },
    scroll: { flexGrow: 1, paddingHorizontal: spacing.xl, paddingBottom: spacing.xxl },
    card: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.xxl, borderWidth: 1, borderColor: colors.border },
    help: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xl, paddingTop: spacing.lg, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
    footer: { alignItems: 'center', marginTop: 'auto', paddingTop: spacing.xxl },
    footerText: { color: colors.subtle, fontSize: 11 },
});
