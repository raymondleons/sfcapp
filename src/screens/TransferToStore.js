import React, { useState, useEffect } from 'react';
import { View, Text, Image, StyleSheet, ScrollView, TextInput, TouchableOpacity, StatusBar, Alert, ToastAndroid } from 'react-native';
import axios from 'axios';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const TransferToStore = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [material, setMaterial] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [reload, setReload] = useState(false);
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

  useEffect(() => {
    const fetchData = async () => {
      if (!searchQuery) {
        setMaterial(null);
        return;
      }

      setIsLoading(true);
      try {
        const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material/internal_sn/${searchQuery}`);
        const data = response.data;
        if (data.material && data.material.status === 1) {
          setMaterial(data.material);
          handleTransfer(data.material);
        } else {
          setMaterial(null);
        }
      } catch (error) {
        console.error('Error fetching material:', error);
        setMaterial(null);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [searchQuery, reload]);

  const handleTransfer = async (material) => {
    if (!badge) {
      Alert.alert('Error', 'User badge not found.');
      return;
    }

    try {
      const date = new Date();
      const dateReceived = date.toISOString().split('T')[0];
      const timeReceived = date.toTimeString().split(' ')[0];

      await axios.post('http://win-psfc.cei.com.sg:3000/api/material/update_status', {
        internal_sn: material.internal_sn,
        status: 2,
        badge_received_iqc: badge,
        date_received_iqc: dateReceived,
        time_received_iqc: timeReceived,
      });

      await axios.post('http://win-psfc.cei.com.sg:3000/api/material/update_qty_stock', {
        internal_sn: material.internal_sn,
      });

      ToastAndroid.show('Material status and qty stock updated successfully', ToastAndroid.SHORT);
      setReload(!reload);
      setSearchQuery(''); // Mengosongkan input setelah sukses
    } catch (error) {
      console.error('Error updating material status or qty stock:', error);
      Alert.alert('Error', 'Failed to update material status or qty stock. Please try again.');
    }
  };

  return (
    <>
      <StatusBar backgroundColor="#00d163" barStyle="light-content" />
      <View style={styles.headerContainer}>
        <TouchableOpacity onPress={() => navigation.navigate('Dashboard')} style={styles.backButton}>
          <Image source={require('../assets/icon/back.png')} style={styles.backIcon} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Transfer to Store</Text>
      </View>
      <View style={styles.container}>
        <TextInput
          style={styles.input}
          placeholder="Enter Internal SN"
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholderTextColor="#666"
          autoFocus={true}
        />
      </View>
      <ScrollView style={styles.scrollView}>
      {searchQuery === '' ? (
            <View style={styles.notFoundContainer}>
              <Image source={require('../assets/icon/searching.png')} style={styles.notFoundImage} />
              <Text style={styles.noResultText}>What are you looking for?</Text>
            </View>
          ) : material ? (
          <View style={styles.card}>
            <Image
              source={{ uri: material.gambar ? `http://10.64.3.1/SFC/PTST.Batam/${material.gambar}` : require('../assets/images/no_preview.png') }}
              style={styles.gambar}
            />
            <View style={styles.row}>
              <Text style={styles.title}>{material.internal_sn}</Text>
            </View>
            <Text style={styles.description}>{material.part_desc}</Text>

            {/* Tambahan kolom untuk informasi material lainnya */}
            <View style={styles.row}>
              <Text style={styles.columnTitle}>Part Number:</Text>
              <Text style={styles.columnValue}>{material.part_number}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.columnTitle}>Quantity:</Text>
              <Text style={styles.columnValue}>{material.qty}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.columnTitle}>Location:</Text>
              <Text style={styles.columnValue}>{material.location}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.columnTitle}>Received Date:</Text>
              <Text style={styles.columnValue}>{material.date_received}</Text>
            </View>
          </View>
       ) : (
        !isLoading && (
          <View style={styles.notFoundContainer}>
            <Image source={require('../assets/icon/notfound.png')} style={styles.notFoundImage} />
            <Text style={styles.noResultText}>Material not found</Text>
          </View>
        )
      )}
      </ScrollView>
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
    marginRight: 8, // Atur jarak antara ikon back dan teks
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
  container: {
    padding: 16,
  },
  input: {
    height: 40,
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 16,
    marginBottom: 16,
    backgroundColor: '#fff',
    color: '#333',
    fontSize: 16,
  },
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
    marginBottom: 8, // Tambahkan margin bawah untuk jarak antar kolom
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16, // Menambahkan margin bawah di bawah deskripsi
  },
  columnTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  columnValue: {
    fontSize: 16,
    color: '#666',
  },
  noResultText: {
    textAlign: 'center',
    fontSize: 16,
    color: '#666',
    marginTop: 20,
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
});

export default TransferToStore;
