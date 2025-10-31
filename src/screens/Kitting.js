import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  StatusBar, 
  Image, 
  FlatList, 
  Alert, 
  TextInput 
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import axios from 'axios';

const KittingList = () => {
  const [jobOrders, setJobOrders] = useState([]);           
  const [selectedJobOrder, setSelectedJobOrder] = useState(null); 
  const [subInventories, setSubInventories] = useState([]);   
  const [selectedSubInventory, setSelectedSubInventory] = useState(''); 
  const [searchText, setSearchText] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false); // Tambahkan state ini
  const inputRef = useRef(null); 
  const navigation = useNavigation();

  useEffect(() => {
    inputRef.current?.focus(); 
  }, []);

  const fetchJobOrders = async (search = '') => {
    try {
      const url = `http://win-psfc.cei.com.sg:3000/api/job-order?search=${search}`;
      const response = await axios.get(url);
      const filteredJobOrders = response.data.filter(item => {
        return item.supply_sub_inventory &&
               !item.supply_sub_inventory.toUpperCase().includes("SMT");
      });
      const uniqueJobOrders = Array.from(
        new Map(filteredJobOrders.map(item => [item.job_order, item])).values()
      );
      setJobOrders(uniqueJobOrders);
    } catch (error) {
      console.error('Error fetching job orders:', error);
      Alert.alert('Network Error', 'Unable to fetch job orders.');
      setJobOrders([]);
    }
  };

  const handleJobOrderChange = (text) => {
    const upperCaseText = text.toUpperCase(); // Ubah teks menjadi huruf besar
    setSearchText(upperCaseText);
    setSelectedJobOrder(null);
    setSubInventories([]);  
    setSelectedSubInventory('');
    if (upperCaseText.trim().length > 0) {
      fetchJobOrders(upperCaseText);
    } else {
      setJobOrders([]);
    }
  };

  const handleJobOrderSelect = (jobOrderObj) => {
    setSelectedJobOrder(jobOrderObj);
    setSearchText(jobOrderObj.job_order);
    setJobOrders([]);
    fetchJobOrderDetails(jobOrderObj.job_order);
  };

  const fetchJobOrderDetails = async (jobOrder) => {
    try {
      const url = `http://win-psfc.cei.com.sg:3000/api/job-order?search=${jobOrder}`;
      const response = await axios.get(url);
      const matchingItems = response.data.filter(item => 
        item.job_order === jobOrder && item.supply_sub_inventory
      );
      let inventories = [];
      matchingItems.forEach(item => {
        if (typeof item.supply_sub_inventory === 'string') {
          inventories = inventories.concat(item.supply_sub_inventory.split(',').map(val => val.trim()));
        } else if (Array.isArray(item.supply_sub_inventory)) {
          inventories = inventories.concat(item.supply_sub_inventory);
        }
      });
      inventories = inventories.filter((value, index, self) => self.indexOf(value) === index);
      setSubInventories(inventories);
    } catch (error) {
      console.error('Error fetching job order details:', error);
      Alert.alert('Network Error', 'Unable to fetch job order details.');
    }
  };

  const handleIssueSelect = (item) => {
    setSelectedSubInventory(item);
    setIsDropdownOpen(false);
  };

  const handleKittingNow = () => {
    navigation.navigate('KittingDetails', {
      jobOrder: selectedJobOrder.job_order,
      issueToArea: selectedSubInventory
    });
  };

  return (
    <>
      <StatusBar backgroundColor="#00d163" barStyle="light-content" />
      <View style={styles.navbar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Image source={require('../assets/icon/back.png')} style={styles.backIcon} />
        </TouchableOpacity>
        <Text style={styles.navbarTitle}>Kitting List</Text>
      </View>

      <View style={styles.container}>
        <Text style={styles.label}>Input Job Order</Text>
        <TextInput
          ref={inputRef}
          style={styles.inputControl}
          value={searchText}
          onChangeText={handleJobOrderChange}
          placeholder="Enter Job Order"
          autoCapitalize="characters" // Memastikan keyboard menampilkan huruf besar
        />

        {jobOrders.length > 0 && (
          <FlatList
            data={jobOrders}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.dropdownOption}
                onPress={() => handleJobOrderSelect(item)}
              >
                <Text style={styles.dropdownOptionText}>{item.job_order}</Text>
              </TouchableOpacity>
            )}
            keyExtractor={(item, index) => index.toString()}
            style={styles.dropdownList}
          />
        )}

        {selectedJobOrder && (
          <>
            <Text style={styles.label}>Select Issue to</Text>
            <TouchableOpacity
              style={styles.dropdown}
              onPress={() => setIsDropdownOpen(!isDropdownOpen)}
            >
              <Text style={styles.dropdownText}>
                {selectedSubInventory || 'Choose Issue to Area'}
              </Text>
              <Image source={require('../assets/icon/dropdown.png')} style={styles.dropdownIcon} />
            </TouchableOpacity>

            {isDropdownOpen && (
              <FlatList
                data={subInventories}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.dropdownOption}
                    onPress={() => handleIssueSelect(item)}
                  >
                    <Text style={styles.dropdownOptionText}>{item}</Text>
                  </TouchableOpacity>
                )}
                keyExtractor={(item, index) => index.toString()}
                style={styles.dropdownList}
              />
            )}
          </>
        )}

        <TouchableOpacity style={styles.kittingButton} onPress={handleKittingNow}>
          <Text style={styles.kittingButtonText}>Kitting Now</Text>
        </TouchableOpacity>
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
    backgroundColor: '#f5f5f5',
    padding: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  inputControl: {
    height: 50,
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    borderRadius: 12,
    fontSize: 15,
    fontWeight: '500',
    color: '#222',
    borderWidth: 1,
    borderColor: '#C9D3DB',
    marginBottom: 20,
  },
  dropdownList: {
    backgroundColor: '#fff',
    marginTop: 5,
    borderRadius: 8,
    paddingVertical: 10,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    maxHeight: 200,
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
  dropdown: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#C9D3DB',
    marginBottom: 10,
  },
  dropdownText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#222',
  },
  dropdownIcon: {
    width: 20,
    height: 20,
  },
  kittingButton: {
    backgroundColor: '#00d163',
    paddingVertical: 16,
    borderRadius: 8,
    marginTop: 20,
    alignItems: 'center',
  },
  kittingButtonText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: 'bold',
  },
});

export default KittingList;
