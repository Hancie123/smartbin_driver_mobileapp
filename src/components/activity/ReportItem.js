import { StyleSheet, Text, View } from 'react-native';
import { Badge, Card, Icon, IconBubble } from '@/components/ui';
import { REPORT_KINDS, reportKindLabel } from '@/constants/bins';
import { formatRelative } from '@/lib/format';
import { colors, spacing, typography } from '@/theme';

export default function ReportItem({ report }) {
    const kind = REPORT_KINDS.find((option) => option.value === report.kind);
    const resolved = !!report.resolvedAt;

    return (
        <Card style={{ gap: spacing.sm }}>
            <View style={styles.header}>
                <IconBubble name={kind?.icon ?? 'report'} tone={resolved ? 'good' : 'warning'} size={38} />
                <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.title} numberOfLines={1}>
                        {reportKindLabel(report.kind)} · {report.bin?.name ?? 'Bin'}
                    </Text>
                    <Text style={typography.caption}>Reported {formatRelative(report.createdAt).toLowerCase()}</Text>
                </View>
                <Badge label={resolved ? 'Resolved' : 'Open'} tone={resolved ? 'good' : 'warning'} dot />
            </View>
            {report.note ? <Text style={typography.body}>{report.note}</Text> : null}
            {report.hasPhoto && (
                <View style={styles.photo}>
                    <Icon name="camera" size={14} color={colors.muted} />
                    <Text style={typography.caption}>Photo attached</Text>
                </View>
            )}
        </Card>
    );
}

const styles = StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    title: { fontSize: 15, fontWeight: '600', color: colors.ink },
    photo: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
