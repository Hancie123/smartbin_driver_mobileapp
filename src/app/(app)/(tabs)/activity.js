import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import CollectionItem from '@/components/activity/CollectionItem';
import ReportItem from '@/components/activity/ReportItem';
import ShiftItem from '@/components/activity/ShiftItem';
import { Card, EmptyState, ErrorBanner, LoadingState, Segmented } from '@/components/ui';
import { usePaginated } from '@/hooks/usePaginated';
import { driverApi } from '@/services/driverApi';
import { colors, spacing, typography } from '@/theme';

const TABS = [
    { value: 'shifts', label: 'Shifts' },
    { value: 'collections', label: 'Collections' },
    { value: 'reports', label: 'Reports' },
];

const EMPTY = {
    shifts: { icon: 'truck', title: 'No shifts yet', message: 'Your shifts appear here once you start driving.' },
    collections: { icon: 'bins', title: 'No collections yet', message: 'Bins you mark as emptied appear here.' },
    reports: { icon: 'report', title: 'No reports', message: 'Problems you report at a bin appear here with their status.' },
};

/**
 * The driver's history: shifts, bins emptied and reported problems.
 */
export default function ActivityScreen() {
    const router = useRouter();
    // The selected list lives in the URL, so the dashboard can link straight to it.
    const { tab: param } = useLocalSearchParams();
    const tab = TABS.some((option) => option.value === param) ? param : 'shifts';

    return (
        <SafeAreaView style={styles.page} edges={['top']}>
            <View style={styles.header}>
                <Text style={typography.display}>Activity</Text>
                <Segmented options={TABS} value={tab} onChange={(value) => router.setParams({ tab: value })} />
            </View>
            <HistoryList key={tab} kind={tab} />
        </SafeAreaView>
    );
}

function HistoryList({ kind }) {
    const fetchPage = useCallback((page) => driverApi[kind](page), [kind]);
    const { items, total, error, loading, refreshing, loadingMore, refresh, loadMore } = usePaginated(fetchPage);

    if (loading) return <LoadingState />;

    const collections = kind === 'collections';

    return (
        <FlatList
            data={collections ? (items.length ? [{ id: 'all', items }] : []) : items}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.list}
            refreshing={refreshing}
            onRefresh={refresh}
            onEndReached={loadMore}
            onEndReachedThreshold={0.4}
            ListHeaderComponent={
                <View style={{ gap: spacing.sm }}>
                    <ErrorBanner message={error} onRetry={refresh} />
                    {total > 0 && <Text style={typography.caption}>{total} total</Text>}
                </View>
            }
            renderItem={({ item }) => {
                if (collections) {
                    return (
                        <Card style={{ paddingVertical: spacing.xs }}>
                            {item.items.map((collection, index) => (
                                <CollectionItem key={collection.id} collection={collection} last={index === item.items.length - 1} />
                            ))}
                        </Card>
                    );
                }

                return kind === 'shifts' ? <ShiftItem shift={item} /> : <ReportItem report={item} />;
            }}
            ListEmptyComponent={<EmptyState {...EMPTY[kind]} />}
            ListFooterComponent={loadingMore ? <ActivityIndicator color={colors.brand} style={{ marginVertical: spacing.lg }} /> : null}
        />
    );
}

const styles = StyleSheet.create({
    page: { flex: 1, backgroundColor: colors.page },
    header: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.md, gap: spacing.md },
    list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md },
});
