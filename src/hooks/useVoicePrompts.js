import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Speech from 'expo-speech';
import { useCallback, useEffect, useRef, useState } from 'react';

const VOICE_KEY = 'smartbin.voice';

// Each maneuver is announced when it first comes up, then again as the truck closes in on it.
// A truck at 50 km/h covers 50 m in under 4 s, so "now" is spoken early enough to act on.
const NOW_METRES = 50;
const SOON_METRES = 200;
const PREPARE_METRES = 600;

const stageFor = (metres) => (metres <= NOW_METRES ? 3 : metres <= SOON_METRES ? 2 : metres <= PREPARE_METRES ? 1 : 0);

/** "200 metres", "1.5 kilometres": rounded the way a person would say it. */
function spokenDistance(metres) {
    if (metres < 1000) return `${Math.max(50, Math.round(metres / 50) * 50)} metres`;
    const km = Math.round(metres / 100) / 10;

    return `${km % 1 === 0 ? km.toFixed(0) : km} kilometre${km === 1 ? '' : 's'}`;
}

const lowerFirst = (text) => (text ? text[0].toLowerCase() + text.slice(1) : text);

/**
 * Spoken turn prompts for in-app navigation ("In 200 metres, turn left onto High Street"),
 * plus re-routing and arrival. The driver can mute them; the choice is remembered.
 */
export function useVoicePrompts({ route, progress, rerouting, destination }) {
    const [enabled, setEnabled] = useState(true);
    const announced = useRef(new Map());
    const lastRoute = useRef(null);
    const wasArrived = useRef(false);
    const wasRerouting = useRef(false);

    useEffect(() => {
        AsyncStorage.getItem(VOICE_KEY)
            .then((saved) => saved === 'off' && setEnabled(false))
            .catch(() => {});

        return () => {
            Speech.stop();
        };
    }, []);

    const toggle = useCallback(() => {
        setEnabled((current) => {
            const next = !current;
            AsyncStorage.setItem(VOICE_KEY, next ? 'on' : 'off').catch(() => {});
            if (!next) Speech.stop();
            else Speech.speak('Voice guidance on');

            return next;
        });
    }, []);

    // The newest prompt replaces anything still being read out: a stale turn is worse than none.
    const say = useCallback(
        (text) => {
            if (!enabled || !text) return;
            Speech.stop();
            Speech.speak(text, { rate: 1.0, useApplicationAudioSession: false });
        },
        [enabled],
    );

    useEffect(() => {
        if (rerouting && !wasRerouting.current) say('Re-planning route');
        wasRerouting.current = rerouting;
    }, [rerouting, say]);

    useEffect(() => {
        if (!route || !progress) return;

        // A new route (first plan or re-plan) starts the announcements over.
        if (lastRoute.current !== route) {
            lastRoute.current = route;
            announced.current = new Map();
        }

        if (progress.arrived) {
            if (!wasArrived.current) say(destination ? `You have arrived at ${destination.name}` : 'You have arrived');
            wasArrived.current = true;
            return;
        }
        wasArrived.current = false;

        const step = progress.step;
        if (!route.road || !step || progress.toStep === null) return;

        const stage = stageFor(progress.toStep);
        const previous = announced.current.get(step.index);
        if (previous !== undefined && stage <= previous) return;
        announced.current.set(step.index, stage);

        say(stage === 3 ? step.instruction : `In ${spokenDistance(progress.toStep)}, ${lowerFirst(step.instruction)}`);
    }, [route, progress, destination, say]);

    return { enabled, toggle };
}
