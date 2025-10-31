import React, { useState, useEffect } from 'react';
import { View, Text, Image, StyleSheet, ScrollView, RefreshControl, Alert, ToastAndroid, TouchableOpacity, Modal, StatusBar } from 'react-native';
import axios from 'axios';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import RNPrint from 'react-native-print'; // Import RNPrint for printing
import { Buffer } from 'buffer'; // Import Buffer from the buffer library for barcode conversion

// Define the SkeletonPlaceholder component
const SkeletonPlaceholder = () => (
  <View style={styles.skeletonCard}>
    <View style={styles.skeletonImage} />
    <View style={styles.skeletonContent}>
      <View style={styles.skeletonTitle} />
      <View style={styles.skeletonLine} />
      <View style={styles.skeletonLine} />
      <View style={styles.skeletonLine} />
      <View style={styles.skeletonDate} />
    </View>
  </View>
);

const getBarcodeBase64 = async (text) => {
  try {
    const response = await axios.get(`https://bwipjs-api.metafloor.com/?bcid=code128&text=${text}&scale=2&height=6&includetext=false`, { responseType: 'arraybuffer' });
    if (response.status === 200) {
      const base64 = Buffer.from(response.data, 'binary').toString('base64');
      return `data:image/png;base64,${base64}`;
    } else {
      console.error('Error generating barcode, status code:', response.status);
      return null;
    }
  } catch (error) {
    console.error('Error generating barcode:', error);
    return null;
  }
};

