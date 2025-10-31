import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar, Image } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { WebView } from 'react-native-webview';

const VideoWebViewScreen = ({ route }) => {
    const { videoUrl, videoTitle } = route.params;
    const navigation = useNavigation();

    return (
        <View style={styles.container}>
            <StatusBar hidden={true} />
            <View style={styles.navbar}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Image source={require('../assets/icon/back.png')} style={styles.backIcon} />
                </TouchableOpacity>
                <Text style={styles.title}>{videoTitle}</Text>
            </View>
            <WebView
                source={{ uri: videoUrl }}
                style={styles.webview}
                allowsFullscreenVideo={true}
                startInLoadingState={true}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    navbar: {
        width: '100%',
        paddingTop: 40,  // Adjust for status bar height
        paddingHorizontal: 10,
        backgroundColor: '#00d163', // Warna hijau untuk navbar
        flexDirection: 'row',
        alignItems: 'center',
        zIndex: 1,
    },
    backButton: {
        padding: 10,
    },
    backIcon: {
        width: 24,
        height: 24,
        tintColor: '#fff',
    },
    title: {
        color: '#fff',
        fontSize: 18,
        marginLeft: 10,
        flex: 1, // Title takes remaining space
    },
    webview: {
        flex: 1,
        marginTop: 0, // Ensures the WebView starts just below the navbar
    },
});

export default VideoWebViewScreen;
