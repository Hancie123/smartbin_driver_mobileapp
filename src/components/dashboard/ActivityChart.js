import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, typography } from '@/theme';

const CHART_HEIGHT = 110;

/**
 * Bins emptied per day for the last week as a bar chart, today highlighted.
 *
 * @param {{ days: {date: string, bins_emptied: number}[] }} props
 */
export default function ActivityChart({ days }) {
    const max = Math.max(1, ...days.map((day) => day.bins_emptied));
    const today = days[days.length - 1]?.date;

    return (
        <View style={styles.chart}>
            {days.map((day) => {
                const isToday = day.date === today;
                const height = Math.max(4, (day.bins_emptied / max) * CHART_HEIGHT);
                const label = new Date(`${day.date}T12:00:00`).toLocaleDateString([], { weekday: 'narrow' });

                return (
                    <View key={day.date} style={styles.column}>
                        <Text style={[styles.count, isToday && { color: colors.brand }]}>{day.bins_emptied || ''}</Text>
                        <View style={[styles.bar, { height, backgroundColor: isToday ? colors.brand : day.bins_emptied ? colors.subtle : colors.border }]} />
                        <Text style={[typography.caption, styles.day, isToday && styles.today]}>{label}</Text>
                    </View>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    chart: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: CHART_HEIGHT + 44, gap: 8 },
    column: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 6 },
    bar: { width: '100%', maxWidth: 30, borderRadius: radius.sm },
    count: { fontSize: 11, fontWeight: '700', color: colors.muted },
    day: { fontSize: 12, fontWeight: '600' },
    today: { color: colors.brand, fontWeight: '800' },
});
