import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, Image, TouchableOpacity, ScrollView, ToastAndroid, Alert, StatusBar, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BottomNavbar from '../components/BottomNavbar';

const Dashboard = () => {
    const navigation = useNavigation();
    const [userData, setUserData] = useState({
        user_name: '',
        badge: '',
        email: '',
        phone: '',
    });
    const [materials, setMaterials] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchUserData = async () => {
            try {
                const data = await AsyncStorage.getItem('user_data');
                if (data) {
                    const parsedData = JSON.parse(data);
                    setUserData(parsedData);
                    fetchMaterialData(parsedData.badge);
                }
            } catch (error) {
                console.error('Error fetching user data:', error);
            }
        };

        fetchUserData();
    }, []);

    const fetchMaterialData = async (badge) => {
        try {
            const response = await fetch(`http://win-psfc.cei.com.sg:3000/api/material?badge=${badge}`);
            let data = await response.json();

            // Sort data based on date_received and time_received
            data = data.sort((a, b) => {
                const dateA = new Date(`${a.date_received} ${a.time_received}`);
                const dateB = new Date(`${b.date_received} ${b.time_received}`);
                return dateB - dateA;
            });

            setMaterials(data);
        } catch (error) {
            console.error('Error fetching materials:', error);
        } finally {
            setLoading(false);
        }
    };

    const getCurrentGreeting = () => {
        const currentHour = new Date().getHours();
        if (currentHour < 12) {
            return "Good morning! 🫰";
        } else if (currentHour < 18) {
            return "Good afternoon! 💪";
        } else {
            return "Good night! 🥳";
        }
    };

    const handleLogout = async () => {
        try {
            Alert.alert(
                'Logout',
                'Are you sure you want to logout?',
                [
                    {
                        text: 'Cancel',
                        style: 'cancel',
                    },
                    {
                        text: 'Logout',
                        onPress: async () => {
                            await AsyncStorage.clear();
                            ToastAndroid.show('Logout successful!', ToastAndroid.SHORT);
                            navigation.replace('Login');
                        },
                        style: 'destructive',
                    },
                ],
                { cancelable: false }
            );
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
                            placeholder="Enter internal number here..."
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
                <View style={styles.stickyHeaderSpacer}></View>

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
                        onPress={() => navigation.navigate('SearchScreen')}
                    >
                        <View style={styles.iconCircle}>
                            <Image source={require('../assets/icon/in-stock.png')} style={styles.sliderIcon} />
                        </View>
                        <Text style={[styles.iconText, styles.greenText]}>Check Stock</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity 
                        style={styles.iconItem} 
                        onPress={handleInactiveIconClick}
                    >
                        <View style={[styles.iconCircle, styles.inactiveIcon]}>
                            <Image source={require('../assets/icon/preparation.png')} style={styles.sliderIcon} />
                        </View>
                        <Text style={[styles.iconText, styles.inactiveText]}>Preparation</Text>
                    </TouchableOpacity>
                    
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
                
               {/* Material Cards */}
<View style={styles.materialsContainer}>
    <Text style={styles.materialsTitle}>Recents</Text>
    {loading ? (
        <ActivityIndicator size="large" color="#00d163" />
    ) : (
        materials.length > 0 ? (
            materials
                .sort((a, b) => {
                    const dateA = new Date(`${a.date_received} ${a.time_received}`);
                    const dateB = new Date(`${b.date_received} ${b.time_received}`);
                    return dateB - dateA;
                })
                .map((material) => (
                    <View key={material.id} style={styles.materialCard}>
                        <Image
                            source={{ uri: `http://10.64.3.1/SFC/PTST.Batam/${material.gambar}` }} // gambar dengan URL yang diinginkan
                            style={styles.materialImage}
                        />
                        <View style={styles.materialTextContainer}>
                            <Text style={styles.materialTitle}>{material.internal_sn}</Text>
                            <Text style={styles.materialSubtitle}>{material.part_desc}</Text>
                        </View>
                        <TouchableOpacity style={styles.moreOptionsContainer}>
                            <Image
                                source={require('../assets/icon/more-option.png')}
                                style={styles.moreOptionsIcon}
                            />
                        </TouchableOpacity>
                    </View>
                ))
        ) : (
            <View style={styles.noDataContainer}>
                <Text style={styles.noDataText}>No data available</Text>
            </View>
        )
    )}
</View>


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

                <View style={styles.footer}>
                    <Text style={styles.footerText}>That's all for now!</Text>
                </View>
            </ScrollView>
            <BottomNavbar navigation={navigation} />
        </View>
    );
};

const styles = StyleSheet.create({
    // Existing styles remain unchanged
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    scrollContainer: {
        paddingBottom: 50,
    },
    stickyHeader: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 10,
        backgroundColor: '#00d163',
        paddingBottom: 10,
        borderBottomLeftRadius: 25, 
        borderBottomRightRadius: 25,
    },
    stickyHeaderSpacer: {
        height: 160,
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
        marginBottom: 5,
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
        marginBottom: 20,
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
        color: '#686D76',
    },
    inactiveIcon: {
        backgroundColor: '#e0e0e0',
    },
    inactiveText: {
        color: '#b0b0b0',
    },
    materialsContainer: {
        paddingHorizontal: 20,
        marginBottom: 20,
        marginTop: 20,
    },
    materialsTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 10,
        color: '#333',
    },
    materialCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#ffffff',
        borderRadius: 15,
        padding: 15,
        marginBottom: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 5,
        elevation: 3,
    },
    materialImage: {
        width: 60,
        height: 60,
        borderRadius: 10,
        marginRight: 15,
        resizeMode: 'cover',
    },
    materialTextContainer: {
        flex: 1,
    },
    materialTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#333',
    },
    materialSubtitle: {
        fontSize: 14,
        color: '#666',
        marginTop: 5,
    },
    moreOptionsContainer: {
        padding: 10,
    },
    moreOptionsIcon: {
        width: 20,
        height: 20,
        resizeMode: 'contain',
    },
    noDataContainer: {
        alignItems: 'center',
        paddingVertical: 50,
    },
    noDataText: {
        fontSize: 18,
        color: '#666',
        fontStyle: 'italic',
    },
    tutorialContainer: {
        marginTop: 20,
        paddingHorizontal: 20,
        marginBottom: 20,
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
        padding: 0,
        marginBottom: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 5,
        elevation: 3,
        overflow: 'hidden',
    },
    tutorialImage: {
        width: '100%',
        height: 200,
        resizeMode: 'cover',
    },
    tutorialTextContainer: {
        padding: 15,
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
        marginTop: 20,
    },
    footerText: {
        fontSize: 16,
        color: '#B4B4B8',
    },
});

export default Dashboard;
