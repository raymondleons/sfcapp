import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  ToastAndroid,
  Image,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
} from 'react-native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage'; // Pastikan AsyncStorage diimport
import { useNavigation } from '@react-navigation/native';

const RequestMaterial = () => {
  const [partNumber, setPartNumber] = useState('');
  const [jobOrder, setJobOrder] = useState('');
  const [qtyIssue, setQtyIssue] = useState('');
  const [remarks, setRemarks] = useState('');
  const [qtyStock, setQtyStock] = useState(null);
  const [isFieldsActive, setIsFieldsActive] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedTypeTransaction, setSelectedTypeTransaction] = useState('Leaded 1');
  const [badge, setBadge] = useState(''); // State untuk menyimpan badge
  const [activeInput, setActiveInput] = useState(null);
  const navigation = useNavigation();

  const typeTransactions = ['Leaded 1', 'Leaded 2', 'Leaded 3', 'Leaded 4', 'SMT', 'PACK', 'CABLEASSY', 'STORE'];

  const jobOrderInputRef = useRef(null);
  const qtyIssueInputRef = useRef(null);
  const remarksInputRef = useRef(null);

  useEffect(() => {
    // Mengambil badge dari AsyncStorage saat komponen dimuat
    const fetchBadge = async () => {
      try {
        const userData = await AsyncStorage.getItem('user_data');
        if (userData) {
          const { badge } = JSON.parse(userData);
          setBadge(badge);
        }
      } catch (error) {
        console.error('Error fetching badge from AsyncStorage:', error);
      }
    };

    fetchBadge();
  }, []);

  useEffect(() => {
    const checkPartNumber = async () => {
      if (partNumber.length === 11) {
        try {
          const response = await axios.get(
            `http://win-psfc.cei.com.sg:3000/api/material-chemical/check-part-number?part_number=${partNumber}`
          );
          if (response.data.valid) {
            setErrorMessage('');
            setQtyStock(response.data.qty);
            setIsFieldsActive(true);
            setTimeout(() => jobOrderInputRef.current?.focus(), 100);
          } else {
            setErrorMessage('No matching part number found.');
            setQtyStock(null);
            setIsFieldsActive(false);
          }
        } catch (error) {
          console.error('Error checking part number:', error);
          ToastAndroid.show('Failed to check part number. Please try again.', ToastAndroid.SHORT);
          setQtyStock(null);
          setIsFieldsActive(false);
        }
      } else {
        setErrorMessage('');
        setQtyStock(null);
        setIsFieldsActive(false);
      }
    };

    checkPartNumber();
  }, [partNumber]);

  const handleSelectTypeTransaction = (type) => {
    setSelectedTypeTransaction(type);
    setIsDropdownOpen(false);
  };

  const handleRequestMaterial = async () => {
    if (!partNumber || !jobOrder || !qtyIssue) {
      Alert.alert('Error', 'Please fill in all fields.');
      return;
    }

    try {
      const requestData = {
        part_number: partNumber,
        job_order: jobOrder,
        qty_issue: qtyIssue,
        remarks: remarks,
        type_transaction: selectedTypeTransaction,
        request_by: badge, // Badge sebagai request_by
      };

      const response = await axios.post(
        'http://win-psfc.cei.com.sg:3000/api/material-chemical/request-material',
        requestData
      );

      if (response.status === 201) {
        Alert.alert('Success', 'Material request submitted successfully!');
        setPartNumber('');
        setJobOrder('');
        setQtyIssue('');
        setRemarks('');
        setQtyStock(null);
        setIsFieldsActive(false);
        setSelectedTypeTransaction('Leaded 1');
        jobOrderInputRef.current?.focus();
      } else {
        Alert.alert('Error', 'Unexpected response from the server.');
      }
    } catch (error) {
      console.error('Error submitting material request:', error);
      if (error.response) {
        Alert.alert('Error', error.response.data.message || 'Server error occurred.');
      } else {
        Alert.alert('Error', 'No response from the server. Please try again.');
      }
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.select({ ios: 80, android: 0 })}
    >
      <ScrollView contentContainerStyle={styles.scrollViewContent} keyboardShouldPersistTaps="handled">
        <StatusBar backgroundColor="#00d163" barStyle="light-content" />
        <View style={styles.navbar}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Image source={require('../assets/icon/back.png')} style={styles.backIcon} />
          </TouchableOpacity>
          <Text style={styles.navbarTitle}>Request Material</Text>
        </View>

        <View style={styles.content}>
          <Text style={styles.label}>Part Number</Text>
          <TextInput
            style={[styles.input, activeInput === 'partNumber' ? styles.activeInput : styles.inactiveInput]}
            placeholder="Enter 11-digit Part Number"
            value={partNumber}
            onChangeText={(text) => setPartNumber(text.toUpperCase())}
            maxLength={11}
            onFocus={() => setActiveInput('partNumber')}
            onBlur={() => setActiveInput(null)}
            returnKeyType="next"
          />
          {errorMessage ? <Text style={styles.errorMessage}>{errorMessage}</Text> : null}
          {qtyStock !== null && (
            <View>
              <Text style={styles.label}>Qty Stock</Text>
              <TextInput
                style={[styles.input, { backgroundColor: '#ddd', color: 'black' }]}
                value={qtyStock ? qtyStock.toString() : ''}
                editable={false}
              />
            </View>
          )}

          <Text style={styles.label}>Job Order</Text>
          <TextInput
            ref={jobOrderInputRef}
            style={[styles.input, activeInput === 'jobOrder' ? styles.activeInput : styles.inactiveInput]}
            placeholder="Enter Job Order"
            value={jobOrder}
            onChangeText={setJobOrder}
            onFocus={() => setActiveInput('jobOrder')}
            onBlur={() => setActiveInput(null)}
            editable={isFieldsActive}
            returnKeyType="next"
          />

          <Text style={styles.label}>Transfer to</Text>
          <TouchableOpacity
            style={[styles.dropdown, !isFieldsActive && styles.inactiveInput]}
            onPress={() => setIsDropdownOpen(!isDropdownOpen)}
            disabled={!isFieldsActive}
          >
            <Text style={styles.dropdownText}>{selectedTypeTransaction}</Text>
            <Image source={require('../assets/icon/dropdown.png')} style={styles.dropdownIcon} />
          </TouchableOpacity>

          {isDropdownOpen && (
            <View style={styles.dropdownOptions}>
              <FlatList
                data={typeTransactions}
                renderItem={({ item }) => (
                  <TouchableOpacity style={styles.dropdownOption} onPress={() => handleSelectTypeTransaction(item)}>
                    <Text style={styles.dropdownOptionText}>{item}</Text>
                  </TouchableOpacity>
                )}
                keyExtractor={(item, index) => index.toString()}
                style={{ maxHeight: 150 }}
                nestedScrollEnabled
              />
            </View>
          )}

          <Text style={styles.label}>Quantity Issue</Text>
          <TextInput
            ref={qtyIssueInputRef}
            style={[styles.input, activeInput === 'qtyIssue' ? styles.activeInput : styles.inactiveInput]}
            placeholder="Enter Quantity Issue"
            keyboardType="numeric"
            value={qtyIssue}
            onChangeText={setQtyIssue}
            onFocus={() => setActiveInput('qtyIssue')}
            onBlur={() => setActiveInput(null)}
            editable={isFieldsActive}
            returnKeyType="next"
          />

          <Text style={styles.label}>Remarks</Text>
          <TextInput
            ref={remarksInputRef}
            style={[styles.input, activeInput === 'remarks' ? styles.activeInput : styles.inactiveInput]}
            placeholder="Enter Remarks"
            value={remarks}
            onChangeText={setRemarks}
            onFocus={() => setActiveInput('remarks')}
            onBlur={() => setActiveInput(null)}
            editable={isFieldsActive}
            returnKeyType="done"
          />

          <TouchableOpacity
            style={[styles.submitButton, !isFieldsActive && styles.inactiveButton]}
            onPress={handleRequestMaterial}
            disabled={!isFieldsActive}
          >
            <Text style={styles.submitButtonText}>Request Material</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  scrollViewContent: {
    flexGrow: 1,
    paddingBottom: 20,
  },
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
  content: {
    padding: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    fontSize: 16,
    color: 'black',
    borderColor: '#ddd',
  },
  activeInput: {
    borderColor: '#00d163',
  },
  inactiveInput: {
    borderColor: '#ddd',
  },
  dropdown: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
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
  errorMessage: {
    fontSize: 14,
    color: 'red',
    marginBottom: 8,
  },
  inactiveButton: {
    backgroundColor: '#cccccc',
  },
  submitButton: {
    backgroundColor: '#00d163',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
  },
});

export default RequestMaterial;
