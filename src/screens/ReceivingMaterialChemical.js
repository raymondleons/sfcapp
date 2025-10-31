import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, Image, StyleSheet, ScrollView, StatusBar, FlatList, Alert } from 'react-native';
import ImageCropPicker from 'react-native-image-crop-picker';
import { useNavigation } from '@react-navigation/native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const InputMaterial = () => {
  const [partNumber, setPartNumber] = useState('');
  const [po, setPo] = useState('');
  const [rt, setRt] = useState('');
  const [mfgDate, setMfgDate] = useState('');
  const [expDate, setExpDate] = useState('');
  const [leadfreeLabel, setLeadfreeLabel] = useState('R3 Stock');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [qty, setQty] = useState('');
  const [imageUri, setImageUri] = useState(null);
  const [isPartNumberValid, setIsPartNumberValid] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [badge, setBadge] = useState(''); // State to store the badge
  const navigation = useNavigation();

  const options = ['R3 Stock', 'Stock', 'NR Stock'];

  // Refs for each input
  const poInputRef = useRef(null);
  const rtInputRef = useRef(null);
  const mfgDateInputRef = useRef(null);
  const expDateInputRef = useRef(null);

  useEffect(() => {
    const fetchUserBadge = async () => {
      try {
        const userData = await AsyncStorage.getItem('user_data');
        if (userData) {
          const { badge } = JSON.parse(userData);
          setBadge(badge); // Set the badge from AsyncStorage
        }
      } catch (error) {
        console.error('Error fetching badge from AsyncStorage:', error);
      }
    };

    fetchUserBadge();
  }, []);

  useEffect(() => {
    if (partNumber.length === 11) {
      checkPartNumberInDatabase();
    } else {
      setIsPartNumberValid(false);
      setValidationError('');
    }
  }, [partNumber]);
  
  // Function to check if Part Number exists in the database
  const checkPartNumberInDatabase = async () => {
    try {
      const response = await axios.get('http://win-psfc.cei.com.sg:3000/api/material-chemical/check-part-number', {
        params: { part_number: partNumber.toUpperCase() },
      });
  
      if (response.data.valid) {
        setIsPartNumberValid(true);
        setValidationError('');
  
        // Fokus ke kolom PO jika part number valid
        if (poInputRef.current) {
          poInputRef.current.focus();
        }
      } else {
        setIsPartNumberValid(false);
        setValidationError('Not Valid');
      }
    } catch (error) {
      console.error('Error checking part number:', error);
      setIsPartNumberValid(false);
      setValidationError('Not Valid');
    }
  };

  // Function to handle image upload
  const handleImageUpload = async () => {
    try {
      const selectedImage = await ImageCropPicker.openCamera({
        width: 300,
        height: 400,
        cropping: true,
        useFrontCamera: false,
      });
      setImageUri(selectedImage.path);
    } catch (error) {
      console.error('Error taking image:', error);
    }
  };

  // Function to handle adding material
  const handleAddMaterial = async () => {
    try {
      if (!badge) {
        Alert.alert('Error', 'User badge not found.');
        return;
      }

      const formData = new FormData();
      formData.append('part_number', partNumber.toUpperCase());
      formData.append('po', po.toUpperCase());
      formData.append('rt', rt.toUpperCase());
      formData.append('mfg_date', mfgDate);
      formData.append('exp_date', expDate);
      formData.append('leadfree_label', leadfreeLabel);
      formData.append('qty', qty);
      formData.append('input_by', badge); // Add the badge to input_by

      if (imageUri) {
        const fileName = imageUri.split('/').pop();
        formData.append('gambar', {
          uri: imageUri,
          name: fileName,
          type: 'image/jpeg',
        });
      }

      const response = await axios.post('http://win-psfc.cei.com.sg:3000/api/material-chemical/add', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (response.status === 201) {
        await updateMaterialQty();

        Alert.alert('Success', 'Material successfully added and quantity updated!');
        setPartNumber('');
        setPo('');
        setRt('');
        setMfgDate('');
        setExpDate('');
        setLeadfreeLabel('R3 Stock');
        setQty('');
        setImageUri(null);
        setIsPartNumberValid(false);
      }
    } catch (error) {
      console.error('Error adding material:', error);
      Alert.alert('Error', 'Failed to add material. Please try again.');
    }
  };

  const updateMaterialQty = async () => {
    try {
      const response = await axios.post('http://win-psfc.cei.com.sg:3000/api/material-chemical/update-qty', {
        part_number: partNumber.toUpperCase(),
        qty: parseInt(qty, 10),
      });

      if (response.status !== 200) {
        throw new Error('Failed to update quantity');
      }
    } catch (error) {
      console.error('Error updating material qty:', error);
      Alert.alert('Error', 'Failed to update material quantity. Please try again.');
    }
  };

  const handleSelectOption = (option) => {
    setLeadfreeLabel(option);
    setIsDropdownOpen(false);
  };

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#00d163" barStyle="light-content" />

      {/* Navbar */}
      <View style={styles.navbar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Image source={require('../assets/icon/back.png')} style={styles.backIcon} />
        </TouchableOpacity>
        <Text style={styles.navbarTitle}>Input Material</Text>
      </View>

      {/* Content */}
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <Text style={styles.label}>Part Number</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter Part Number"
          placeholderTextColor="#888"
          value={partNumber}
          onChangeText={(text) => setPartNumber(text.toUpperCase())}
        />
        {validationError ? <Text style={styles.errorText}>{validationError}</Text> : null}

        <Text style={styles.label}>PO</Text>
        <TextInput
          ref={poInputRef}
          style={[styles.input, !isPartNumberValid && styles.inactiveInput]}
          placeholder="Enter PO"
          placeholderTextColor="#888"
          value={po}
          onChangeText={(text) => {
            setPo(text.toUpperCase());
            if (text.length === 10 && rtInputRef.current) {
              rtInputRef.current.focus(); // Fokus ke kolom RT setelah mengisi PO
            }
          }}
          editable={isPartNumberValid} // Set editable based on part number validation
        />

        <Text style={styles.label}>RT</Text>
        <TextInput
          ref={rtInputRef}
          style={[styles.input, !isPartNumberValid && styles.inactiveInput]}
          placeholder="Enter RT"
          placeholderTextColor="#888"
          value={rt}
          onChangeText={(text) => {
            setRt(text.toUpperCase());
            if (text.length === 7 && mfgDateInputRef.current) {
              mfgDateInputRef.current.focus(); // Fokus ke kolom MFG Date setelah mengisi RT
            }
          }}
          editable={isPartNumberValid} // Set editable based on part number validation
        />

        <Text style={styles.label}>MFG Date</Text>
        <TextInput
          ref={mfgDateInputRef}
          style={[styles.input, !isPartNumberValid && styles.inactiveInput]}
          placeholder="Enter MFG Date (YYYY-MM-DD)"
          placeholderTextColor="#888"
          value={mfgDate}
          onChangeText={(text) => {
            setMfgDate(text);
            if (text.length === 10 && expDateInputRef.current) {
              expDateInputRef.current.focus(); // Fokus ke kolom EXP Date setelah mengisi MFG Date
            }
          }}
          editable={isPartNumberValid} // Set editable based on part number validation
        />

        <Text style={styles.label}>EXP Date</Text>
        <TextInput
          ref={expDateInputRef}
          style={[styles.input, !isPartNumberValid && styles.inactiveInput]}
          placeholder="Enter EXP Date (YYYY-MM-DD)"
          placeholderTextColor="#888"
          value={expDate}
          onChangeText={setExpDate}
          editable={isPartNumberValid} // Set editable based on part number validation
        />

        {/* Leadfree Label Dropdown */}
        <Text style={styles.label}>Leadfree Label</Text>
        <TouchableOpacity
          style={[styles.dropdown, !isPartNumberValid && styles.inactiveDropdown]}
          onPress={() => isPartNumberValid && setIsDropdownOpen(!isDropdownOpen)}
        >
          <Text style={styles.dropdownText}>{leadfreeLabel}</Text>
          <Image source={require('../assets/icon/dropdown.png')} style={styles.dropdownIcon} />
        </TouchableOpacity>

        {isDropdownOpen && isPartNumberValid && (
          <View style={styles.dropdownOptions}>
            <FlatList
              data={options}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.dropdownOption}
                  onPress={() => handleSelectOption(item)}
                >
                  <Text style={styles.dropdownOptionText}>{item}</Text>
                </TouchableOpacity>
              )}
              keyExtractor={(item, index) => index.toString()}
              initialNumToRender={3}
            />
          </View>
        )}

        <Text style={styles.label}>Qty</Text>
        <TextInput
          style={[styles.input, !isPartNumberValid && styles.inactiveInput]}
          placeholder="Enter Quantity"
          placeholderTextColor="#888"
          keyboardType="numeric"
          value={qty}
          onChangeText={setQty}
          editable={isPartNumberValid} // Set editable based on part number validation
        />

        <Text style={styles.label}>Image</Text>
        <View style={styles.imageContainer}>
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.image} />
          ) : (
            <Text style={styles.noImageText}>No Image</Text>
          )}
        </View>

        <TouchableOpacity style={styles.button} onPress={handleImageUpload}>
          <Text style={styles.buttonText}>Take Picture</Text>
        </TouchableOpacity>

        {/* Add Material Button */}
        <TouchableOpacity
          style={[styles.button, !isPartNumberValid && styles.disabledButton]}
          onPress={isPartNumberValid ? handleAddMaterial : null}
        >
          <Text style={styles.buttonText}>Add Material</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  navbar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#00d163',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 5,
  },
  backButton: {
    marginRight: 10,
  },
  backIcon: {
    width: 24,
    height: 24,
  },
  navbarTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
  },
  scrollContainer: {
    flexGrow: 1,
    padding: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 10,
    color: '#333',
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
    fontSize: 16,
    color: '#000',
  },
  inactiveInput: {
    backgroundColor: '#f0f0f0',
    borderColor: '#ddd',
  },
  dropdown: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  inactiveDropdown: {
    backgroundColor: '#f0f0f0',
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
  button: {
    backgroundColor: '#00d163',
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 20,
  },
  disabledButton: {
    backgroundColor: '#b2b2b2',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  imageContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  image: {
    width: 200,
    height: 200,
    borderRadius: 10,
  },
  noImageText: {
    fontSize: 16,
    color: '#777',
  },
});

export default InputMaterial;