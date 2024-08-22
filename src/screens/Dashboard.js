import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, Image, TouchableOpacity, ScrollView, ToastAndroid, Alert, StatusBar } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BottomNavbar from '../components/BottomNavbar'; // Pastikan path benar

const Dashboard = () => {
    const navigation = useNavigation();
    const [userData, setUserData] = useState({
        user_name: '',
        badge: '',
        email: '',
        phone: '',
    });

    useEffect(() => {
        const fetchUserData = async () => {
            try {
                const data = await AsyncStorage.getItem('user_data');
                if (data) {
                    const parsedData = JSON.parse(data);
                    setUserData(parsedData);
                }
            } catch (error) {
                console.error('Error fetching user data:', error);
            }
        };

        fetchUserData();
    }, []);

    const getCurrentGreeting = () => {
        const currentHour = new Date().getHours();
        if (currentHour < 12) {
            return "Selamat pagi! 🫰";
        } else if (currentHour < 18) {
            return "Selamat sore! 💪";
        } else {
            return "Selamat malam! 🥳";
        }
    };

    const handleLogout = async () => {
        try {
            await AsyncStorage.clear();
            ToastAndroid.show('Logout successful!', ToastAndroid.SHORT);
            navigation.replace('Login');
        } catch (error) {
            Alert.alert('Error', 'Failed to log out. Please try again.');
        }
    };

    const handleInactiveIconClick = () => {
        ToastAndroid.show('Menu belum tersedia', ToastAndroid.SHORT);
    };

    const handleCardPress = (videoUrl, videoTitle) => {
        navigation.navigate('VideoWebViewScreen', { videoUrl, videoTitle });
    };

    return (
        <View style={styles.container}>
            <StatusBar backgroundColor="#33da82" barStyle="light-content" />
            
            {/* Sticky Header */}
            <View style={styles.stickyHeader}>
                <View style={styles.header}>
                    <View style={styles.topBar}>
                        <View style={styles.greetingContainer}>
                            <Text style={styles.greetingText}>{getCurrentGreeting()}</Text>
                            <Text style={styles.userNameText}>{userData.user_name}</Text>
                        </View>
                        <TouchableOpacity style={styles.bellIconContainer} onPress={handleLogout}>
                            <Image
                                source={require('../assets/icon/exit.png')}
                                style={styles.bellIcon}
                            />
                        </TouchableOpacity>
                    </View>
                </View>
                <View style={styles.searchContainer}>
                    <TouchableOpacity onPress={() => navigation.navigate('SearchScreen')} style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
                        <Image
                            source={require('../assets/icon/search.png')}
                            style={styles.icon}
                        />
                        <TextInput
                            placeholder="Masukkan nomor internal disini ..."
                            placeholderTextColor="#B2B2B2"
                            style={styles.searchInput}
                            editable={false}
                        />
                        <Image
                            source={require('../assets/icon/qr-code.png')}
                            style={styles.icon}
                        />
                    </TouchableOpacity>
                </View>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContainer}>
                {/* Spacer to account for sticky header */}
                <View style={styles.stickyHeaderSpacer}></View>
                
                {/* Slider Icons */}
                <ScrollView horizontal={true} showsHorizontalScrollIndicator={false} style={styles.iconSliderContainer}>
                    <TouchableOpacity 
                        style={[styles.iconItem, { marginLeft: 10 }]}
                        onPress={() => navigation.navigate('Receiving')}
                    >
                        <View style={styles.iconCircle}>
                            <Image source={require('../assets/icon/receiving.png')} style={styles.sliderIcon} />
                        </View>
                        <Text style={[styles.iconText, styles.greenText]}>Receiving</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity 
                        style={styles.iconItem} 
                        onPress={() => navigation.navigate('Kitting')}
                    >
                        <View style={styles.iconCircle}>
                            <Image source={require('../assets/icon/kitting.png')} style={styles.sliderIcon} />
                        </View>
                        <Text style={[styles.iconText, styles.greenText]}>Kitting</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity 
                        style={styles.iconItem} 
                        onPress={() => navigation.navigate('TransferToStore')}
                    >
                        <View style={styles.iconCircle}>
                            <Image source={require('../assets/icon/transfer.png')} style={styles.sliderIcon} />
                        </View>
                        <Text style={[styles.iconText, styles.greenText]}>Transfer</Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                        style={styles.iconItem} 
                        onPress={() => navigation.navigate('CheckStock')}
                    >
                        <View style={styles.iconCircle}>
                            <Image source={require('../assets/icon/in-stock.png')} style={styles.sliderIcon} />
                        </View>
                        <Text style={[styles.iconText, styles.greenText]}>Check Stock</Text>
                    </TouchableOpacity>
                    
                    {/* Preparation Icon (Inactive) */}
                    <TouchableOpacity 
                        style={styles.iconItem} 
                        onPress={handleInactiveIconClick}
                    >
                        <View style={[styles.iconCircle, styles.inactiveIcon]}>
                            <Image source={require('../assets/icon/preparation.png')} style={styles.sliderIcon} />
                        </View>
                        <Text style={[styles.iconText, styles.inactiveText]}>Preparation</Text>
                    </TouchableOpacity>
                    
                    {/* Shortage Icon (Inactive) */}
                    <TouchableOpacity 
                        style={styles.iconItem} 
                        onPress={handleInactiveIconClick}
                    >
                        <View style={[styles.iconCircle, styles.inactiveIcon]}>
                            <Image source={require('../assets/icon/shortage.png')} style={styles.sliderIcon} />
                        </View>
                        <Text style={[styles.iconText, styles.inactiveText]}>Shortage</Text>
                    </TouchableOpacity>
                </ScrollView>

                {/* Tutorial Section */}
                <View style={styles.tutorialContainer}>
                    <Text style={styles.tutorialTitle}>Tutorial</Text>
                    <TouchableOpacity
                        style={styles.tutorialCard}
                        onPress={() => handleCardPress('http://10.64.3.1/repo/tutorial/tutorial-store.mp4', 'Tutorial Cara Menginput Barang Masuk')}
                    >
                        <Image
                            source={require('../assets/tutorial/tutorial-store.png')}
                            style={styles.tutorialImage}
                        />
                        <View style={styles.tutorialTextContainer}>
                            <Text style={styles.tutorialTextTitle}>Tutorial Cara Menginput Barang Masuk 📦</Text>
                            <Text style={styles.tutorialTextSubtitle}>Yuk! Nonton video ini untuk kamu yang belum tau caranya menginput barang masuk ke Store.</Text>
                        </View>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.tutorialCard}
                        onPress={() => handleCardPress('http://10.64.3.1/repo/tutorial/tutorial-kitting.mp4', 'Tutorial Melakukan Kitting Barang')}
                    >
                        <Image
                            source={require('../assets/tutorial/tutorial-kitting.png')}
                            style={styles.tutorialImage}
                        />
                        <View style={styles.tutorialTextContainer}>
                            <Text style={styles.tutorialTextTitle}>Tutorial Melakukan Kitting Barang 🛒</Text>
                            <Text style={styles.tutorialTextSubtitle}>Sekarang waktunya kamu melakukan Kitting barang dengan baik. Yuk! Nonton video ini dengan lengkap.</Text>
                        </View>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.tutorialCard}
                        onPress={() => handleCardPress('http://10.64.3.1/repo/tutorial/tutorial-iqc.mp4', 'Tutorial Melakukan Pengecekan Barang')}
                    >
                        <Image
                            source={require('../assets/tutorial/tutorial-iqc.png')}
                            style={styles.tutorialImage}
                        />
                        <View style={styles.tutorialTextContainer}>
                            <Text style={styles.tutorialTextTitle}>Tutorial Melakukan Pengecekan Barang 🛠️</Text>
                            <Text style={styles.tutorialTextSubtitle}>Sekarang waktunya kamu melakukan pengecekan barang dengan baik. Yuk! Nonton video ini dengan lengkap.</Text>
                        </View>
                    </TouchableOpacity>
                </View>

                {/* Footer */}
                <View style={styles.footer}>
                    <Text style={styles.footerText}>Itu aja untuk sekarang!</Text>
                </View>
            </ScrollView>
            <BottomNavbar navigation={navigation} />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    scrollContainer: {
        paddingBottom: 50, // Ensures content is scrollable and footer is visible
    },
    stickyHeader: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 10,
        backgroundColor: '#00d163', // Background hijau
        paddingBottom: 10,
        borderBottomLeftRadius: 25, 
        borderBottomRightRadius: 25,
    },
    stickyHeaderSpacer: {
        height: 160, // Height of the sticky header
    },
    header: {
        paddingVertical: 20,
        paddingHorizontal: 20,
    },
    topBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 20,
    },
    greetingContainer: {
        flexDirection: 'column',
        alignItems: 'flex-start',
    },
    greetingText: {
        color: '#ffffff',
        fontSize: 20,
        fontWeight: 'normal',
    },
    userNameText: {
        color: '#ffffff',
        fontSize: 18,
        fontWeight: 'bold',
        marginTop: 5,
    },
    bellIconContainer: {
        padding: 10,
        borderRadius: 50,
        backgroundColor: '#ffffff20',
    },
    bellIcon: {
        width: 30,
        height: 30,
    },
    searchContainer: {
        marginTop: -20,
        marginHorizontal: 20,
        marginBottom: 5, // Menambahkan margin bawah
        backgroundColor: '#ffffff',
        borderRadius: 30,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.2,
        shadowRadius: 5,
        elevation: 5,
    },
    searchInput: {
        flex: 1,
        marginLeft: 10,
        color: '#333333',
        fontSize: 16,
        paddingVertical: 5,
    },
    icon: {
        width: 24,
        height: 24,
        resizeMode: 'contain',
    },
    iconSliderContainer: {
        marginTop: 20,
        paddingHorizontal: 10,
        marginBottom: 20, // Added margin for spacing
    },
    iconItem: {
        alignItems: 'center',
        marginRight: 25,
        marginTop: 10,
    },
    iconCircle: {
        width: 70,
        height: 70,
        borderRadius: 35,
        backgroundColor: '#ffffff',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 5,
        elevation: 3,
    },
    sliderIcon: {
        width: 40,
        height: 40,
        resizeMode: 'contain',
    },
    iconText: {
        color: '#333',
        fontSize: 14,
        fontWeight: '500',
    },
    greenText: {
        color: '#686D76', // Warna hijau
    },
    inactiveIcon: {
        backgroundColor: '#e0e0e0', // Warna abu-abu untuk ikon yang dinonaktifkan
    },
    inactiveText: {
        color: '#b0b0b0', // Warna abu-abu untuk teks yang dinonaktifkan
    },
    tutorialContainer: {
        marginTop: 20,
        paddingHorizontal: 20,
        marginBottom: 20, // Added margin for spacing
    },
    tutorialTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 10,
        color: '#333',
    },
    tutorialCard: {
        backgroundColor: '#ffffff',
        borderRadius: 15,
        padding: 0, // Removed padding to allow the image to be full frame
        marginBottom: 20, // Added margin for spacing
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 5,
        elevation: 3,
        overflow: 'hidden', // Ensures the image fits within the card's borders
    },
    tutorialImage: {
        width: '100%',
        height: 200, // Increased height for full effect
        resizeMode: 'cover', // Ensures the image covers the full area of the card
    },
    tutorialTextContainer: {
        padding: 15, // Added padding for the text below the image
    },
    tutorialTextTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 5,
    },
    tutorialTextSubtitle: {
        fontSize: 14,
        color: '#666',
    },
    footer: {
        paddingHorizontal: 20,
        paddingVertical: 30,
        alignItems: 'center',
        marginTop: 20, // Ensure some space above the footer
    },
    footerText: {
        fontSize: 16,
        color: '#B4B4B8',
    },
});

export default Dashboard;
