import { useRouter } from 'expo-router';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BinCard from '@/components/bins/BinCard';
import { EmptyState, ErrorBanner, LoadingState, Segmented, TextField } from '@/components/ui';
import { useRequest } from '@/hooks/useRequest';
import { useSession } from '@/hooks/useSession';
import { driverApi } from '@/services/driverApi';
import { colors, spacing, typography } from '@/theme';

const FILTERS = [
    { value: 'all', label: 'All' },
    { value: 'full', label: 'Full' },
    { value: 'nearly_full', label: 'Nearly full' },
    { value: 'ok', label: 'OK' },
    { value: 'offline', label: 'Offline' },
];

/**
 * Every bin in the driver's zone, fullest first, with search and fill filters.
 */
export default function BinsScreen() {
    const router = useRouter();
    const { driver } = useSession();
    const [filter, setFilter] = useState('all');
    const [search, setSearch] = useState('');
    const query = useDeferredValue(search.trim().toLowerCase());

    const fetchBins = useCallback(() => driverApi.bins().then((response) => response.data), []);
    const { data: bins, error, loading, refreshing, refresh, reload } = useRequest(fetchBins);

    const counts = useMemo(() => {
        const all = bins ?? [];

        return {
            all: all.length,
            full: all.filter((bin) => bin.fill_level === 'full').length,
            nearly_full: all.filter((bin) => bin.fill_level === 'nearly_full').length,
            ok: all.filter((bin) => bin.fill_level === 'ok').length,
            offline: all.filter((bin) => bin.online === false).length,
        };
    }, [bins]);

    const visible = useMemo(
        () =>
            (bins ?? []).filter((bin) => {
                if (filter === 'offline' ? bin.online !== false : filter !== 'all' && bin.fill_level !== filter) return false;
                if (!query) return true;

                return [bin.name, bin.code, bin.address].some((value) => value?.toLowerCase().includes(query));
            }),
        [bins, filter, query],
    );

    if (loading && !bins) return <LoadingState label="Loading bins…" />;

    return (
        <SafeAreaView style={styles.page} edges={['top']}>
            <View style={styles.header}>
                <Text style={typography.display}>Bins</Text>
                <Text style={typography.caption}>{driver?.zone ? `${driver.zone.name} zone` : 'All zones'}</Text>
            </View>

            <View style={styles.controls}>
                <TextField icon="search" placeholder="Search name, code or address" value={search} onChangeText={setSearch} autoCorrect={false} clearButtonMode="while-editing" returnKeyType="search" />
                <Segmented scrollable options={FILTERS.map((option) => ({ ...option, count: counts[option.value] }))} value={filter} onChange={setFilter} />
            </View>

            <FlatList
                data={visible}
                keyExtractor={(bin) => String(bin.id)}
                contentContainerStyle={styles.list}
                refreshing={refreshing}
                onRefresh={refresh}
                keyboardShouldPersistTaps="handled"
                ListHeaderComponent={<ErrorBanner message={error} onRetry={reload} />}
                renderItem={({ item }) => <BinCard bin={item} onPress={() => router.push({ pathname: '/bins/[id]', params: { id: String(item.id) } })} />}
                ListEmptyComponent={<EmptyState icon="search" title="No bins found" message={query || filter !== 'all' ? 'Try another search or filter.' : 'No bins are set up in your zone yet.'} />}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    page: { flex: 1, backgroundColor: colors.page },
    header: { paddingHorizontal: spacing.lg, paddingTop: spacing.md },
    controls: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.md },
    list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md },
});
