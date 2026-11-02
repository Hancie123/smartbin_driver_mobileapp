import { Text, View } from 'react-native';
import { colors, fillShades, onFillShade } from '@/theme';

/** The stop's place in the round on a circle shaded by how full the bin is. */
export default function StopNumber({ stop, size = 32 }) {
    return (
        <View
            style={{
                width: size,
                height: size,
                borderRadius: size / 2,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: fillShades[stop.fill_level] ?? colors.borderStrong,
            }}
        >
            <Text style={{ color: onFillShade(stop.fill_level), fontWeight: '800', fontSize: size * 0.42 }}>{stop.stop ?? '•'}</Text>
        </View>
    );
}
