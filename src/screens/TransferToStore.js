import React, { useState, useEffect } from 'react';
import { View, Text, Image, StyleSheet, ScrollView, TextInput, TouchableOpacity, StatusBar, ToastAndroid, ActivityIndicator } from 'react-native';
import axios from 'axios';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const TransferToStore = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [material, setMaterial] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [reload, setReload] = useState(false);
  const [badge, setBadge] = useState(null);
  const navigation = useNavigation();

  // Fetch user badge from AsyncStorage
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

  // Debounce logic to delay the API request
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (searchQuery) {
        fetchData();
      } else {
        setMaterial(null);
      }
    }, 500); // Delay of 500ms

    return () => clearTimeout(delayDebounceFn); // Cleanup timeout on component unmount or searchQuery change
  }, [searchQuery]);

  // Fetch data from API
  const fetchData = async () => {
    setIsLoading(true);
    try {
      const cleanedQuery = searchQuery.trim(); // Remove any extra spaces
      console.log(`Fetching from: http://win-psfc.cei.com.sg:3000/api/material/internal_sn/${cleanedQuery}`);
  
      const response = await axios.get(
        `http://win-psfc.cei.com.sg:3000/api/material/internal_sn/${cleanedQuery}`,
        {
          headers: {
            'Authorization': 'Bearer token',  // Replace with valid token
            'Content-Type': 'application/json',
          },
        }
      );
      
      const data = response.data;
      console.log('API response:', data);  // Log full response

      if (Array.isArray(data) && data.length > 0 && data[0].status === 3) {
        const material = data[0];

        // Check if internal_sn is available
        if (!material.internal_sn) {
          ToastAndroid.show('Internal SN is missing for this material.', ToastAndroid.SHORT);
          setMaterial(null);
          return;
        }

        // Check if supply_sub_inventory is available in the material object
        if (material.supply_sub_inventory) {
          console.log(`Supply sub-inventory: ${material.supply_sub_inventory}`); // Log the supply_sub_inventory for verification
          setMaterial(material);
          handleTransfer(material);
        } else {
          ToastAndroid.show('Supply sub-inventory not found for this internal SN', ToastAndroid.SHORT);
          setMaterial(null);
        }
      } else {
        setMaterial(null);
        ToastAndroid.show('Material not found or not ready for transfer', ToastAndroid.SHORT);
      }
    } catch (error) {
      console.error('Error fetching material:', error.response?.data || error.message);
      ToastAndroid.show('Failed to fetch material. Please try again.', ToastAndroid.SHORT);
    } finally {
      setIsLoading(false);
    }
};



  // Handle material transfer to IQC
  const handleTransfer = async (material) => {
    if (!badge) {
      ToastAndroid.show('User badge not found.', ToastAndroid.SHORT);
      return;
    }
  
    try {
      const date = new Date();
      const dateReceived = date.toISOString().split('T')[0];
      const timeReceived = date.toTimeString().split(' ')[0];
      const receivedDatetime = `${dateReceived} ${timeReceived}`;
  
      // Validate qty_received or fallback to qty_stock
      const qtyToUse = material.qty_stock > 0 ? material.qty_stock : material.qty_received;
  
      if (qtyToUse <= 0) {
        ToastAndroid.show('Invalid quantity for transfer.', ToastAndroid.SHORT);
        return;
      }
  
      // Prepare data to send to the backend
      const payload = {
        part_id: material.part_id,
        qty_received: qtyToUse, // Use qtyToUse here instead of material.qty_stock
        supply_sub_inventory: material.supply_sub_inventory,
        internal_sn: material.internal_sn,
        badge_transfer_store: badge,
        date_transfer_store: receivedDatetime,
      };
  
      console.log('Sending payload:', payload); // Log the payload for debugging
  
      // Send data to transfer-to-store API
      const response = await axios.post('http://win-psfc.cei.com.sg:3000/api/material/transfer-to-store', payload);
  
      if (response.status === 200) {
        ToastAndroid.show('Material transferred to STORE successfully', ToastAndroid.SHORT);
        setSearchQuery('');
        setMaterial(null);
      } else {
        ToastAndroid.show('Failed to transfer material to STORE. Please try again.', ToastAndroid.SHORT);
      }
    } catch (error) {
      console.error('Error during material transfer to STORE:', error.response?.data || error.message);
      ToastAndroid.show('Failed to transfer material to STORE. Please try again.', ToastAndroid.SHORT);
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
      {isLoading ? (
        <ActivityIndicator size="large" color="#00d163" style={styles.loader} />
      ) : (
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
      )}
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
    marginBottom: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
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
  loader: {
    marginTop: 20,
  },
});

export default TransferToStore;
