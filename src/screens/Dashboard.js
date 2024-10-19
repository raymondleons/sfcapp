import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, Image, TouchableOpacity, ScrollView, ToastAndroid, Alert, StatusBar, Modal } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BottomNavbar from '../components/BottomNavbar';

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

    const colors = ['#00d163', '#FFD700', '#FFA500']; // Green, Yellow, Orange

    useEffect(() => {
        const fetchUserData = async () => {
            try {
                const data = await AsyncStorage.getItem('user_data');
                if (data) {
                    const parsedData = JSON.parse(data);
                    console.log('User Data:', parsedData);
                    setUserData(parsedData);
                    fetchMaterialShortageData();
                    fetchMaterialData(parsedData.badge, page);
                } else {
                    // Jika user data tidak ditemukan, arahkan ke login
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
        
        const day = String(date.getDate()).padStart(2, '0'); // Dapatkan tanggal dengan 2 digit
        const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const month = monthNames[date.getMonth()]; // Ambil nama bulan sesuai index
        const year = date.getFullYear(); // Dapatkan tahun
        
        const hours = String(date.getHours()).padStart(2, '0'); // Ambil jam dalam format 2 digit
        const minutes = String(date.getMinutes()).padStart(2, '0'); // Ambil menit dalam format 2 digit
        const seconds = String(date.getSeconds()).padStart(2, '0'); // Ambil detik dalam format 2 digit
        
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
                            // Reset navigasi ke halaman Login setelah logout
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
        console.log('Area affected:', userData.area_affected); // Debug log untuk memastikan nilai area_affected
    
        // Jika user adalah admin, tampilkan semua menu
        if (userData.admin === 'Yes') {
            return true;
        }
    
        // Tampilkan menu khusus untuk area IQC
        if (userData.area_affected === 'IQC' && menuType === 'IQC') {
            return true;
        }
    
        // Tampilkan menu untuk STORE, kecuali IQC
        if (userData.area_affected === 'STORE') {
            return menuType !== 'IQC';
        }
    
        // Default: jika tidak sesuai dengan kondisi di atas, jangan tampilkan menu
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

    // Tambahkan state modal untuk mengontrol visibilitas modal
const [modalVisible, setModalVisible] = useState(false); // State for modal visibility

// Fungsi untuk membuka modal
const handleOpenModal = () => {
    setModalVisible(true);
};

// Fungsi untuk menutup modal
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

                <ScrollView horizontal={true} showsHorizontalScrollIndicator={false} style={styles.iconSliderContainer}>
    {shouldShowMenu('STORE') && (
        <TouchableOpacity style={[styles.iconItem, { marginLeft: 10 }]} onPress={() => navigation.navigate('Receiving')}>
            <View style={styles.iconCircle}>
                <Image source={require('../assets/icon/receiving.png')} style={styles.sliderIcon} />
            </View>
            <Text style={[styles.iconText, styles.greenText]}>Receiving</Text>
        </TouchableOpacity>
    )}
    
    {shouldShowMenu('STORE') && (
        <TouchableOpacity style={styles.iconItem} onPress={() => navigation.navigate('Kitting')}>
            <View style={styles.iconCircle}>
                <Image source={require('../assets/icon/kitting.png')} style={styles.sliderIcon} />
            </View>
            <Text style={[styles.iconText, styles.greenText]}>Kitting</Text>
        </TouchableOpacity>
    )}

{shouldShowMenu('IQC') && (
        <TouchableOpacity style={styles.iconItem} onPress={() => navigation.navigate('ReceivingToIQC')}>
            <View style={styles.iconCircle}>
                <Image source={require('../assets/icon/received.png')} style={styles.sliderIcon} />
            </View>
            <Text style={[styles.iconText, styles.greenText, { textAlign: 'center' }]}>Receiving IQC</Text>
        </TouchableOpacity>
                    )}


            {shouldShowMenu('STORE') && (
                    <TouchableOpacity 
                        style={[styles.iconItem, { alignItems: 'center'  }]}
                        onPress={() => navigation.navigate('StockCard')}
                    >
                        <View style={styles.iconCircle}>
                            <Image source={require('../assets/icon/in-stock.png')} style={styles.sliderIcon} />
                        </View>
                        <Text style={[styles.iconText, styles.greenText, { textAlign: 'center' }]}>Stock Card</Text>
                    </TouchableOpacity>
            )}
                    
                    {shouldShowMenu('STORE') && (
                    <TouchableOpacity 
                        style={styles.iconItem} 
                        onPress={() => navigation.navigate('Shortage')}
                    >
                        <View style={styles.iconCircle}>
                            <Image source={require('../assets/icon/shortage.png')} style={styles.sliderIcon} />
                        </View>
                        <Text style={[styles.iconText, styles.greenText]}>Shortage</Text>
                    </TouchableOpacity>
                    )}

                {shouldShowMenu('STORE') && (
                    <TouchableOpacity 
                        style={[styles.iconItem, { marginLeft: 10 }]} 
                        onPress={handleOpenModal}
                    >
                        <View style={styles.iconCircle}>
                            <Image source={require('../assets/icon/all-menu.png')} style={styles.sliderIcon} />
                        </View>
                        <Text style={[styles.iconText, styles.greenText]}>All</Text>
                    </TouchableOpacity>
                    )}
            
                </ScrollView>

                

                 {/* Material Shortage Section */}
                {/* Pastikan Material Shortage tidak tampil jika area_affected adalah IQC */}
                {userData.area_affected !== 'IQC' && (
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
                                <TouchableOpacity key={material.id} style={styles.materialCard} activeOpacity={0.8}>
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

                {/* Recent Materials Section */}
{/* Pastikan Recents tidak tampil jika area_affected adalah IQC */}
{userData.area_affected !== 'IQC' && (
  <View style={styles.materialsContainer}>
    <Text style={styles.materialsTitle}>Recents</Text>
    {loading ? (
      <>
        <SkeletonPlaceholder />
        <SkeletonPlaceholder />
        <SkeletonPlaceholder />
      </>
    ) : materials.length > 0 ? (
      materials.slice(0, 5).map((material) => ( // Batasi hanya 5 item
        <View key={material.id} style={styles.materialCard}>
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

                <View style={styles.footer}>
                    <Text style={styles.footerText}>That's all for now!</Text>
                </View>
            </ScrollView>
            {/* Modal showing all menus */}
<Modal
    animationType="slide"
    transparent={true}
    visible={modalVisible}
    onRequestClose={handleCloseModal}
>
    {/* TouchableOpacity for closing the modal when tapping outside the modal content */}
    <TouchableOpacity 
        style={styles.modalContainer} 
        activeOpacity={1} 
        onPress={handleCloseModal}
    >
        {/* Prevent modal content from closing when touched */}
        <TouchableOpacity 
            style={styles.modalContent} 
            activeOpacity={1} 
            onPress={() => {}}
        >
            {/* Gray line centered below */}
            <View style={styles.centeredGrayLineContainer}>
                <View style={styles.grayLine} />
            </View>

            {/* "All Menu" text aligned to the left */}
            <Text style={styles.allMenuText}>All Menu</Text>

            {/* ScrollView containing menu items */}
            <ScrollView contentContainerStyle={styles.iconGrid}>
                <TouchableOpacity style={styles.iconItemModal} onPress={() => navigation.navigate('Receiving')}>
                    <View style={styles.iconCircle}>
                        <Image source={require('../assets/icon/receiving.png')} style={styles.iconImage} />
                    </View>
                    <Text style={[styles.iconText, styles.greenText, { textAlign: 'center' }]}>Receiving</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.iconItemModal} onPress={() => navigation.navigate('Kitting')}>
                    <View style={styles.iconCircle}>
                        <Image source={require('../assets/icon/kitting.png')} style={styles.iconImage} />
                    </View>
                    <Text style={[styles.iconText, styles.greenText, { textAlign: 'center' }]}>Kitting</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                        style={[styles.iconItemModal, { alignItems: 'center'  }]}
                        onPress={() => navigation.navigate('StockCard')}
                    >
                        <View style={styles.iconCircle}>
                            <Image source={require('../assets/icon/in-stock.png')} style={styles.sliderIcon} />
                        </View>
                        <Text style={[styles.iconText, styles.greenText, { textAlign: 'center' }]}>Stock Card</Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                        style={styles.iconItemModal} 
                        onPress={() => navigation.navigate('MaterialShortageScreen')}
                    >
                        <View style={styles.iconCircle}>
                            <Image source={require('../assets/icon/shortage.png')} style={styles.sliderIcon} />
                        </View>
                        <Text style={[styles.iconText, styles.greenText]}>Shortage</Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                        style={[styles.iconItemModal, { lignItems: 'center'  }]}
                        onPress={() => navigation.navigate('TransferToIQC')}
                    >
                        <View style={styles.iconCircle}>
                            <Image source={require('../assets/icon/preparation.png')} style={styles.sliderIcon} />
                        </View>
                        <Text style={[styles.iconText, styles.greenText, { textAlign: 'center' }]}>Transfer to IQC</Text>
                    </TouchableOpacity>

                    {shouldShowMenu('IQC') && (
        <TouchableOpacity style={styles.iconItemModal} onPress={() => navigation.navigate('ReceivingToIQC')}>
            <View style={styles.iconCircle}>
                <Image source={require('../assets/icon/received.png')} style={styles.sliderIcon} />
            </View>
            <Text style={[styles.iconText, styles.greenText, { textAlign: 'center' }]}>Receiving IQC</Text>
        </TouchableOpacity>
                    )}

            <TouchableOpacity style={styles.iconItemModal} onPress={() => navigation.navigate('TransferToStore')}>
                <View style={styles.iconCircle}>
                    <Image source={require('../assets/icon/transfer.png')} style={styles.sliderIcon} />
                </View>
                <Text style={[styles.iconText, styles.greenText, { textAlign: 'center' }]}>Transfer to Store</Text>
            </TouchableOpacity>

        <TouchableOpacity 
                        style={[styles.iconItemModal, { lignItems: 'center'  }]}
                        onPress={() => navigation.navigate('StockReplenishment')}
                    >
                        <View style={styles.iconCircle}>
                            <Image source={require('../assets/icon/replacement.png')} style={styles.sliderIcon} />
                        </View>
                        <Text style={[styles.iconText, styles.greenText, { textAlign: 'center' }]}>Stock Replenishment</Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                        style={[styles.iconItemModal, { lignItems: 'center'  }]}
                        onPress={() => navigation.navigate('MasterData')}
                    >
                        <View style={styles.iconCircle}>
                            <Image source={require('../assets/icon/master-data.png')} style={styles.sliderIcon} />
                        </View>
                        <Text style={[styles.iconText, styles.greenText, { textAlign: 'center' }]}>Master Data</Text>
                    </TouchableOpacity>

                {/* Add more menu items as necessary */}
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
        marginRight: 25,
        marginTop: 10,
    },
    iconItemModal: {
        width: '30%', // 22% width to fit 4 icons per row
        marginBottom: 20,
        alignItems: 'center',
    },
    iconCircle: {
        width: 70,
        height: 70,
        borderRadius: 35,
        backgroundColor: '#daefdf',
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
        maxHeight: '60%',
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
});

export default Dashboard;
