import React, { useState, useEffect } from 'react';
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
  Button,
} from 'react-native';
import axios from 'axios';
import { useNavigation } from '@react-navigation/native';

const MasterData = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selectedMaterial, setSelectedMaterial] = useState(null);
  const [subLocation, setSubLocation] = useState('');
  const navigation = useNavigation();

  useEffect(() => {
    if (searchQuery) {
      fetchMaterials();
    }
  }, [searchQuery]);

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

  const openModal = (material) => {
    if (material) {
      setSelectedMaterial(material);
      setSubLocation(material.sub_location || ''); // Set sub_location correctly
      setModalVisible(true);
    }
  };

  const closeModal = () => {
    setModalVisible(false);
    setTimeout(() => {
      setSelectedMaterial(null);
      setEditMode(false);
    }, 300); // Tambahkan delay untuk memastikan modal benar-benar tertutup sebelum state di-reset
  };

  const handleEdit = () => {
    setEditMode(true);
  };

  const handleSave = async () => {
    if (selectedMaterial && selectedMaterial.internal_sn) {
      try {
        const updatedData = {
          sub_location: subLocation,
        };

        await axios.put(
          `http://win-psfc.cei.com.sg:3000/api/material/internal_sn/sublocation/${selectedMaterial.internal_sn}`,
          updatedData
        );
        ToastAndroid.show('Sub Location updated successfully', ToastAndroid.SHORT);

        await fetchMaterials(); // Refresh list setelah update

        closeModal();
      } catch (error) {
        console.error('Error updating Sub Location:', error);
        ToastAndroid.show('Failed to update Sub Location', ToastAndroid.SHORT);
      }
    } else {
      ToastAndroid.show('No material selected for update', ToastAndroid.SHORT);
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
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={closeModal}
      >
        <TouchableOpacity style={styles.modalOverlay} onPress={closeModal}>
          <View style={styles.modalContainer}>
            {selectedMaterial ? (
              editMode ? (
                <>
                  <Text style={styles.modalTitle}>Edit Material</Text>
                  <View style={styles.inputContainer}>
                    <Text style={styles.label}>Internal SN:</Text>
                    <TextInput
                      style={styles.inactiveInput}
                      value={selectedMaterial.internal_sn}
                      editable={false}
                    />
                    <Text style={styles.label}>Part Description:</Text>
                    <TextInput
                      style={styles.inactiveInput}
                      value={selectedMaterial.part_desc}
                      editable={false}
                    />
                    <Text style={styles.label}>Part Number:</Text>
                    <TextInput
                      style={styles.inactiveInput}
                      value={selectedMaterial.part_number}
                      editable={false}
                    />
                    <Text style={styles.label}>Location:</Text>
                    <TextInput
                      style={styles.inactiveInput}
                      value={selectedMaterial.location_rack}
                      editable={false}
                    />
                    <Text style={styles.label}>Sub Location:</Text>
                    <TextInput
                      style={styles.editableInput}
                      placeholder="Enter Sub Location"
                      value={subLocation}
                      onChangeText={setSubLocation}
                    />
                  </View>
                  <Button title="Save" onPress={handleSave} color="#00d163" />
                </>
              ) : (
                <>
                  <Text style={styles.modalTitle}>Material Options</Text>
                  <TouchableOpacity style={styles.modalButton} onPress={handleEdit}>
                    <Text style={[styles.modalButtonText, styles.editButtonText]}>Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.modalButton}>
                    <Text style={[styles.modalButtonText, styles.deleteButtonText]}>Delete</Text>
                  </TouchableOpacity>
                </>
              )
            ) : (
              <Text>No material selected</Text>
            )}
          </View>
        </TouchableOpacity>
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
  },
  editButtonText: {
    color: 'black',
  },
});

export default MasterData;
