import { View } from 'react-native';
import { tones } from '@/theme';
import Icon from './Icon';

/** An icon on a soft tinted circle, for list rows and stat tiles. */
export default function IconBubble({ name, tone = 'brand', size = 40 }) {
    const { fg, bg } = tones[tone] ?? tones.brand;

    return (
        <View style={{ width: size, height: size, borderRadius: size / 2.6, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={name} size={size * 0.5} color={fg} />
        </View>
    );
}
