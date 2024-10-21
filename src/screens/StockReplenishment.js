import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Image, StatusBar, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const StockReplenishment = () => {
  const [partNumber, setPartNumber] = useState('');
  const [internalSN, setInternalSN] = useState('');
  const [jobOrder, setJobOrder] = useState(''); // Tambahkan state untuk Job Order
  const [qtyIssue, setQtyIssue] = useState(0);
  const [isFocusedPartNumber, setIsFocusedPartNumber] = useState(false);
  const [isFocusedInternalSN, setIsFocusedInternalSN] = useState(false);
  const [isFocusedJobOrder, setIsFocusedJobOrder] = useState(false); // State untuk fokus pada Job Order
  const [isFocusedQtyIssue, setIsFocusedQtyIssue] = useState(false);
  const [materialData, setMaterialData] = useState(null);
  const [partNumberError, setPartNumberError] = useState('');
  const [internalSNError, setInternalSNError] = useState('');
  const [jobOrderError, setJobOrderError] = useState(''); // State untuk error Job Order
  const [qtyIssueError, setQtyIssueError] = useState('');
  const [userBadge, setUserBadge] = useState('');
  const [partDesc, setPartDesc] = useState('');

  const partNumberInputRef = useRef(null);
  const navigation = useNavigation();

  const fetchMaterialData = async (partNumber) => {
    try {
      const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material/master/${partNumber}`);

      if (response.data && response.data.length > 0) {
        const matchedMaterial = response.data.find(item => item.part_number === partNumber);
        if (matchedMaterial) {
          setMaterialData(response.data);
          setPartDesc(matchedMaterial.part_desc); // Set partDesc dari data API
          setPartNumberError('');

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

  
  const checkInternalSN = (materials, internalSN) => {
    const matchedInternalSN = materials.find(material => material.internal_sn === internalSN);

    if (matchedInternalSN) {
      setInternalSNError('');
    } else {
      setInternalSNError('No matching Internal SN found for the provided Part Number.');
    }
  };

  // Handle perubahan input internalSN
  const handleInternalSNChange = (text) => {
    const processedText = text.toUpperCase().trim();
    setInternalSN(processedText);
    setInternalSNError('');

    if (materialData) {
      checkInternalSN(materialData, processedText);
    }
  };

  // Handle perubahan input jobOrder
  const handleJobOrderChange = (text) => {
    const processedText = text.toUpperCase();
    setJobOrder(processedText);
    setJobOrderError('');
  };  

  const handleQtyIncrement = () => {
    setQtyIssue((prevQty) => prevQty + 1);
    setQtyIssueError('');
  };

  const handleQtyDecrement = () => {
    if (qtyIssue > 0) {
      setQtyIssue((prevQty) => prevQty - 1);
      setQtyIssueError('');
    }
  };

  const handleQtyChange = (value) => {
    const numericValue = parseInt(value, 10);
    if (!isNaN(numericValue)) {
      setQtyIssue(numericValue);
      setQtyIssueError('');
    } else {
      setQtyIssue(0);
    }
  };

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

  const submitMaterialStockCard = async (requestData) => {
    try {
      const response = await axios.post(
        'http://win-psfc.cei.com.sg:3000/api/material/stock-card',
        requestData,
        {
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );
  
      if (response.status === 201 && response.data.message === 'Material stock card successfully added') {
        Alert.alert('Success', 'Material stock card successfully submitted.');
      } else {
        Alert.alert('Error', 'Failed to submit material stock card. Please try again.');
      }
    } catch (error) {
      if (error.response) {
        console.error('Error response:', error.response.data);
        Alert.alert('Error', error.response.data.message || 'An error occurred while submitting material stock card.');
      } else {
        console.error('Error message:', error.message);
        Alert.alert('Error', 'An error occurred while submitting material stock card.');
      }
    }
  };
  

  const handleSubmit = async () => {
    let isValid = true;
  
    // Reset error states
    setPartNumberError('');
    setInternalSNError('');
    setQtyIssueError('');
    setJobOrderError('');
  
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
  
    // Validasi Job Order
    if (!jobOrder) {
      setJobOrderError('Job Order is required.');
      isValid = false;
    }
  
    // Validasi Qty Issue
    if (qtyIssue === 0) {
      setQtyIssueError('Quantity Issue cannot be zero.');
      isValid = false;
    }
  
    // Jika tidak valid, hentikan proses submit
    if (!isValid) return;
  
    try {
      // Fetch part_id dan qty_balance dari material_master
      const materialResponse = await axios.get(
        `http://win-psfc.cei.com.sg:3000/api/material/master/${partNumber}`
      );
  
      if (materialResponse.data && materialResponse.data.length > 0) {
        const matchedMaterial = materialResponse.data.find(item => item.part_number === partNumber);
        
        if (matchedMaterial) {
          const part_id = matchedMaterial.part_id;
          let qty_balance = 0;
  
          // Cek supply_sub_inventory untuk menentukan kolom yang digunakan untuk qty_balance
          if (matchedMaterial.supply_sub_inventory === 'R3-Stock') {
            qty_balance = matchedMaterial.r3_stock;
          } else if (matchedMaterial.supply_sub_inventory === 'Stock') {
            qty_balance = matchedMaterial.stock;
          }
  
          // Mendapatkan tanggal dan waktu saat ini dan memformatnya
          const currentDate = new Date();
          const year = currentDate.getFullYear();
          const month = String(currentDate.getMonth() + 1).padStart(2, '0');
          const day = String(currentDate.getDate()).padStart(2, '0');
          const hours = String(currentDate.getHours()).padStart(2, '0');
          const minutes = String(currentDate.getMinutes()).padStart(2, '0');
          const seconds = String(currentDate.getSeconds()).padStart(2, '0');
    
          const dateIssue = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
          
          const stockReplenishmentData = {
            part_number: partNumber.trim(),
            internal_sn: internalSN.trim(),
            job_order: jobOrder.trim(),
            part_desc: partDesc,
            qty_issue: qtyIssue,
            issue_by: userBadge,
            date_issue: dateIssue,
          };
  
          // Kirim data ke API stock replenishment
          const response = await axios.post(
            'http://win-psfc.cei.com.sg:3000/api/material/stock-replenishment',
            stockReplenishmentData,
            {
              headers: {
                'Content-Type': 'application/json',
              },
            }
          );
  
          if (response.status === 201 && response.data.message === 'Stock replenishment data successfully added') {
            // Jika berhasil, lanjutkan dengan pembaruan material stock card
            const stockCardData = {
              part_id,
              qty_issue: qtyIssue,
              internal_sn: internalSN.trim(),
              job_order: jobOrder.trim(),
              badge: userBadge,
              qty_balance,
            };
  
            // Kirim data ke API material_stock_card
            await submitMaterialStockCard(stockCardData);
  
            // Reset input fields setelah berhasil submit
            setPartNumber('');
            setInternalSN('');
            setQtyIssue(0);
            setJobOrder('');
            setMaterialData(null);
  
            Alert.alert('Success', 'Stock replenishment successfully submitted.');
          } else {
            Alert.alert('Error', 'Failed to submit stock replenishment. Please try again.');
          }
        } else {
          setPartNumberError('No matching part found in material master.');
        }
      } else {
        setPartNumberError('No material data found for the provided Part Number.');
      }
    } catch (error) {
      if (error.response) {
        console.error('Error response:', error.response.data);
        setPartNumberError(error.response.data.message || 'Failed to fetch material data.');
      } else {
        console.error('Error message:', error.message);
        setPartNumberError('An error occurred while fetching material data.');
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

        <Text style={styles.label}>Job Order</Text>
        <TextInput
          style={[styles.input, isFocusedJobOrder ? styles.inputActive : styles.inputInactive]}
          placeholder="Enter Job Order"
          value={jobOrder}
          onChangeText={handleJobOrderChange}
          onFocus={() => setIsFocusedJobOrder(true)}
          onBlur={() => setIsFocusedJobOrder(false)}
        />
        {jobOrderError ? <Text style={styles.errorText}>{jobOrderError}</Text> : null}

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
