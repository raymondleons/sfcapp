import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, Image, TouchableOpacity, ScrollView, ToastAndroid, Alert, StatusBar, Modal, Dimensions, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BottomNavbar from '../components/BottomNavbar';

const { width, height } = Dimensions.get('window');

const Dashboard = () => {
    const navigation = useNavigation();
    const [userData, setUserData] = useState({
        user_name: '',
        badge: '',
        area_affected: '',
        admin: '',
    });
    const [materials, setMaterials] = useState([]);
    const [materialShortage, setMaterialShortage] = useState([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const [modalVisible, setModalVisible] = useState(false);

    const colors = ['#00d163', '#FFD700', '#FFA500']; // Green, Yellow, Orange

    useEffect(() => {
        const fetchUserData = async () => {
            try {
                const data = await AsyncStorage.getItem('user_data');
                if (data) {
                    const parsedData = JSON.parse(data);
                    setUserData(parsedData);
                    fetchMaterialShortageData();
                    fetchMaterialData(parsedData.badge, page);
                } else {
                    navigation.reset({
                        index: 0,
                        routes: [{ name: 'Login' }],
                    });
                }
            } catch (error) {
                console.error('Error fetching user data:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchUserData();
    }, [navigation, page]);

    const formatDate = (isoDateString) => {
        const date = new Date(isoDateString);
        const day = String(date.getDate()).padStart(2, '0');
        const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const month = monthNames[date.getMonth()];
        const year = date.getFullYear();
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const seconds = String(date.getSeconds()).padStart(2, '0');
        return `${day}-${month}-${year} ${hours}:${minutes}:${seconds}`;
    };

    const fetchMaterialData = async (badge, page) => {
        try {
            const response = await fetch(`http://win-psfc.cei.com.sg:3000/api/material?badge=${badge}&page=${page}&limit=10`);
            let data = await response.json();

            if (data.length === 0) {
                setHasMore(false);
            } else {
                data = data.sort((a, b) => {
                    const dateA = new Date(`${a.date_received} ${a.time_received}`);
                    const dateB = new Date(`${b.date_received} ${b.time_received}`);
                    return dateB - dateA;
                });

                setMaterials((prevMaterials) => [...prevMaterials, ...data]);
            }
        } catch (error) {
            console.error('Error fetching materials:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchMaterialShortageData = async () => {
        try {
            const response = await fetch(`http://win-psfc.cei.com.sg:3000/api/material/shortages`);
            const data = await response.json();
            setMaterialShortage(data.slice(0, 3));
        } catch (error) {
            console.error('Error fetching material shortage data:', error);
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
                            navigation.reset({
                                index: 0,
                                routes: [{ name: 'Login' }],
                            });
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

    const handleLoadMore = () => {
        if (hasMore) {
            setPage((prevPage) => prevPage + 1);
        }
    };

    const handleInactiveIconClick = () => {
        ToastAndroid.show('Menu belum tersedia', ToastAndroid.SHORT);
    };

    const shouldShowMenu = (menuType) => {
        if (userData.admin === 'Yes') {
            return true;
        }
        if (userData.area_affected === 'IPQC' && menuType === 'IPQC') {
            return true;
        }
        if (userData.area_affected === 'STORE') {
            return menuType !== 'IPQC';
        }
        return false;
    };

    const handleCardPress = (videoUrl, videoTitle) => {
        navigation.navigate('VideoWebViewScreen', { videoUrl, videoTitle });
    };

    const SkeletonPlaceholder = () => (
        <View style={styles.skeletonCard}>
            <View style={styles.skeletonImage} />
            <View style={styles.skeletonTextContainer}>
                <View style={styles.skeletonTitle} />
                <View style={styles.skeletonSubtitle} />
            </View>
        </View>
    );

    const handleOpenModal = () => {
        setModalVisible(true);
    };

    const handleCloseModal = () => {
        setModalVisible(false);
    };

    return (
        <View style={styles.container}>
            <StatusBar backgroundColor="#00d163" barStyle="light-content" />
            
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
                            placeholder="Enter part number here..."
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

            <ScrollView 
                contentContainerStyle={styles.scrollContainer}
                onScroll={({ nativeEvent }) => {
                    const paddingToBottom = 20;
                    if (nativeEvent.layoutMeasurement.height + nativeEvent.contentOffset.y >= nativeEvent.contentSize.height - paddingToBottom) {
                        if (!loading) handleLoadMore();
                    }
                }}
                scrollEventThrottle={400}
            >
                <View style={styles.stickyHeaderSpacer}></View>

                <ScrollView 
                    horizontal={true} 
                    showsHorizontalScrollIndicator={false} 
                    style={styles.iconSliderContainer}
                >
                    {[
                        { id: 'receiving', icon: require('../assets/icon/receiving.png'), text: 'Receiving', onPress: () => navigation.navigate('Receiving'), show: shouldShowMenu('STORE') },
                        { id: 'kitting', icon: require('../assets/icon/kitting.png'), text: 'Kitting', onPress: () => navigation.navigate('Kitting'), show: shouldShowMenu('STORE') },
                        { id: 'receiving-iqc', icon: require('../assets/icon/received.png'), text: 'Receiving IQC', onPress: () => navigation.navigate('ReceivingToIQC'), show: shouldShowMenu('IPQC') },
                        { id: 'all-menu', icon: require('../assets/icon/all-menu.png'), text: 'All', onPress: handleOpenModal, show: shouldShowMenu('STORE') },
                    ].map((item) => (
                        item.show && (
                            <TouchableOpacity 
                                key={item.id} 
                                style={styles.iconItem} 
                                onPress={item.onPress}
                                activeOpacity={0.7}
                            >
                                <View style={[styles.iconCircle, styles.iconTouchable]}>
                                    <Image source={item.icon} style={styles.sliderIcon} />
                                </View>
                                <Text style={[styles.iconText, styles.greenText, { textAlign: 'center' }]}>{item.text}</Text>
                            </TouchableOpacity>
                        )
                    ))}
                </ScrollView>

                {userData.area_affected !== 'IPQC' && (
                    <View style={styles.materialsContainer}>
                        <View style={styles.materialsHeader}>
                            <Text style={styles.materialsTitle}>Material Shortage</Text>
                            <TouchableOpacity onPress={() => navigation.navigate('MaterialShortageScreen')}>
                                <Text style={styles.seeAllText}>See All</Text>
                            </TouchableOpacity>
                        </View>
                        {loading ? (
                            <>
                                <SkeletonPlaceholder />
                                <SkeletonPlaceholder />
                                <SkeletonPlaceholder />
                            </>
                       ) : materialShortage.length > 0 ? (
                        materialShortage.map((material, index) => (
                            <TouchableOpacity 
                                key={material.id || index} // Gunakan `material.id` atau `index` sebagai fallback
                                style={styles.materialCard} 
                                activeOpacity={0.8}
                            >
                                <View style={[styles.square, { backgroundColor: colors[index % colors.length] }]}>
                                    <Image
                                        source={require('../assets/icon/part.png')}
                                        style={styles.squareIcon}
                                    />
                                </View>
                                <View style={styles.materialTextContainer}>
                                    <Text style={styles.materialTitle}>{material.part_number}</Text>
                                    <Text style={styles.materialDate}>Job Order: {material.job_order}</Text>
                                    <Text style={styles.materialDate}>Qty Shortage: {material.qty_shortage} Pcs</Text>
                                    <Text style={styles.materialDate}>Missed on: {formatDate(material.kitting_scanned_datetime)}</Text>
                                </View>
                            </TouchableOpacity>
                        ))
                    ) : (
                        <View style={styles.noDataContainer}>
                            <Text style={styles.noDataText}>No recent shortages</Text>
                        </View>
                        )}
                    </View>
                )}

                {userData.area_affected !== 'IPQC' && (
                    <View style={styles.materialsContainer}>
                        <Text style={styles.materialsTitle}>Recents</Text>
                        {loading ? (
                            <>
                                <SkeletonPlaceholder />
                                <SkeletonPlaceholder />
                                <SkeletonPlaceholder />
                            </>
                        ) : materials.length > 0 ? (
                            materials.slice(0, 5).map((material) => (
                                <View 
                                    key={material.id} // Pastikan `material.id` unik
                                    style={styles.materialCard}
                                >
                                    <Image
                                        source={{ uri: `http://10.64.3.1/SFC/PTST.Batam/${material.gambar}` }}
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
                        )}
                    </View>
                )}

                <View style={styles.tutorialContainer}>
                    <Text style={styles.tutorialTitle}>Tutorial</Text>
                    {[
                        { id: 'tutorial-store', image: require('../assets/tutorial/tutorial-store.png'), title: 'Tutorial Cara Menginput Barang Masuk 📦', subtitle: 'Yuk! Nonton video ini untuk kamu yang belum tau caranya menginput barang masuk ke Store.', videoUrl: 'http://10.64.3.1/repo/tutorial/tutorial-store.mp4' },
                        { id: 'tutorial-kitting', image: require('../assets/tutorial/tutorial-kitting.png'), title: 'Tutorial Melakukan Kitting Barang 🛒', subtitle: 'Sekarang waktunya kamu melakukan Kitting barang dengan baik. Yuk! Nonton video ini dengan lengkap.', videoUrl: 'http://10.64.3.1/repo/tutorial/tutorial-kitting.mp4' },
                        { id: 'tutorial-iqc', image: require('../assets/tutorial/tutorial-iqc.png'), title: 'Tutorial Melakukan Pengecekan Barang 🛠️', subtitle: 'Sekarang waktunya kamu melakukan pengecekan barang dengan baik. Yuk! Nonton video ini dengan lengkap.', videoUrl: 'http://10.64.3.1/repo/tutorial/tutorial-iqc.mp4' },
                    ].map((tutorial) => (
                        <TouchableOpacity
                            key={tutorial.id}
                            style={styles.tutorialCard}
                            onPress={() => handleCardPress(tutorial.videoUrl, tutorial.title)}
                        >
                            <Image
                                source={tutorial.image}
                                style={styles.tutorialImage}
                            />
                            <View style={styles.tutorialTextContainer}>
                                <Text style={styles.tutorialTextTitle}>{tutorial.title}</Text>
                                <Text style={styles.tutorialTextSubtitle}>{tutorial.subtitle}</Text>
                            </View>
                        </TouchableOpacity>
                    ))}
                </View>

                <View style={styles.footer}>
                    <Text style={styles.footerText}>That's all for now!</Text>
                </View>
            </ScrollView>

            <Modal
                animationType="slide"
                transparent={true}
                visible={modalVisible}
                onRequestClose={handleCloseModal}
            >
                <TouchableOpacity 
                    style={styles.modalContainer} 
                    activeOpacity={1} 
                    onPress={handleCloseModal}
                >
                    <TouchableOpacity 
                        style={styles.modalContent} 
                        activeOpacity={1} 
                        onPress={() => {}}
                    >
                        <View style={styles.centeredGrayLineContainer}>
                            <View style={styles.grayLine} />
                        </View>
                        <Text style={styles.allMenuText}>All Menu</Text>
                        <ScrollView contentContainerStyle={styles.iconGrid}>
                            {[
                                { id: 'receiving', icon: require('../assets/icon/receiving.png'), text: 'Receiving', onPress: () => navigation.navigate('Receiving') },
                                { id: 'kitting', icon: require('../assets/icon/kitting.png'), text: 'Kitting', onPress: () => navigation.navigate('Kitting') },
                                { id: 'stock-card', icon: require('../assets/icon/in-stock.png'), text: 'Stock Card', onPress: () => navigation.navigate('StockCard') },
                                { id: 'shortage', icon: require('../assets/icon/shortage.png'), text: 'Shortage', onPress: () => navigation.navigate('MaterialShortageScreen') },
                                { id: 'transfer-to-iqc', icon: require('../assets/icon/preparation.png'), text: 'Transfer to IQC', onPress: () => navigation.navigate('TransferToIQC') },
                                { id: 'receiving-iqc', icon: require('../assets/icon/received.png'), text: 'Receiving IQC', onPress: () => navigation.navigate('ReceivingToIQC') },
                                { id: 'transfer-to-store', icon: require('../assets/icon/transfer.png'), text: 'Transfer to Store', onPress: () => navigation.navigate('TransferToStore') },
                                { id: 'stock-replenishment', icon: require('../assets/icon/replacement.png'), text: 'Stock Replenishment', onPress: () => navigation.navigate('StockReplenishment') },
                                { id: 'master-data', icon: require('../assets/icon/master-data.png'), text: 'Master Data', onPress: () => navigation.navigate('MasterData') },
                                { id: 'material-chemical', icon: require('../assets/icon/material_chemical.png'), text: 'Material Chemical', onPress: () => navigation.navigate('MaterialChemical') },
                            ].map((item) => (
                                <TouchableOpacity key={item.id} style={styles.iconItemModal} onPress={item.onPress}>
                                    <View style={styles.iconCircle}>
                                        <Image source={item.icon} style={styles.iconImage} />
                                    </View>
                                    <Text style={[styles.iconText, styles.greenText, { textAlign: 'center' }]}>{item.text}</Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </TouchableOpacity>
                </TouchableOpacity>
            </Modal>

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
        fontSize: 20,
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
        marginRight: 8,
        marginTop: 10,
        marginLeft: 5
    },
    iconItemModal: {
        width: '30%', // 22% width to fit 4 icons per row
        marginBottom: 15,
        alignItems: 'center',
    },
    iconCircle: {
        width: 70,
        height: 70,
        borderRadius: 35,
        backgroundColor: '#daefdf',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 5,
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
    materialsHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    materialsTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
    },
    seeAllText: {
        fontSize: 16,
        color: '#00d163',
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
        transform: [{ scale: 1 }],
        transition: 'transform 0.2s',
    },
    materialCardPressed: {
        transform: [{ scale: 0.98 }],
    },
    square: {
        width: 40,
        height: 40,
        marginRight: 15,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#00d163',
    },
    squareIcon: {
        width: 30,
        height: 30,
        resizeMode: 'contain',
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
    materialDate: {
        fontSize: 12,
        color: '#888',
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
    materialImage: {
        width: 60,
        height: 60,
        borderRadius: 10,
        marginRight: 15,
        resizeMode: 'cover',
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
    skeletonCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#e0e0e0',
        borderRadius: 15,
        padding: 15,
        marginBottom: 10,
        opacity: 0.7,
    },
    skeletonImage: {
        width: 60,
        height: 60,
        borderRadius: 10,
        backgroundColor: '#c0c0c0',
        marginRight: 15,
    },
    skeletonTextContainer: {
        flex: 1,
    },
    skeletonTitle: {
        width: '50%',
        height: 20,
        backgroundColor: '#c0c0c0',
        marginBottom: 10,
        borderRadius: 5,
    },
    skeletonSubtitle: {
        width: '80%',
        height: 20,
        backgroundColor: '#c0c0c0',
        borderRadius: 5,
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
    modalContainer: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    modalContent: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        padding: 20,
        maxHeight: '160%',
    },
    allMenuText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
        textAlign: 'left', // Aligns "All Menu" text to the left
        marginBottom: 10,
    },
    centeredGrayLineContainer: {
        alignItems: 'center', // Centers the gray line
        marginBottom: 20,
    },
    grayLine: {
        width: 50,
        height: 5,
        backgroundColor: '#e0e0e0', // Light gray color
        borderRadius: 2.5,
    },
    iconGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between', // Ensure even spacing between the items
        paddingHorizontal: 10, // Adjust padding as needed
    },
    iconImage: {
        width: 40,
        height: 40,
    },
    iconTouchable: {
        width: 70, 
        height: 70,
        alignItems: 'center',
        justifyContent: 'center',
    },
    sliderIcon: {
        width: 40,
        height: 40,
        resizeMode: 'contain',
    },
});

export default Dashboard;