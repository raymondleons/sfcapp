import React, { useState, useEffect } from 'react';
import { View, Text, Image, StyleSheet, ScrollView, RefreshControl, Alert, ToastAndroid, TouchableOpacity, Modal, StatusBar } from 'react-native';
import axios from 'axios';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const Receiving = () => {
  const [materials, setMaterials] = useState([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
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
      const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material?badge=${badge}`);
      const data = response.data;
      if (Array.isArray(data)) {
        setMaterials(data.sort((a, b) => b.id_received - a.id_received));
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
      <StatusBar backgroundColor="#33da82" barStyle="light-content" />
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
        {materials.map((material, index) => (
          <View key={material.id_received} style={[styles.card, index === 0 ? { marginTop: 20 } : null]}>
            <Image source={{ uri: material.gambar ? 'http://10.64.3.1/SFC/PTST.Batam/' + material.gambar : '../assets/images/no_preview.png' }} style={styles.gambar} />
            <View style={styles.content}>
              <View style={styles.row}>
                <Text style={styles.title}>{material.internal_sn}</Text>
                <TouchableOpacity onPress={() => openModal(material)}>
                  <Image source={require('../assets/icon/more.png')} style={styles.moreIcon} />
                </TouchableOpacity>
              </View>
              <Text style={styles.partNumber}>Part Number: {material.part_number}</Text>
              <Text style={styles.description}>Description: {material.part_desc}</Text>
              <Text style={styles.details}>Quantity: {material.qty_received}</Text>
              <Text style={styles.details}>Location: {material.location_rack}</Text>
              <Text style={styles.date}>{new Date(material.received_date).toLocaleDateString()}</Text>
            </View>
          </View>
        ))}
        <Text style={styles.endOfContentText}>Itu aja untuk sekarang!</Text>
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
            <TouchableOpacity style={styles.modalButton}>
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
    width: 18, // Ukuran ikon lebih kecil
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
    width: 50, // Ukuran lingkaran lebih kecil
    height: 50, // Ukuran lingkaran lebih kecil
    backgroundColor: '#00d163',
    borderRadius: 25, // Pastikan setengah dari width dan height
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
  },
  addIcon: {
    width: 20, // Ukuran ikon lebih kecil
    height: 20, // Ukuran ikon lebih kecil
    tintColor: '#fff', // Warna ikon add diubah menjadi putih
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
});

export default Receiving;
