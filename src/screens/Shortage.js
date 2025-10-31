import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, FlatList, Alert, ActivityIndicator, Image, StatusBar } from 'react-native';
import axios from 'axios';
import { useNavigation } from '@react-navigation/native';

const Shortage = () => {
  const [jobOrders, setJobOrders] = useState([]);
  const [selectedJobOrder, setSelectedJobOrder] = useState('Select a Job Order');
  const [partNumbers, setPartNumbers] = useState([]);
  const [selectedPartNumber, setSelectedPartNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const navigation = useNavigation();

  useEffect(() => {
    fetchJobOrders();
  }, []);

  const fetchJobOrders = async () => {
    try {
      setLoading(true);
      const response = await axios.get('http://win-psfc.cei.com.sg:3000/api/material/shortages');
      setJobOrders(response.data);
    } catch (error) {
      console.error('Error fetching job orders:', error);
      Alert.alert('Error', 'Failed to fetch job orders with shortages.');
    } finally {
      setLoading(false);
    }
  };

  const fetchPartNumbers = async (jobOrder) => {
    try {
      setLoading(true);
      const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material/oracle?job_order=${jobOrder}`);
      // Ensure response is valid JSON and not HTML or another format
      if (typeof response.data === 'object') {
        setPartNumbers(response.data);
        if (response.data.length > 0) {
          setSelectedPartNumber(response.data[0].part_number);
        }
      } else {
        console.error('Invalid API response:', response.data);
        Alert.alert('Error', 'Invalid response from the server.');
      }
    } catch (error) {
      console.error('Error fetching part numbers:', error);
      Alert.alert('Error', 'Failed to fetch part numbers for the selected job order.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectJobOrder = (jobOrder) => {
    setSelectedJobOrder(jobOrder);
    setIsDropdownOpen(false);
    fetchPartNumbers(jobOrder);
  };

  return (
    <>
      <StatusBar backgroundColor="#00d163" barStyle="light-content" />

      {/* Navbar */}
      <View style={styles.navbar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Image source={require('../assets/icon/back.png')} style={styles.backIcon} />
        </TouchableOpacity>
        <Text style={styles.navbarTitle}>Shortage List</Text>
      </View>

      <View style={styles.container}>
        <Text style={styles.label}>Select Job Order</Text>
        <TouchableOpacity
          style={styles.dropdown}
          onPress={() => setIsDropdownOpen(!isDropdownOpen)}
        >
          <Text style={styles.dropdownText}>{selectedJobOrder}</Text>
          <Image source={require('../assets/icon/dropdown.png')} style={styles.dropdownIcon} />
        </TouchableOpacity>

        {isDropdownOpen && (
          <View style={styles.dropdownOptions}>
            <FlatList
              data={jobOrders}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.dropdownOption}
                  onPress={() => handleSelectJobOrder(item.job_order)}
                >
                  <Text style={styles.dropdownOptionText}>{item.job_order}</Text>
                </TouchableOpacity>
              )}
              keyExtractor={(item, index) => index.toString()}
            />
          </View>
        )}

        {selectedJobOrder && selectedJobOrder !== 'Select a Job Order' ? (
          <ScrollView>
            <View style={styles.card}>
              <Text style={styles.label}>Part Number</Text>
              <TextInput
                style={styles.inactiveInput}
                value={selectedPartNumber}
                editable={false}
              />
            </View>
          </ScrollView>
        ) : (
          <Text style={styles.infoText}>Please select a job order to view part numbers with shortages.</Text>
        )}

        {loading && <ActivityIndicator size="large" color="#00d163" />}
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  navbar: {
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
  navbarTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#f5f5f5',
  },
  label: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  dropdown: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  dropdownText: {
    fontSize: 16,
    color: '#333',
  },
  dropdownIcon: {
    width: 20,
    height: 20,
  },
  dropdownOptions: {
    backgroundColor: '#fff',
    marginTop: 5,
    borderRadius: 8,
    paddingVertical: 10,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  dropdownOption: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  dropdownOptionText: {
    fontSize: 16,
    color: '#333',
  },
  card: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 8,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  inactiveInput: {
    backgroundColor: '#e0e0e0',
    padding: 16,
    borderRadius: 8,
    color: '#333',
    fontSize: 16,
    marginBottom: 20,
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    marginTop: 20,
    textAlign: 'center',
  },
});

export default Shortage;
