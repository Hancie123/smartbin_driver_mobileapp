import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '@/theme';

/**
 * The driver's shift status. These are the only colours in the app, so the driver can tell at
 * a glance whether dispatch can see the truck.
 */
export const SHIFT_STATUS = {
    live: { label: 'On shift · Live', color: '#22C55E' },
    paused: { label: 'On shift · GPS paused', color: '#F59E0B' },
    break: { label: 'On break · Tracking paused', color: '#60A5FA' },
    off: { label: 'Off duty', color: colors.subtle },
};

export const shiftStatus = (shift, tracking) => (shift ? (shift.break_started_at ? 'break' : tracking ? 'live' : 'paused') : 'off');

/** A dot in the status colour; live pulses with a glow. */
export default function StatusDot({ status, size = 10 }) {
    const [pulse] = useState(() => new Animated.Value(0));
    const live = status === 'live';
    const color = SHIFT_STATUS[status].color;

    useEffect(() => {
        if (!live) return;
        const loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1600, easing: Easing.out(Easing.ease), useNativeDriver: true }));
        loop.start();

        return () => {
            loop.stop();
            pulse.setValue(0);
        };
    }, [live, pulse]);

    const dot = { width: size, height: size, borderRadius: size / 2, backgroundColor: color };

    return (
        <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
            {live && (
                <Animated.View
                    style={[
                        dot,
                        styles.glow,
                        { opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.6, 0] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 2.6] }) }] },
                    ]}
                />
            )}
            <View style={[dot, live && { shadowColor: color, shadowOpacity: 0.9, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } }]} />
        </View>
    );
}

/** The status as a pill: dot and label. */
export function StatusPill({ status, label = SHIFT_STATUS[status].label, style }) {
    return (
        <View style={[styles.pill, style]}>
            <StatusDot status={status} />
            <Text style={styles.label}>{label}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    glow: { position: 'absolute' },
    pill: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 8, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill, backgroundColor: colors.overlay },
    label: { color: colors.white, fontSize: 12, fontWeight: '700' },
});