const getPartNumber = async (partId) => {
  try {
    // Panggil API untuk mendapatkan part_number berdasarkan part_id
    const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material/master/part_id/${partId}`);
    
    // Cek apakah response berisi array dan apakah array tersebut memiliki elemen
    if (Array.isArray(response.data) && response.data.length > 0) {
      // Mengambil part_number dari objek pertama di array
      return response.data[0].part_number;
    } else {
      console.error('Part number not found for part ID:', partId);
      return 'Unknown'; // Jika part_number tidak ditemukan
    }
  } catch (error) {
    console.error('Error fetching part number:', error);
    return 'Error'; // Jika terjadi error
  }
};

const KittinganPrint = () => {
  const [materials, setMaterials] = useState([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loading, setLoading] = useState(true); // Loading state
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedMaterial, setSelectedMaterial] = useState(null);
  const [badge, setBadge] = useState(null);
  const navigation = useNavigation();

  useEffect(() => {
    const fetchBadge = async () => {
      const userData = await AsyncStorage.getItem('user_data');
      if (userData) {
        const { badge } = JSON.parse(userData);
        setBadge(badge);
      }
    };

    fetchBadge();
  }, []);

  const fetchData = async () => {
    if (!badge) return;

    setIsRefreshing(true);
    try {
      // Memanggil API yang mengakses material_receiving berdasarkan badge
      const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material?badge=${badge}`);
      const data = response.data;
      if (Array.isArray(data)) {
        // Iterasi setiap item material untuk mengambil part_id dan part_number
        const materialsWithPartNumbers = await Promise.all(data.map(async (material) => {
          // Ambil part_id dari setiap material_receiving
          const { part_id } = material;
          
          // Mengambil part_number menggunakan API berdasarkan part_id dari material_master
          const part_number = await getPartNumber(part_id);
          
          // Gabungkan part_number ke dalam objek material
          return { ...material, part_number };
        }));

        // Simpan materials yang sudah diperbarui dengan part_number
        setMaterials(materialsWithPartNumbers.sort((a, b) => b.id_received - a.id_received));
      } else {
        console.error('Data received is not an array:', data);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setIsRefreshing(false);
      setLoading(false); // Set loading to false when data is fetched
    }
  };


  useFocusEffect(
    React.useCallback(() => {
      fetchData();
    }, [badge])
  );

  const onRefresh = () => {
    fetchData();
    ToastAndroid.show('Load data sukses', ToastAndroid.SHORT);
  };

  const openModal = (material) => {
    setSelectedMaterial(material);
    setModalVisible(true);
  };

  const closeModal = () => {
    setSelectedMaterial(null);
    setModalVisible(false);
  };

  const handlePrintLabel = async () => {
    if (!selectedMaterial) return;

    const barcodeBase64 = await getBarcodeBase64(selectedMaterial.internal_sn);
    if (!barcodeBase64) {
      Alert.alert('Error', 'Failed to generate barcode. Please try again.');
      return;
    }

    const html = `
      <html>
        <head>
          <style>
            body {
              font-size: 7px;
            }
            .barcode {
              width: 150px;
              height: 20px;
            }
            h6 {
              margin: 0;
              padding: 5px;
              font-size: 15px;
              color: #fff;
              background-color: #00CED1;
            }
            .small-text {
              font-size: 8px;
            }
          </style>
        </head>
        <body>
          <table width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td width="100%" style="text-color:#00CED1;"><h6><b>MAIN STORE [PTST]</b></h6></td>
              <td width="20%"></td>
            </tr>
            <tr>
              <td class="small-text" style="padding-top:2px;">Label Internal: ${selectedMaterial.internal_sn}</td>
              <td></td>
            </tr>
            <tr>
              <td colspan="2" class="small-text" style="padding-top:2px;"><img src="${barcodeBase64}" class="barcode" /><br/></td>
            </tr>
            <tr>
              <td class="small-text" style="padding-top:2px;">P/N: ${selectedMaterial.part_number}</td>
              <td></td>
            </tr>
            <tr>
              <td colspan="2" class="small-text" style="padding-top:2px;"><img src="${barcodeBase64}" class="barcode" /><br/></td>
            </tr>
            <tr>
              <td class="small-text" style="padding-top:2px;">PO: ${selectedMaterial.po}</td>
              <td></td>
            </tr>
            <tr>
              <td class="small-text" style="padding-top:2px;">
                <span style="margin-right: 40px;">RT: ${selectedMaterial.receipt_traveller}</span>
                Qty: ${selectedMaterial.qty_received}
              </td>
              <td></td>
            </tr>
            <tr>
              <td class="small-text" style="padding-top:2px;">Location: ${selectedMaterial.location_rack}</td>
              <td></td>
            </tr>
            <tr>
              <td colspan="2" class="small-text" style="padding-top:2px;">${selectedMaterial.part_desc}</td>
            </tr>
          </table>
        </body>
      </html>
    `;

    try {
      await RNPrint.print({ html });
      closeModal();
    } catch (error) {
      console.error('Printing Error:', error);
      Alert.alert('Error', 'Failed to print label. Please try again.');
    }
  };

  const confirmDeleteMaterial = () => {
    Alert.alert(
      "Confirm Deletion",
      "Are you sure you want to delete this item?",
      [
        {
          text: "No",
          onPress: () => console.log("Deletion canceled"),
          style: "cancel"
        },
        {
          text: "Yes",
          onPress: () => deleteMaterial()
        }
      ],
      { cancelable: true }
    );
  };

  const deleteMaterial = async () => {
    if (!selectedMaterial) return;

    try {
      await axios.delete(`http://win-psfc.cei.com.sg:3000/api/material/${selectedMaterial.id_received}`);
      setMaterials((prevMaterials) => prevMaterials.filter((material) => material.id_received !== selectedMaterial.id_received));
      closeModal();
      ToastAndroid.show('Delete successful!', ToastAndroid.SHORT);
    } catch (error) {
      console.error('Error deleting material:', error);
      Alert.alert('Error', 'Failed to delete material. Please try again later.');
    }
  };

  return (
    <>
      <StatusBar backgroundColor="#00d163" barStyle="light-content" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Image source={require('../assets/icon/back.png')} style={styles.backIcon} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Receiving</Text>
      </View>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
          />
        }
      >
        {loading ? (
          <>
            <SkeletonPlaceholder />
            <SkeletonPlaceholder />
            <SkeletonPlaceholder />
          </>
        ) : materials.length === 0 ? ( // Kondisi jika tidak ada data
          <View style={styles.noDataContainer}>
            <Image source={require('../assets/icon/no-material.png')} style={styles.noDataIcon} />
            <Text style={styles.noDataText}>No Material Found</Text>
          </View>
        ) : (
          materials.map((material, index) => (
            <View key={material.id_received} style={[styles.card, index === 0 ? { marginTop: 20 } : null]}>
              <Image 
                source={{ uri: material.gambar ? 'http://10.64.3.1/SFC/PTST.Batam/' + material.gambar : '../assets/images/no_preview.png' }} 
                style={styles.gambar} 
              />
              <View style={styles.content}>
                <View style={styles.row}>
                  <Text style={styles.title}>{material.internal_sn}</Text>
                  <TouchableOpacity onPress={() => openModal(material)}>
                    <Image source={require('../assets/icon/more.png')} style={styles.moreIcon} />
                  </TouchableOpacity>
                </View>
                
                {/* Menampilkan part_number di UI */}
                <Text style={styles.partNumber}>
                  Part Number: {material.part_number ? material.part_number : 'Unknown'}
                </Text>
                
                <Text style={styles.description}>Description: {material.part_desc}</Text>
                <Text style={styles.details}>Quantity: {material.qty_received}</Text>
                <Text style={styles.details}>Location: {material.location_rack}</Text>
                <Text style={styles.date}>{new Date(material.received_date).toLocaleDateString()}</Text>
              </View>
            </View>
          ))
        )}
        <Text style={styles.endOfContentText}>That's all for now!</Text>
      </ScrollView>
      <TouchableOpacity 
        style={styles.addButton} 
        onPress={() => navigation.navigate('AddNew')} // Navigasi ke halaman AddNew
      >
        <Image source={require('../assets/icon/add-new.png')} style={styles.addIcon} />
      </TouchableOpacity>
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={closeModal}
      >
        <TouchableOpacity style={styles.modalOverlay} onPress={closeModal}>
          <View style={styles.modalContainer}>
            <TouchableOpacity style={styles.modalButton} onPress={handlePrintLabel}>
              <Text style={styles.modalButtonText}>Print Label</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.modalButton}>
              <Text style={[styles.modalButtonText, styles.editButtonText]}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.modalButton} onPress={confirmDeleteMaterial}>
              <Text style={[styles.modalButtonText, styles.deleteButtonText]}>Delete</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );  
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#00d163',
  },
  backButton: {
    marginRight: 10,
  },
  backIcon: {
    width: 24,
    height: 24,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  scrollView: {
    flex: 1,
  },
  noDataContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 50,
  },
  noDataIcon: {
    width: 150,
    height: 150,
    marginBottom: 20,
  },
  noDataText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#666',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 0,
    marginBottom: 20,
    marginHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    overflow: 'hidden',
  },
  gambar: {
    width: '100%',
    height: 200,
    resizeMode: 'cover',
  },
  content: {
    padding: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  partNumber: {
    fontSize: 16,
    color: '#4CAF50',
    marginBottom: 5,
  },
  description: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  details: {
    fontSize: 14,
    color: '#333',
    marginBottom: 5,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  moreIcon: {
    width: 18,
    height: 18,
  },
  date: {
    fontSize: 12,
    color: '#999',
    marginTop: 10,
  },
  addButton: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 50,
    height: 50,
    backgroundColor: '#00d163',
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
  },
  addIcon: {
    width: 20,
    height: 20,
    tintColor: '#fff',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContainer: {
    backgroundColor: '#fff',
    padding: 20,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    alignItems: 'center',
  },
  modalButton: {
    width: '100%',
    padding: 15,
    borderBottomWidth: 1,
    borderColor: '#ccc',
    alignItems: 'center',
  },
  modalButtonText: {
    fontSize: 18,
    color: '#00d163',
    fontWeight: 'bold',
  },
  deleteButtonText: {
    color: 'red',
  },
  editButtonText: {
    color: 'black',
  },
  endOfContentText: {
    textAlign: 'center',
    fontSize: 14,
    color: '#B6BBC4',
    padding: 20,
  },
  skeletonCard: {
    backgroundColor: '#e0e0e0',
    borderRadius: 15,
    padding: 0,
    marginBottom: 20,
    marginHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    overflow: 'hidden',
  },
  skeletonImage: {
    width: '100%',
    height: 200,
    backgroundColor: '#c0c0c0',
  },
  skeletonContent: {
    padding: 16,
  },
  skeletonTitle: {
    width: '60%',
    height: 18,
    backgroundColor: '#c0c0c0',
    borderRadius: 4,
    marginBottom: 8,
  },
  skeletonLine: {
    width: '100%',
    height: 14,
    backgroundColor: '#c0c0c0',
    borderRadius: 4,
    marginBottom: 5,
  },
  skeletonDate: {
    width: '40%',
    height: 12,
    backgroundColor: '#c0c0c0',
    borderRadius: 4,
    marginTop: 10,
  },
});

export default KittinganPrint;
