import React, { useState, useEffect } from 'react';
import { View, Text, Image, StyleSheet, ScrollView, RefreshControl, Alert, ToastAndroid, TouchableOpacity, Modal, StatusBar } from 'react-native';
import axios from 'axios';
import { Header } from 'react-native-elements';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import RNPrint from 'react-native-print'; // Import modul RNPrint
import { Buffer } from 'buffer'; // Import Buffer dari library buffer

const getBarcodeBase64 = async (text) => {
  try {
    const response = await axios.get(`https://bwipjs-api.metafloor.com/?bcid=code128&text=${text}&scale=2&height=8&includetext=false`, { responseType: 'arraybuffer' });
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
    const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material/master/part_id/${partId}`);
    console.log('API Response:', response.data); // Log respons API
    return response.data.part_number;
  } catch (error) {
    console.error('Error fetching part number:', error);
    return null;
  }
};

const Receiving = () => {
  const [materials, setMaterials] = useState([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedMaterial, setSelectedMaterial] = useState(null);
  const [badge, setBadge] = useState(null); // State for user badge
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
    if (!badge) return; // Ensure badge is available

    setIsRefreshing(true);
    try {
      const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material?badge=${badge}`);
      const data = response.data;
      if (Array.isArray(data)) {
        const promises = data.map(material => getPartNumber(material.part_id));
        const partNumbers = await Promise.all(promises);

        const updatedData = data.map((material, index) => ({
          ...material,
          partNumber: partNumbers[index]
        }));

        updatedData.sort((a, b) => b.id_received - a.id_received);
        setMaterials(updatedData);
      } else {
        console.error('Data received is not an array:', data);
        Alert.alert('Error', 'Failed to fetch data. Please try again later.');
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      Alert.alert('Error', 'Failed to fetch data. Please try again later.');
    } finally {
      setIsRefreshing(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      fetchData();
    }, [badge]) // Re-fetch data when badge changes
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
  
    const partNumber = await getPartNumber(selectedMaterial.part_id);
    if (!partNumber) {
      Alert.alert('Error', 'Failed to fetch part number. Please try again.');
      return;
    }
  
    const html = `
      <html>
        <head>
          <style>
            body {
              font-size: 10px; /* Maintain the font size */
            }
            .barcode {
              width: 150px; /* Specific width for the barcode */
              height: 20px; /* Specific height for the barcode */
            }
            h6 {
              margin: 0;
              padding: 5px;
              font-size: 15px; /* Increased font size for headers */
              color: #fff;
              background-color: #00CED1; /* Background color for the title */
            }
            .small-text {
              font-size: 15px; /* Font size for detail text */
            }
          </style>
        </head>
        <body>
          <table width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td width="100%" style="background-color:#00CED1;"><h6><b>MAIN STORE [PTST]</b></h6></td>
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
              <td class="small-text" style="padding-top:2px;">P/N: ${partNumber}</td>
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

  const handleEdit = () => {
    Alert.alert('Edit', `Edit ${selectedMaterial.internal_sn}`);
    closeModal();
  };

  const handleDeleteConfirmation = () => {
    Alert.alert(
      'Confirmation',
      'Are you sure you want to delete this item?',
      [
        {
          text: 'Cancel',
          onPress: () => closeModal(),
          style: 'cancel',
        },
        {
          text: 'Yes',
          onPress: handleDelete
        },
      ],
      { cancelable: false }
    );
  };

  const handleDelete = async () => {
    try {
      await axios.delete(`http://win-psfc.cei.com.sg:3000/api/material/${selectedMaterial.id_received}`);
      ToastAndroid.showWithGravity(
        'Item deleted successfully',
        ToastAndroid.LONG,
        ToastAndroid.BOTTOM
      );
      fetchData();
    } catch (error) {
      if (error.response) {
        const { status, data } = error.response;
        console.error('Error deleting material:', status, data);
        Alert.alert('Error', `Failed to delete material: ${status} - ${data}`);
      } else if (error.request) {
        console.error('No response received:', error.request);
        Alert.alert('Error', 'No response received from server. Please try again later.');
      } else {
        console.error('Error setting up request:', error.message);
        Alert.alert('Error', 'An unexpected error occurred. Please try again later.');
      }
    } finally {
      closeModal();
    }
  };

  return (
    <>
      <StatusBar backgroundColor="#00d163" barStyle="light-content" />
      <Header
        leftComponent={
          <TouchableOpacity onPress={() => navigation.navigate('Dashboard')}>
            <Image source={require('../assets/icon/back.png')} style={{ width: 24, height: 24 }} />
          </TouchableOpacity>
        }
        centerComponent={{ text: 'Receiving', style: { color: '#fff', fontSize: 18, fontWeight: 'bold' } }}
        containerStyle={{ backgroundColor: '#00d163' }}
      />
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
          />
        }
      >
        {materials.map((material, index) => (
          <View key={index} style={styles.card}>
            <Image source={{ uri: material.gambar ? 'http://10.64.3.1/SFC/PTST.Batam/' + material.gambar : '../assets/images/no_preview.png' }} style={styles.gambar} />
            <View style={styles.row}>
              <Text style={styles.title}>{material.internal_sn}</Text>
              <TouchableOpacity onPress={() => openModal(material)}>
                <Image source={require('../assets/icon/more.png')} style={{ width: 18, height: 18 }} />
              </TouchableOpacity>
            </View>
            <Text style={styles.description}>{material.partNumber}</Text>
            <Text style={styles.description}>{material.part_desc}</Text>
          </View>
        ))}
        <Text style={styles.endOfContentText}>That's all for now!</Text>
      </ScrollView>
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={closeModal}
      >
        <TouchableOpacity style={styles.modalOverlay} onPress={closeModal}>
          <View style={styles.modalContainer}>
            <TouchableOpacity onPress={handlePrintLabel} style={styles.modalButton}>
              <Text style={styles.modalButtonText}>Print Label</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleEdit} style={styles.modalButton}>
              <Text style={[styles.modalButtonText, styles.editButtonText]}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleDeleteConfirmation} style={styles.modalButton}>
              <Text style={[styles.modalButtonText, styles.deleteButtonText]}>Delete</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
      <TouchableOpacity
        style={styles.addButton}
        onPress={() => navigation.navigate('AddNew', { badge })} // Pass badge to AddNew screen
      >
        <Image source={require('../assets/icon/add-new.png')} style={{ width: 18, height: 18 }} />
      </TouchableOpacity>
    </>
  );
};

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    margin: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  gambar: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    color: '#666',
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
  addButton: {
    position: 'absolute',
    bottom: 30,
    right: 30,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#00d163',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  endOfContentText: {
    textAlign: 'center',
    fontSize: 14,
    color: '#B6BBC4',
    padding: 20,
  },
});

export default Receiving;
