import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import { useSession } from '@/hooks/useSession';
import { callDispatch, currentPosition, sendIncident, textDispatch } from '@/services/dispatch';

/**
 * The SOS flow: confirm, then send an SOS with the truck's location. If the server can't be
 * reached the driver is offered a call or a text to dispatch with the location instead, so
 * an emergency never dead-ends on a network error.
 */
export function useSos() {
    const router = useRouter();
    const { driver } = useSession();
    const [sending, setSending] = useState(false);

    const sendSos = useCallback(async () => {
        setSending(true);
        try {
            const { position } = await sendIncident({ kind: 'sos' });
            Alert.alert(
                'SOS sent',
                position ? 'Dispatch has been alerted with your location. Stay safe; they will contact you.' : 'Dispatch has been alerted, but your location could not be found. Call them to say where you are.',
                [
                    { text: 'Call dispatch', onPress: () => callDispatch(driver) },
                    { text: 'OK', style: 'cancel' },
                ],
            );
        } catch (e) {
            const position = await currentPosition();
            Alert.alert('SOS not sent', `${e.message}\n\nCall or text dispatch instead.`, [
                { text: 'Call dispatch', onPress: () => callDispatch(driver) },
                { text: 'Text my location', onPress: () => textDispatch(driver, `SOS from ${driver?.name ?? 'driver'}${driver?.truck ? ` (${driver.truck.plate})` : ''}. I need help.`, position) },
                { text: 'Cancel', style: 'cancel' },
            ]);
        } finally {
            setSending(false);
        }
    }, [driver]);

    const open = useCallback(
        () =>
            Alert.alert('Emergency', 'Send an SOS with your location to dispatch, or report an incident.', [
                { text: 'Send SOS', style: 'destructive', onPress: sendSos },
                { text: 'Report an incident', onPress: () => router.push('/incident') },
                { text: 'Cancel', style: 'cancel' },
            ]),
        [router, sendSos],
    );

    return { open, sending };
}
