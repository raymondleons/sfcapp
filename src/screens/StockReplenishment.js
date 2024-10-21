import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Image, StatusBar, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const StockReplenishment = () => {
  const [partNumber, setPartNumber] = useState('');
  const [internalSN, setInternalSN] = useState('');
  const [qtyIssue, setQtyIssue] = useState(0);
  const [isFocusedPartNumber, setIsFocusedPartNumber] = useState(false);
  const [isFocusedInternalSN, setIsFocusedInternalSN] = useState(false);
  const [isFocusedQtyIssue, setIsFocusedQtyIssue] = useState(false);
  const [materialData, setMaterialData] = useState(null);
  const [partNumberError, setPartNumberError] = useState('');
  const [internalSNError, setInternalSNError] = useState('');
  const [qtyIssueError, setQtyIssueError] = useState('');
  const [userBadge, setUserBadge] = useState('');
  const [partDesc, setPartDesc] = useState('');

  const partNumberInputRef = useRef(null);
  const navigation = useNavigation();

  // Fetch material data when Part Number changes
const fetchMaterialData = async (partNumber) => {
  try {
    const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material/master/${partNumber}`);

    if (response.data && response.data.length > 0) {
      const matchedMaterial = response.data.find(item => item.part_number === partNumber);
      if (matchedMaterial) {
        setMaterialData(response.data);
        setPartDesc(matchedMaterial.part_desc); // Set partDesc dari data API
        setPartNumberError('');

        // Lanjutkan pengecekan internalSN jika ada dan partNumber cocok
        if (internalSN) {
          checkInternalSN(response.data, internalSN);
        }
      } else {
        setMaterialData(null);
        setPartDesc(''); // Reset partDesc jika tidak ada data yang cocok
        setPartNumberError('No material data found for the provided Part Number.');
      }
    } else {
      setMaterialData(null);
      setPartDesc(''); // Reset partDesc jika tidak ada data
      setPartNumberError('No material data found for the provided Part Number.');
    }
  } catch (error) {
    console.error('Error fetching material data:', error.response ? error.response.data : error.message);
    setMaterialData(null);
    setPartDesc(''); // Reset partDesc jika ada error
    setPartNumberError('Failed to fetch material data.');
  }
};


  // Pengecekan internalSN
  const checkInternalSN = (materials, internalSN) => {
    const matchedInternalSN = materials.find(material => material.internal_sn === internalSN);

    if (matchedInternalSN) {
      setInternalSNError('');
    } else {
      setInternalSNError('No matching Internal SN found for the provided Part Number.');
    }
  };

  // Handle input perubahan internalSN
  const handleInternalSNChange = (text) => {
    const processedText = text.toUpperCase().trim();
    setInternalSN(processedText);
    setInternalSNError('');

    if (materialData) {
      checkInternalSN(materialData, processedText);
    }
  };

  // Handle incrementing qtyIssue
  const handleQtyIncrement = () => {
    setQtyIssue((prevQty) => prevQty + 1);
    setQtyIssueError('');
  };

  // Handle decrementing qtyIssue
  const handleQtyDecrement = () => {
    if (qtyIssue > 0) {
      setQtyIssue((prevQty) => prevQty - 1);
      setQtyIssueError('');
    }
  };

  // Handle manual input of qtyIssue
  const handleQtyChange = (value) => {
    const numericValue = parseInt(value, 10);
    if (!isNaN(numericValue)) {
      setQtyIssue(numericValue);
      setQtyIssueError('');
    } else {
      setQtyIssue(0);
    }
  };

  // Mengambil badge pengguna yang login
  useEffect(() => {
    const getUserBadge = async () => {
      try {
        const userData = await AsyncStorage.getItem('user_data');
        if (userData) {
          const { badge } = JSON.parse(userData);
          setUserBadge(badge);
        }
      } catch (e) {
        console.error('Failed to fetch user badge:', e);
      }
    };

    getUserBadge();

    if (partNumber) {
      fetchMaterialData(partNumber.toUpperCase());
    } else {
      setMaterialData(null);
    }
  }, [partNumber]);

  const handleSubmit = async () => {
    let isValid = true;
  
    // Reset error states
    setPartNumberError('');
    setInternalSNError('');
    setQtyIssueError('');
  
    // Validasi Part Number
    if (!partNumber) {
      setPartNumberError('Part Number is required.');
      isValid = false;
    }
  
    // Validasi Internal SN
    if (!internalSN) {
      setInternalSNError('Internal SN is required.');
      isValid = false;
    }
  
    // Validasi Qty Issue
    if (qtyIssue === 0) {
      setQtyIssueError('Quantity Issue cannot be zero.');
      isValid = false;
    }
  
    // Jika tidak valid, hentikan proses submit
    if (!isValid) return;
  
    // Mendapatkan tanggal dan waktu saat ini dan memformatnya
    const currentDate = new Date();
    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, '0');
    const day = String(currentDate.getDate()).padStart(2, '0');
    const hours = String(currentDate.getHours()).padStart(2, '0');
    const minutes = String(currentDate.getMinutes()).padStart(2, '0');
    const seconds = String(currentDate.getSeconds()).padStart(2, '0');
  
    const dateIssue = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  
    const requestData = {
      part_number: partNumber.trim(),
      internal_sn: internalSN.trim(),
      part_desc: partDesc,
      qty_issue: qtyIssue,
      issue_by: userBadge,
      date_issue: dateIssue,
    };
  
    console.log('Sending request data:', requestData);
  
    try {
      const response = await axios.post(
        'http://win-psfc.cei.com.sg:3000/api/material/stock-replenishment',
        requestData,
        {
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );
  
      if (response.status === 201 && response.data.message === 'Stock replenishment data successfully added') {
        setPartNumber('');
        setInternalSN('');
        setQtyIssue(0);
        setMaterialData(null);
        Alert.alert('Success', 'Stock replenishment successfully submitted.');
      } else {
        Alert.alert('Error', 'Failed to submit stock replenishment. Please try again.');
      }
    } catch (error) {
      if (error.response) {
        console.error('Error response:', error.response.data);
        Alert.alert('Error', error.response.data.message || 'An error occurred while submitting stock replenishment.');
      } else {
        console.error('Error message:', error.message);
        Alert.alert('Error', 'An error occurred while submitting stock replenishment.');
      }
    }
  };
  

  return (
    <>
      <StatusBar backgroundColor="#00d163" barStyle="light-content" />
      <View style={styles.navbar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Image source={require('../assets/icon/back.png')} style={styles.backIcon} />
        </TouchableOpacity>
        <Text style={styles.navbarTitle}>Stock Replenishment</Text>
      </View>

      <View style={styles.container}>
        <Text style={styles.label}>Part Number</Text>
        <TextInput
          ref={partNumberInputRef}
          style={[styles.input, isFocusedPartNumber ? styles.inputActive : styles.inputInactive]}
          placeholder="Enter Part Number"
          value={partNumber}
          onChangeText={(text) => {
            setPartNumber(text.toUpperCase());
            setPartNumberError('');
          }}
          onFocus={() => setIsFocusedPartNumber(true)}
          onBlur={() => setIsFocusedPartNumber(false)}
        />
        {partNumberError ? <Text style={styles.errorText}>{partNumberError}</Text> : null}

        <Text style={styles.label}>Internal SN</Text>
        <TextInput
          style={[styles.input, isFocusedInternalSN ? styles.inputActive : styles.inputInactive]}
          placeholder="Enter Internal SN"
          value={internalSN}
          onChangeText={handleInternalSNChange}
          onFocus={() => setIsFocusedInternalSN(true)}
          onBlur={() => setIsFocusedInternalSN(false)}
        />
        {internalSNError ? <Text style={styles.errorText}>{internalSNError}</Text> : null}

        <Text style={styles.label}>Qty Issue</Text>
        <View style={styles.qtyControl}>
          <TouchableOpacity style={styles.qtyButton} onPress={handleQtyDecrement}>
            <Text style={styles.qtyButtonText}>-</Text>
          </TouchableOpacity>

          <TextInput
            style={[
              styles.input,
              styles.qtyInput,
              isFocusedQtyIssue ? styles.inputActive : styles.inputInactive,
            ]}
            value={qtyIssue.toString()}
            onChangeText={handleQtyChange}
            onFocus={() => setIsFocusedQtyIssue(true)}
            onBlur={() => setIsFocusedQtyIssue(false)}
            keyboardType="numeric"
          />

          <TouchableOpacity style={styles.qtyButton} onPress={handleQtyIncrement}>
            <Text style={styles.qtyButtonText}>+</Text>
          </TouchableOpacity>
        </View>
        {qtyIssueError ? <Text style={styles.errorText}>{qtyIssueError}</Text> : null}

        <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
          <Text style={styles.submitButtonText}>Submit</Text>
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
    padding: 16,
    backgroundColor: '#f5f5f5',
  },
  label: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  input: {
    padding: 16,
    borderRadius: 8,
    fontSize: 16,
    marginBottom: 10,
    borderWidth: 1,
  },
  inputInactive: {
    backgroundColor: '#fff',
    borderColor: '#ccc',
  },
  inputActive: {
    backgroundColor: '#fff',
    borderColor: '#00d163',
  },
  errorText: {
    fontSize: 12,
    color: 'red',
    marginBottom: 10,
  },
  qtyControl: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 10,
    marginTop: -10,
  },
  qtyButton: {
    backgroundColor: '#00d163',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 5,
  },
  qtyButtonText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  qtyInput: {
    flex: 1,
    textAlign: 'center',
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#ccc',
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    marginHorizontal: 10,
    marginTop: 10,
  },
  submitButton: {
    backgroundColor: '#00d163',
    padding: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  submitButtonText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: 'bold',
  },
});

export default StockReplenishment;
