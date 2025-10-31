import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StatusBar,
  Modal,
  ActivityIndicator,
  ToastAndroid,
  Alert,
} from 'react-native';
import axios from 'axios';
import RNPrint from 'react-native-print';
import { useNavigation } from '@react-navigation/native';
import RNFetchBlob from 'rn-fetch-blob';
import AsyncStorage from '@react-native-async-storage/async-storage';

const getBarcodeBase64 = async (text) => {
  try {
    let imageUrl = `https://bwipjs-api.metafloor.com/?bcid=code128&text=${encodeURIComponent(text)}&scale=2&height=8&includetext=false`;
    const resp = await RNFetchBlob.config({
      fileCache: true,
    }).fetch('GET', imageUrl);
    const base64 = await resp.base64();
    await AsyncStorage.setItem(`barcode_${text}`, base64);
    return 'data:image/png;base64,' + base64;
  } catch (error) {
    console.error('Error generating barcode:', error);
    return null;
  }
};

const MasterData = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [qtyModalVisible, setQtyModalVisible] = useState(false);
  const [selectedMaterial, setSelectedMaterial] = useState(null);
  const [qty, setQty] = useState('');
  const navigation = useNavigation();
  const [deleteConfirmModalVisible, setDeleteConfirmModalVisible] = useState(false);
  const [qtyIssue, setQtyIssue] = useState('');
  const inputRef = useRef(null); // Tambahkan useRef

  useEffect(() => {
    if (searchQuery) {
      fetchMaterials();
    }
    if (inputRef.current) {
      inputRef.current.focus(); // Atur fokus ke TextInput
    }
  }, [searchQuery]); // useEffect dijalankan setiap kali searchQuery berubah

  const fetchMaterials = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material/internal_sn/${searchQuery}`);
      const data = response.data;

      if (Array.isArray(data) && data.length > 0) {
        setMaterials(data);
        setSearchQuery(''); // Reset the search query when valid data is found
      } else {
        setMaterials([]);
        ToastAndroid.show('No materials found', ToastAndroid.SHORT);
      }
    } catch (error) {
      console.error('Error fetching materials:', error);
      ToastAndroid.show('Failed to fetch materials', ToastAndroid.SHORT);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteMaterial = async () => {
    if (!selectedMaterial) return;

    try {
      await axios.delete(`http://win-psfc.cei.com.sg:3000/api/material/${selectedMaterial.id_received}`);
      setMaterials((prevMaterials) =>
        prevMaterials.filter((material) => material.id_received !== selectedMaterial.id_received)
      );
      closeModal();
      ToastAndroid.show('Material deleted successfully!', ToastAndroid.SHORT);
    } catch (error) {
      console.error('Error deleting material:', error);
      ToastAndroid.show('Failed to delete material', ToastAndroid.SHORT);
    }
  };

  const handleEditMaterial = () => {
    if (!selectedMaterial) return;
    navigation.navigate('EditMaterial', { material: selectedMaterial });
  };

  const openModal = (material) => {
    if (material) {
      setSelectedMaterial(material);
      setModalVisible(true);
    }
  };

  const openDeleteConfirmModal = () => {
    setModalVisible(false);
    setDeleteConfirmModalVisible(true);
  };

  const closeDeleteConfirmModal = () => {
    setDeleteConfirmModalVisible(false);
  };

  const closeModal = () => {
    setModalVisible(false);
    setSelectedMaterial(null);
    setQty('');
  };

  const openQtyModal = () => {
    setModalVisible(false);
    setQtyModalVisible(true);
  };

  const closeQtyModal = () => {
    setQtyModalVisible(false);
    setQtyIssue('');
  };

  const handleQtySubmit = () => {
    if (!qtyIssue || isNaN(qtyIssue) || Number(qtyIssue) <= 0) {
      Alert.alert('Invalid Quantity', 'Please enter a valid quantity.');
      return;
    }

    closeQtyModal();
    handlePrintLabel();
  };

  const handlePrintLabel = async () => {
    if (!selectedMaterial) return;

    if (!qtyIssue || isNaN(qtyIssue) || Number(qtyIssue) <= 0) {
        Alert.alert('Invalid Quantity', 'Please enter a valid quantity.');
        return;
    }

    const barcodeInternalSNBase64 = await getBarcodeBase64(selectedMaterial.internal_sn);
    const barcodePartNumberBase64 = await getBarcodeBase64(selectedMaterial.part_number);

    if (!barcodeInternalSNBase64 || !barcodePartNumberBase64) {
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
                        width: 190px;
                        height: 20px;
                    }
                    h6 {
                        margin: 0;
                        padding: 5px;
                        padding-left: 18px;
                        font-size: 13px;
                        color: black;
                    }
                    .small-text {
                        font-size: 13px;
                        padding-left: 18px;
                    }
                </style>
            </head>
            <body>
                <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                        <td width="100%" style="text-color:#00CED1;"><h6><b>PT SURYA TEKNOLOGI [PTST]</b></h6></td>
                        <td width="20%"></td>
                    </tr>
                    <tr>
                        <td class="small-text" style="padding-top:2px;">S/N: ${selectedMaterial.internal_sn}</td>
                        <td></td>
                    </tr>
                    <tr>
                        <td colspan="2" class="small-text" style="padding-top:2px;">
                            <img src="${barcodeInternalSNBase64}" class="barcode" /><br/>
                        </td>
                    </tr>
                    <tr>
                        <td class="small-text" style="padding-top:2px;">P/N: ${selectedMaterial.part_number}</td>
                        <td></td>
                    </tr>
                    <tr>
                        <td colspan="2" class="small-text" style="padding-top:2px;">
                            <img src="${barcodePartNumberBase64}" class="barcode" /><br/>
                        </td>
                    </tr>
                    <tr>
                        <td class="small-text" style="padding-top:2px;">PO: ${selectedMaterial.po}</td>
                        <td></td>
                    </tr>
                    <tr>
                        <td class="small-text" style="padding-top:2px;">
                            <span style="margin-right: 60px;">RT: ${selectedMaterial.receipt_traveller}</span>
                            Qty: ${qtyIssue}
                        </td>
                        <td></td>
                    </tr>
                    <tr>
                        <td class="small-text" style="padding-top:2px;font-size: 9px;">Location:  
                        <span style="font-size: 9px;">${selectedMaterial.location_rack}</span>
                        </td>
                        <td></td>
                    </tr>
                    <tr>
                        <td colspan="2" class="small-text" style="padding-top:2px; font-size: 9px;">${selectedMaterial.part_desc}</td>
                    </tr>
                </table>
            </body>
        </html>
    `;

    try {
        console.log('Before print');
        await RNPrint.print({ html });
        console.log('After print');
        ToastAndroid.show('Label printed successfully!', ToastAndroid.SHORT);
    } catch (error) {
        console.error('Printing Error:', error);
        Alert.alert('Error', 'Failed to print label. Please try again.');
    } finally {
      closeModal();
      closeQtyModal();
      setSearchQuery('');
      navigation.replace('MasterData'); // Ganti dengan replace
      console.log('After navigation');
    }
};
  
  return (
    <>
      <StatusBar backgroundColor="#00d163" barStyle="light-content" />
      <View style={styles.headerContainer}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Image source={require('../assets/icon/back.png')} style={styles.backIcon} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Master Data</Text>
      </View>
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Image source={require('../assets/icon/search.png')} style={styles.searchIcon} />
          <View style={styles.separator} />
          <TextInput
            style={styles.input}
            placeholder="Search by Internal SN"
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor="#666"
            autoFocus={true}
          />
        </View>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#00d163" style={styles.loader} />
      ) : (
        <ScrollView style={styles.scrollView}>
          {materials.length > 0 ? (
            materials.map((material) => (
              <View key={material.internal_sn} style={styles.card}>
                <Image
                  source={
                    material.gambar && typeof material.gambar === 'string'
                      ? { uri: `http://10.64.3.1/SFC/PTST.Batam/${material.gambar}` }
                      : require('../assets/images/no_preview.png')
                  }
                  style={styles.gambar}
                />
                <View style={styles.cardContent}>
                  <View style={styles.row}>
                    <Text style={styles.title}>{material.internal_sn}</Text>
                    <TouchableOpacity onPress={() => openModal(material)} style={styles.moreButton}>
                      <Image source={require('../assets/icon/more.png')} style={styles.moreIcon} />
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.description}>{material.part_desc}</Text>
                  <View style={styles.detailsRow}>
                    <Text style={styles.columnTitle}>Part Number:</Text>
                    <Text style={styles.columnValue}>{material.part_number}</Text>
                  </View>
                  <View style={styles.detailsRow}>
                    <Text style={styles.columnTitle}>Location:</Text>
                    <Text style={styles.columnValue}>{material.location_rack}</Text>
                  </View>
                  <View style={styles.detailsRow}>
                    <Text style={styles.columnTitle}>Sub Location:</Text>
                    <Text style={styles.columnValue}>{material.remarks_received}</Text>
                  </View>
                  <View style={styles.detailsRow}>
                    <Text style={styles.columnTitle}>Qty Stock:</Text>
                    <Text style={styles.columnValue}>{material.qty_stock}</Text>
                  </View>
                </View>
              </View>
            ))
          ) : (
            <View style={styles.notFoundContainer}>
              <Image source={require('../assets/icon/notfound.png')} style={styles.notFoundImage} />
              <Text style={styles.noResultText}>No materials found</Text>
            </View>
          )}
        </ScrollView>
      )}

      <Modal animationType="slide" transparent={true} visible={qtyModalVisible} onRequestClose={closeQtyModal}>
        <TouchableOpacity style={styles.qtyModalOverlay} onPress={closeQtyModal} activeOpacity={1}>
          <TouchableOpacity style={styles.qtyModalContainer} activeOpacity={1} onPress={() => {}}>
            <Text style={styles.qtyModalTitle}>Enter Qty Issues</Text>
            <TextInput
              style={styles.qtyInput}
              placeholder="Quantity"
              keyboardType="numeric"
              value={qtyIssue}
              onChangeText={(text) => setQtyIssue(text.replace(/[^0-9]/g, ''))}
              autoFocus={true}
            />
            <TouchableOpacity style={styles.submitButton} onPress={handleQtySubmit}>
              <Text style={styles.submitButtonText}>Submit</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      <Modal animationType="slide" transparent={true} visible={modalVisible} onRequestClose={closeModal}>
        <TouchableOpacity style={styles.modalOverlay} onPress={closeModal}>
          <View style={styles.modalContainer}>
            {selectedMaterial ? (
              <>
                <Text style={styles.modalTitle}>Material Options</Text>
                <TouchableOpacity onPress={openQtyModal} style={styles.modalButton}>
                  <Text style={styles.modalButtonText}>Print Label</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={openDeleteConfirmModal} style={styles.modalButton}>
                  <Text style={styles.deleteButtonText}>Delete Material</Text>
                </TouchableOpacity>
              </>
            ) : (
              <Text>No material selected</Text>
            )}
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal animationType="slide" transparent={true} visible={deleteConfirmModalVisible} onRequestClose={closeDeleteConfirmModal}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Are you sure you want to delete this material?</Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity onPress={handleDeleteMaterial} style={styles.modalButton}>
                <Text style={styles.modalButtonText}>Yes, Delete</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={closeDeleteConfirmModal} style={styles.modalButton}>
                <Text style={styles.modalButtonText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#00d163',
  },
  backButton: {
    marginRight: 8,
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
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginTop: 16,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 45,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 3,
  },
  searchIcon: {
    width: 20,
    height: 20,
    marginRight: 10,
  },
  separator: {
    width: 1,
    height: '70%',
    backgroundColor: '#ccc',
    marginHorizontal: 10,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
  scrollView: {
    flex: 1,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    margin: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
    overflow: 'hidden',
  },
  gambar: {
    width: '100%',
    height: 150,
    resizeMode: 'cover',
  },
  cardContent: {
    padding: 16,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  description: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  columnTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginRight: 4,
  },
  columnValue: {
    fontSize: 14,
    color: '#666',
    flex: 1,
    textAlign: 'right',
  },
  moreButton: {
    padding: 5,
  },
  moreIcon: {
    width: 20,
    height: 20,
  },
  notFoundContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 50,
  },
  notFoundImage: {
    width: 150,
    height: 150,
    marginBottom: 20,
  },
  noResultText: {
    fontSize: 18,
    color: '#666',
  },
  loader: {
    marginTop: 20,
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
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  inputContainer: {
    width: '100%',
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  inactiveInput: {
    backgroundColor: '#f0f0f0',
    padding: 10,
    borderRadius: 8,
    marginBottom: 8,
    color: '#666',
  },
  editableInput: {
    backgroundColor: '#fff',
    padding: 10,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#ccc',
    color: '#333',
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
    fontSize: 18,
    fontWeight: 'bold',
  },
  editButtonText: {
    color: 'black',
  },
  qtyModalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  qtyModalContainer: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 10,
    width: '80%',
    alignItems: 'center',
  },
  qtyModalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  qtyInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 5,
    padding: 10,
    width: '100%',
    marginBottom: 20,
    textAlign: 'center',
  },
  printButton: {
    backgroundColor: '#00d163',
    padding: 10,
    borderRadius: 5,
    alignItems: 'center',
    width: '100%',
    marginBottom: 10,
  },
  printButtonText: {
    fontSize: 18,
    color: '#000000',
    fontWeight: 'bold',
  },
  cancelButton: {
    alignItems: 'center',
    padding: 10,
  },
  cancelButtonText: {
    color: 'red',
    fontSize: 16,
  },
  submitButton: {
    backgroundColor: '#00d163',
    padding: 10,
    borderRadius: 5,
    alignItems: 'center',
    width: '100%',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
  },
});

export default MasterData;
