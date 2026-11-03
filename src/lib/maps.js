import { Alert, Linking, Platform } from 'react-native';

/**
 * Hand turn-by-turn driving directions to a bin over to Google Maps. On Android this starts
 * navigation straight away; on iOS it opens the Google Maps app when installed. Without the
 * app, Google Maps opens in the browser with the route ready to start.
 *
 * @param {{latitude: number, longitude: number}} to
 */
export async function navigateWithGoogleMaps(to) {
    const destination = `${to.latitude},${to.longitude}`;
    const app = Platform.select({
        android: `google.navigation:q=${destination}&mode=d`,
        ios: `comgooglemaps://?daddr=${destination}&directionsmode=driving`,
    });
    const web = `https://www.google.com/maps/dir/?api=1&destination=${destination}&travelmode=driving&dir_action=navigate`;

    try {
        await Linking.openURL(app);
    } catch {
        // Google Maps isn't installed: the browser version still gives directions.
        Linking.openURL(web).catch(() => Alert.alert('Can’t open Google Maps', 'Install Google Maps to get directions to this bin.'));
    }
}
