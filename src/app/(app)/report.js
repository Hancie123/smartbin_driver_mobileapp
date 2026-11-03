import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Card, ErrorBanner, Icon, SectionHeader, TextField } from '@/components/ui';
import { REPORT_KINDS } from '@/constants/bins';
import { driverApi } from '@/services/driverApi';
import { colors, radius, spacing, typography } from '@/theme';

// Wide enough for an admin to see the problem, small enough (a few hundred KB) to upload over a
// weak mobile signal. A full-size phone photo is several MB and often fails to send.
const PHOTO_MAX_WIDTH = 1600;
const PHOTO_QUALITY = 0.7;

/** The photo shrunk for upload, as the multipart field `upload()` sends. */
async function uploadablePhoto(photo) {
    let image = await ImageManipulator.manipulate(photo.uri).renderAsync();
    if (image.width > PHOTO_MAX_WIDTH) {
        image = await ImageManipulator.manipulate(image).resize({ width: PHOTO_MAX_WIDTH, height: null }).renderAsync();
    }
    const saved = await image.saveAsync({ compress: PHOTO_QUALITY, format: SaveFormat.JPEG });

    return { uri: saved.uri, name: 'bin.jpg', type: 'image/jpeg' };
}

/**
 * Report a problem at a bin with a photo from the camera. It reaches the admins as an alert.
 */
export default function ReportScreen() {
    const router = useRouter();
    const { binId, name } = useLocalSearchParams();
    const [kind, setKind] = useState('overflowing');
    const [note, setNote] = useState('');
    const [photo, setPhoto] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);

    const takePhoto = async () => {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
            Alert.alert('Camera needed', 'Allow camera access to attach a photo.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Open settings', onPress: () => Linking.openSettings() },
            ]);
            return;
        }

        const result = await ImagePicker.launchCameraAsync({ mediaTypes: 'images', quality: 0.6, allowsEditing: false });
        if (!result.canceled) setPhoto(result.assets[0]);
    };

    const send = async () => {
        setBusy(true);
        setError(null);
        try {
            await driverApi.report(binId, {
                kind,
                note: note.trim() || null,
                photo: photo ? await uploadablePhoto(photo) : null,
            });
            Alert.alert('Report sent', 'Your admin has been alerted. You can follow it under Activity › Reports.');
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
                    <Text style={typography.overline}>Bin</Text>
                    <Text style={typography.title}>{name}</Text>
                </View>

                <View>
                    <SectionHeader title="What’s wrong?" />
                    <View style={styles.kinds}>
                        {REPORT_KINDS.map((option) => {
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

                <View>
                    <SectionHeader title="Photo" actionLabel={photo ? 'Retake' : undefined} onAction={takePhoto} />
                    <Card onPress={takePhoto} padded={false} style={styles.photo}>
                        {photo ? (
                            <Image source={{ uri: photo.uri }} style={styles.image} resizeMode="cover" />
                        ) : (
                            <View style={styles.placeholder}>
                                <Icon name="camera" size={32} color={colors.brand} />
                                <Text style={typography.heading}>Take a photo</Text>
                                <Text style={typography.caption}>Helps your admin see the problem</Text>
                            </View>
                        )}
                    </Card>
                </View>

                <TextField label="Notes (optional)" placeholder="Describe the problem…" multiline maxLength={1000} value={note} onChangeText={setNote} />

                <ErrorBanner message={error} />

                <Button title="Send report" icon="report" onPress={send} loading={busy} />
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
    kindLabel: { fontWeight: '700', color: colors.ink, fontSize: 14 },
    photo: { overflow: 'hidden' },
    image: { width: '100%', height: 240 },
    placeholder: { alignItems: 'center', justifyContent: 'center', gap: 6, height: 180, borderRadius: radius.lg, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.border, margin: 6 },
});
