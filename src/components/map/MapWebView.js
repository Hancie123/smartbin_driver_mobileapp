import { useEffect, useRef } from 'react';
import { StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

/**
 * A Leaflet page in a WebView that takes updates as `window.update(data)`. Data sent before
 * the page is ready is held and delivered once it is, so the map never misses the first fix.
 */
export default function MapWebView({ html, data, style }) {
    const view = useRef(null);
    const ready = useRef(false);
    const pending = useRef(null);
    const payload = JSON.stringify(data);

    useEffect(() => {
        const script = `window.update(${payload}); true;`;
        if (ready.current) {
            view.current?.injectJavaScript(script);
        } else {
            pending.current = script;
        }
    }, [payload]);

    return (
        <WebView
            ref={view}
            style={[styles.map, style]}
            originWhitelist={['*']}
            source={{ html }}
            onMessage={(event) => {
                if (event.nativeEvent.data === 'ready') {
                    ready.current = true;
                    if (pending.current) view.current?.injectJavaScript(pending.current);
                }
            }}
            javaScriptEnabled
            setSupportMultipleWindows={false}
        />
    );
}

const styles = StyleSheet.create({ map: { flex: 1, backgroundColor: '#000000' } });
