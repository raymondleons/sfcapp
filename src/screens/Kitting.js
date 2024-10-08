import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StatusBar, Image, FlatList, Alert, TextInput } from 'react-native';
import axios from 'axios';
import { useNavigation } from '@react-navigation/native';

const KittingList = () => {
  const [jobOrders, setJobOrders] = useState([]); // Store the job orders
  const [selectedJobOrder, setSelectedJobOrder] = useState('Select a Job Order'); // Track selected job order
  const [isDropdownOpen, setIsDropdownOpen] = useState(false); // Control dropdown visibility
  const [qtyIssue, setQtyIssue] = useState(null); // Store the qty_issue for the selected job order
  const [issueToArea, setIssueToArea] = useState(null); // Store the issue to area for the selected job order
  const [subInventories, setSubInventories] = useState([]); // Store sub inventories
  const [selectedSubInventory, setSelectedSubInventory] = useState(''); // Track selected sub inventory
  const [isSubInventoryDropdownOpen, setIsSubInventoryDropdownOpen] = useState(false); // Control sub-inventory dropdown visibility
  const navigation = useNavigation();

  useEffect(() => {
    fetchJobOrders(); // Fetch job orders on component mount
  }, []);

  // Fetch job orders from the API
  const fetchJobOrders = async () => {
    try {
      const response = await axios.get('http://win-psfc.cei.com.sg:3000/api/material/kitting/');
      const jobOrdersData = response.data.map(item => item.job_order);
      setJobOrders(jobOrdersData); // Save the job orders
    } catch (error) {
      console.error('Error fetching job orders:', error);
      Alert.alert('Error', 'Failed to fetch job orders. Please try again.');
    }
  };

  // Fetch the qty_issue from the kitting API and the issue to area from the BOM API
  const fetchJobOrderDetails = async (jobOrder) => {
    try {
      // Fetch qty_issue from the kitting API
      const kittingResponse = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material/kitting/?job_order=${jobOrder}`);
      
      if (kittingResponse.data.length > 0) {
        const jobOrderDetails = kittingResponse.data.find(item => item.job_order === jobOrder);
        setQtyIssue(jobOrderDetails ? jobOrderDetails.qty_issue : 'N/A'); // Set qty_issue
      }

      // Fetch issue to area from the BOM API
      const bomResponse = await axios.get(`http://win-psfc.cei.com.sg:3000/api/bom/${jobOrder}`);
      
      if (bomResponse.data.length > 0) {
        const uniqueSubInventories = [...new Set(bomResponse.data.map(item => item.SUPPLY_SUBINVENTORY || 'N/A'))];
        setSubInventories(uniqueSubInventories); // Set unique sub inventories from BOM
        setIssueToArea(uniqueSubInventories[0] || 'N/A'); // Set issue to area (first one as default)
      } else {
        setSubInventories([]); // Reset sub inventories if no data found
        setIssueToArea('N/A'); // Reset issue to area if no data found
      }
    } catch (error) {
      console.error('Error fetching job order details:', error);
      setQtyIssue(null);
      setIssueToArea(null);
      setSubInventories([]);
    }
  };

  // Handle selecting a job order
  const handleSelectJobOrder = (jobOrder) => {
    setSelectedJobOrder(jobOrder);
    setIsDropdownOpen(false); // Close the dropdown
    setSelectedSubInventory(''); // Reset sub inventory selection
    fetchJobOrderDetails(jobOrder); // Fetch job order details including qty_issue and issue to area
  };

  // Handle selecting a sub inventory
  const handleSelectSubInventory = (subInventory) => {
    setSelectedSubInventory(subInventory);
    setIsSubInventoryDropdownOpen(false); // Close the dropdown
  };

  // Handle Kitting Now button press and navigate to KittingDetails.js
  const handleKittingNow = () => {
    if (!selectedJobOrder || selectedJobOrder === 'Select a Job Order' || !selectedSubInventory || selectedSubInventory === 'Select Issue to Area') {
      Alert.alert('Error', 'Please select both a job order and issue to area.');
      return;
    }
  
    // Navigate to the KittingDetails screen and pass the selected job order and sub inventory as parameters
    navigation.navigate('KittingDetails', { 
      jobOrder: selectedJobOrder, 
      issueToArea: selectedSubInventory // Pastikan ini sudah benar
    });
  };
  


  return (
    <>
      <StatusBar backgroundColor="#00d163" barStyle="light-content" />
      
      {/* Navbar */}
      <View style={styles.navbar}>
        {/* Back button */}
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Image source={require('../assets/icon/back.png')} style={styles.backIcon} />
        </TouchableOpacity>
        <Text style={styles.navbarTitle}>Kitting List</Text>
      </View>

      <View style={styles.container}>
        <Text style={styles.label}>Select Job Order</Text>
        {/* Dropdown for Job Order selection */}
        <TouchableOpacity
          style={styles.dropdown}
          onPress={() => setIsDropdownOpen(!isDropdownOpen)}
        >
          <Text style={styles.dropdownText}>{selectedJobOrder}</Text>
          <Image source={require('../assets/icon/dropdown.png')} style={styles.dropdownIcon} />
        </TouchableOpacity>

        {/* Show dropdown options when dropdown is open */}
        {isDropdownOpen && (
          <View style={styles.dropdownOptions}>
            <FlatList
              data={jobOrders}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.dropdownOption}
                  onPress={() => handleSelectJobOrder(item)}
                >
                  <Text style={styles.dropdownOptionText}>{item}</Text>
                </TouchableOpacity>
              )}
              keyExtractor={(item, index) => index.toString()}
            />
          </View>
        )}

        {/* Display the qty_issue in an inactive text input if a job order is selected */}
        {qtyIssue !== null && (
          <>
          {/* Dropdown for Sub Inventory selection */}
          <Text style={styles.label}>Select Issue to</Text>
            <TouchableOpacity
              style={styles.dropdown}
              onPress={() => setIsSubInventoryDropdownOpen(!isSubInventoryDropdownOpen)}
            >
              <Text style={styles.dropdownText}>{selectedSubInventory || 'Select Issue to'}</Text>
              <Image source={require('../assets/icon/dropdown.png')} style={styles.dropdownIcon} />
            </TouchableOpacity>

            {isSubInventoryDropdownOpen && (
              <View style={styles.dropdownOptions}>
                <FlatList
                  data={subInventories}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={styles.dropdownOption}
                      onPress={() => handleSelectSubInventory(item)}
                    >
                      <Text style={styles.dropdownOptionText}>{item}</Text>
                    </TouchableOpacity>
                  )}
                  keyExtractor={(item, index) => index.toString()}
                />
              </View>
            )}
            <View style={styles.qtyContainer}>
              <Text style={styles.qtyLabel}>Qty Net:</Text>
              <TextInput
                style={styles.inactiveInput}
                value={qtyIssue.toString()}
                editable={false} // Make the input inactive
              />
            </View>
            
          </>
        )}

        {/* Add Kitting Now Button */}
        {qtyIssue !== null && selectedSubInventory !== '' && (
          <TouchableOpacity style={styles.kittingButton} onPress={handleKittingNow}>
            <Text style={styles.kittingButtonText}>Kitting Now</Text>
          </TouchableOpacity>
        )}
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
    paddingTop: 10,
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
  qtyContainer: {
    marginTop: 20,
  },
  qtyLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
    color: '#333',
  },
  inactiveInput: {
    backgroundColor: '#e0e0e0',
    padding: 16,
    borderRadius: 8,
    color: '#333',
    fontSize: 16,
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
