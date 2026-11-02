import { Tabs } from 'expo-router';
import { Icon } from '@/components/ui';
import { colors } from '@/theme';

const TABS = [
    { name: 'index', title: 'Home', icon: 'home' },
    { name: 'route', title: 'Route', icon: 'route' },
    { name: 'bins', title: 'Bins', icon: 'bins' },
    { name: 'activity', title: 'Activity', icon: 'activity' },
    { name: 'profile', title: 'Profile', icon: 'profile' },
];

export default function TabsLayout() {
    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: colors.brand,
                tabBarInactiveTintColor: colors.subtle,
                tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
                tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
                sceneStyle: { backgroundColor: colors.page },
            }}
        >
            {TABS.map((tab) => (
                <Tabs.Screen
                    key={tab.name}
                    name={tab.name}
                    options={{
                        title: tab.title,
                        tabBarIcon: ({ color, size }) => <Icon name={tab.icon} size={size} color={color} />,
                    }}
                />
            ))}
        </Tabs>
    );
}
