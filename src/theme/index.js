import { Platform } from 'react-native';

/**
 * Design tokens for the driver app. Every screen and component styles itself from these, so
 * the look stays consistent and can be changed in one place.
 */
// Black and white only: a black page, near-black surfaces, white for text and primary actions,
// and greys for everything in between. Status is told apart by brightness and labels, not hue.
export const colors = {
    brand: '#FFFFFF',
    onBrand: '#000000',
    brandSoft: '#1C1C1C',

    ink: '#FFFFFF',
    ink2: '#D4D4D4',
    muted: '#A3A3A3',
    subtle: '#737373',

    page: '#000000',
    surface: '#0F0F0F',
    surfaceAlt: '#171717',
    border: '#262626',
    borderStrong: '#404040',

    good: '#FFFFFF',
    goodSoft: '#1C1C1C',
    warning: '#D4D4D4',
    warningSoft: '#262626',
    critical: '#FFFFFF',
    criticalSoft: '#262626',
    info: '#E5E5E5',
    infoSoft: '#1C1C1C',

    white: '#FFFFFF',
    black: '#000000',
    overlay: 'rgba(255, 255, 255, 0.08)',
};

/** Bin fill levels as shades: the fuller the bin, the brighter. */
export const fillShades = { full: '#FFFFFF', nearly_full: '#A3A3A3', ok: '#5C5C5C' };

/** Text that reads on top of a fill shade. */
export const onFillShade = (level) => (level === 'ok' || !fillShades[level] ? colors.white : colors.black);

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 };

export const radius = { sm: 8, md: 12, lg: 16, xl: 22, pill: 999 };

export const typography = {
    display: { fontSize: 28, fontWeight: '800', color: colors.ink, letterSpacing: -0.6 },
    title: { fontSize: 22, fontWeight: '700', color: colors.ink, letterSpacing: -0.3 },
    heading: { fontSize: 17, fontWeight: '600', color: colors.ink },
    body: { fontSize: 15, color: colors.ink2, lineHeight: 21 },
    caption: { fontSize: 13, color: colors.muted },
    overline: { fontSize: 11, fontWeight: '700', color: colors.muted, letterSpacing: 0.8, textTransform: 'uppercase' },
};

// Shadows don't show on black; surfaces are separated by their border instead.
export const shadow = Platform.select({
    ios: { shadowColor: colors.black, shadowOpacity: 0.4, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
    default: {},
});

/** Tone name → foreground and background colours, shared by badges, icons and banners. */
export const tones = {
    brand: { fg: colors.brand, bg: colors.brandSoft },
    good: { fg: colors.good, bg: colors.goodSoft },
    warning: { fg: colors.warning, bg: colors.warningSoft },
    // The most urgent state is inverted (black on white) so it stands out without colour.
    critical: { fg: colors.black, bg: colors.white },
    info: { fg: colors.info, bg: colors.infoSoft },
    neutral: { fg: colors.ink2, bg: colors.surfaceAlt },
};
