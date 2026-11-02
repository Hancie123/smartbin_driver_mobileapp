import { Text, View } from 'react-native';
import { initials } from '@/lib/format';
import { colors } from '@/theme';

export default function Avatar({ name, size = 44, inverted = false }) {
    return (
        <View
            style={{
                width: size,
                height: size,
                borderRadius: size / 2,
                backgroundColor: inverted ? colors.surfaceAlt : colors.brand,
                alignItems: 'center',
                justifyContent: 'center',
            }}
        >
            <Text style={{ color: inverted ? colors.ink : colors.onBrand, fontWeight: '800', fontSize: size * 0.38 }}>{initials(name)}</Text>
        </View>
    );
}
