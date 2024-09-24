import React, { useEffect } from 'react';
import { View, Image, Text, StyleSheet, Dimensions, StatusBar } from 'react-native';

const SplashScreen = ({ navigation }) => {
    useEffect(() => {
        // Simulasi penundaan sebelum navigasi ke halaman login
        setTimeout(() => {
            navigation.replace('Login'); // Ganti 'Login' dengan nama rute halaman login Anda
        }, 3000); // Waktu dalam milidetik (misalnya 3000ms = 3 detik)
    }, []);

    return (
        <View style={styles.container}>
            <StatusBar backgroundColor="#33da82" barStyle="light-content" />
            <Image
                source={require('../assets/images/aem_logo.png')}
                style={styles.image}
            />
            <Text style={styles.footerText}>V1.0.0</Text>
        </View>
    );
};

const windowHeight = Dimensions.get('window').height;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'white',
    },
    image: {
        width: '30%', // Sesuaikan lebar gambar dengan kebutuhan Anda
        resizeMode: 'contain', // Sesuaikan mode penyesuaian gambar dengan kebutuhan Anda
    },
    footerText: {
        marginTop: windowHeight * 0.3, // Sesuaikan jarak dengan gambar sesuai kebutuhan Anda (misalnya 30% dari tinggi layar)
        fontSize: 16,
        color: 'gray',
        fontWeight: '600'
    },
});

export default SplashScreen;
