import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert, TouchableOpacity, StatusBar, Image, TextInput, ToastAndroid, Modal } from 'react-native';
import axios from 'axios';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage'; // Import for accessing the logged-in user's data
import RNPrint from 'react-native-print'; // Import RNPrint for printing

// Function to generate barcode base64 image
const getBarcodeBase64 = async (text) => {
  try {
    const response = await axios.get(
      `https://bwipjs-api.metafloor.com/?bcid=code128&text=${encodeURIComponent(text)}&scale=2&height=8&includetext=false`,
      {
        responseType: 'blob',
      }
    );

    const reader = new FileReader();
    reader.readAsDataURL(response.data);
    return new Promise((resolve, reject) => {
      reader.onloadend = () => {
        resolve(reader.result);
      };
      reader.onerror = reject;
    });
  } catch (error) {
    console.error('Error generating barcode:', error);
    return null;
  }
};

// Function to format the current date as "DD-MM-YYYY"
// Function to format the current date as "DD-MMM-YYYY" where MMM is the month abbreviation
const formatDate = (date) => {
  const day = (`0${date.getDate()}`).slice(-2);
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const month = monthNames[date.getMonth()]; // Get month name from array
  const year = date.getFullYear();
  return `${day}-${month}-${year}`;
};

const KittingDetails = ({ route }) => {
  const { jobOrder, qtyIssue } = route.params; // Access jobOrder and qtyIssue passed from KittingList
  const [bomData, setBomData] = useState([]);
  const [internalSnData, setInternalSnData] = useState(null); // Store internal SN and Qty Stock
  const [currentIndex, setCurrentIndex] = useState(0); // To track which item to display
  const [loading, setLoading] = useState(true); // For showing a loading indicator
  const [currentQtyIssue, setCurrentQtyIssue] = useState(qtyIssue); // State to track qty issue
  const [modalVisible, setModalVisible] = useState(false); // State to manage modal visibility
  const [inputInternalSN, setInputInternalSN] = useState(''); // Input for checking internal SN
  const [kittingBadge, setKittingBadge] = useState(''); // Logged-in user's badge
  const navigation = useNavigation(); // For navigating back

  useEffect(() => {
    fetchBOMData();
    fetchUserData(); // Fetch the logged-in user's data
  }, []);

  const fetchUserData = async () => {
    try {
      const userData = await AsyncStorage.getItem('user_data');
      if (userData) {
        const parsedData = JSON.parse(userData);
        setKittingBadge(parsedData.badge); // Set the badge from the logged-in user
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
    }
  };

  // Function to fetch BOM data based on the jobOrder
  const fetchBOMData = async () => {
    try {
      const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/bom/${jobOrder}`);
      if (response.data) {
        console.log('BOM Data:', response.data); // Log the BOM data to ensure it's correct
        setBomData(response.data); // Store the fetched data

        // Start by checking for the first part number
        const firstPartNumber = response.data[0].COMPONENT;
        if (firstPartNumber) {
          console.log(`Searching stock for the first part number: ${firstPartNumber}`);
          findNextAvailablePart(response.data); // Check stock for all part numbers
        } else {
          console.error('Part number (COMPONENT) not found in BOM data.');
        }
      } else {
        setBomData([]); // Handle empty data response
      }
    } catch (error) {
      console.error('Error fetching BOM data:', error);
      Alert.alert('Error', 'Failed to fetch BOM data. Please try again.');
    } finally {
      setLoading(false); // Stop showing the loading indicator
    }
  };

  // Function to find the next part with valid internal SN and stock
  const [selectedMaterial, setSelectedMaterial] = useState(null); // Tambahkan state untuk menyimpan data yang diambil

  const findNextAvailablePart = async (bomList) => {
    for (let i = currentIndex; i < bomList.length; i++) {
      const partNumber = bomList[i].COMPONENT;
      try {
        console.log(`Searching for Part Number: ${partNumber}`);
        const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material/oldest/${partNumber}`);
        
        if (response.data && response.data.qty_stock >= currentQtyIssue) {
          console.log(`Found Internal SN: ${response.data.internal_sn} with stock: ${response.data.qty_stock} for Part Number: ${partNumber}`);
          
          // Set data ke selectedMaterial
          setSelectedMaterial({
            internal_sn: response.data.internal_sn,
            part_number: partNumber,
            po: response.data.po,
            receipt_traveller: response.data.receipt_traveller,
            mfg_date: response.data.mfg_date,
            qty_received: response.data.qty_received,
            part_desc: response.data.part_desc
          });

          setInternalSnData(response.data);
          setCurrentIndex(i); // Set current index to the part with stock
          return;
        } else {
          console.log(`No stock available for Part Number: ${partNumber}`);
        }
      } catch (error) {
        console.error(`Error fetching Internal SN for ${partNumber}:`, error);
      }
    }

    // If no parts have stock, show a toast
    ToastAndroid.show('No available stock for any part', ToastAndroid.SHORT);
  };

  // Function to print label after successful submission
  const handlePrintLabel = async () => {
    if (!selectedMaterial) {
      Alert.alert('Error', 'No material selected for printing.');
      return;
    }

    const barcodeInternalSNBase64 = await getBarcodeBase64(selectedMaterial.internal_sn);
    if (!barcodeInternalSNBase64) {
      Alert.alert('Error', 'Failed to generate barcode for Internal SN.');
      return;
    }

    const barcodePartNumberBase64 = await getBarcodeBase64(selectedMaterial.part_number);
    if (!barcodePartNumberBase64) {
      Alert.alert('Error', 'Failed to generate barcode for Part Number.');
      return;
    }

    const barcodePOBase64 = await getBarcodeBase64(selectedMaterial.po);
    if (!barcodePOBase64) {
      Alert.alert('Error', 'Failed to generate barcode for PO.');
      return;
    }

    const barcodeRTBase64 = await getBarcodeBase64(selectedMaterial.receipt_traveller);
    if (!barcodeRTBase64) {
      Alert.alert('Error', 'Failed to generate barcode for RT.');
      return;
    }

    const currentDate = formatDate(new Date());
    const html = `
  <html>
    <head>
      <style>
        body {
          font-size: 3px; /* Set all text to small size */
        }
        .barcode {
          width: 170px;
          height: 20px;
        }
        h6 {
          margin: 0;
          padding: 5px;
          padding-left: 18px;
          font-size: 11px; /* Larger font size for MAIN STORE [PTST] */
          color: black;
        }
        .small-text {
          font-size: 3px; /* Ensure small size for other text */
          padding-left: 18px;
        }
        .table-row {
          display: flex; /* Keep elements in the same row */
          padding-left: 13px;
        }
        .table-row td {
          padding: 0 5px; /* Small padding to keep them close */
        }
        .inline-block {
          display: inline-block;
        }
      </style>
    </head>
    <body>
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td width="100%" style="text-color:#00CED1;">
            <h6><b>MAIN STORE [PTST]</b></h6> <!-- Larger font size -->
          </td>
        </tr>
        <tr>
          <td class="small-text" style="padding-top:2px;">Internal S/N: ${selectedMaterial.internal_sn}</td>
        </tr>
        <tr>
          <td colspan="2" class="small-text" style="padding-top:2px;">
            <img src="${barcodeInternalSNBase64}" class="barcode" /><br/>
          </td>
        </tr>
        <tr>
          <td class="small-text" style="padding-top:2px;">P/N: ${selectedMaterial.part_number}</td>
        </tr>
        <tr>
          <td colspan="2" class="small-text" style="padding-top:2px;">
            <img src="${barcodePartNumberBase64}" class="barcode" /><br/>
          </td>
        </tr>
        <tr>
          <td class="small-text" style="padding-top:2px;">PO: ${selectedMaterial.po}</td>
        </tr>
        <tr>
          <td colspan="2" class="small-text" style="padding-top:2px;">
            <img src="${barcodePOBase64}" class="barcode" /><br/>
          </td>
        </tr>
        <!-- RT and Date side by side -->
        <tr class="table-row">
          <td class="small-text" style="padding-top:2px;">RT: ${selectedMaterial.receipt_traveller}</td>
          <td class="small-text" style="padding-top:2px; padding-left: 33px;">Date: ${currentDate}</td>
        </tr>
        <!-- Barcode for RT -->
        <tr>
          <td colspan="2" class="small-text" style="padding-top:2px;">
            <img src="${barcodeRTBase64}" class="barcode" /><br/>
          </td>
        </tr>
        <!-- MFG Date and Job side by side with no large gap -->
        <tr class="table-row">
          <td class="small-text" style="padding-top:2px;">
            <span class="inline-block">MFG Date: ${selectedMaterial.mfg_date}</span>
            <span class="inline-block" style="padding-left: 34px;">Job#: ${jobOrder}</span> <!-- Padding reduced -->
          </td>
        </tr>
        <tr>
          <td colspan="2" class="small-text" style= "padding-top:2px;">Qty: ${currentQtyIssue}</td>
        </tr>
        <tr>
          <td colspan="2" class="small-text" style="padding-top:2px;">${selectedMaterial.part_desc}</td>
        </tr>
      </table>
    </body>
  </html>
`;

try {
      await RNPrint.print({ html });
      navigation.goBack(); // Navigate back after printing
    } catch (error) {
      console.error('Error printing:', error);
      Alert.alert('Error', 'Failed to print label.');
    }
  };

  // Function to handle "Collect" button click, opens modal for Internal SN verification
  const handleNextItem = () => {
    setModalVisible(true); // Show the modal for checking Internal SN
  };

  // Function to handle Internal SN validation
  const handleValidateInternalSN = async () => {
    if (inputInternalSN === internalSnData.internal_sn) {
      try {
        const response = await axios.post('http://win-psfc.cei.com.sg:3000/api/material/kitting/scanned', {
          job_order: jobOrder,
          internal_sn: inputInternalSN,  // Use the inputted internal SN for submission
          part_number: bomData[currentIndex].COMPONENT,
          qty_issued: currentQtyIssue,
          kitting_badge: kittingBadge,
        });

        ToastAndroid.show('Material successfully scanned', ToastAndroid.SHORT);
        setModalVisible(false); // Hide the modal
        setInputInternalSN(''); // Reset the input

        // Call handlePrintLabel to print the label and navigate back
        await handlePrintLabel(inputInternalSN, bomData[currentIndex].COMPONENT, currentQtyIssue, jobOrder);

        // Move to the next part with available stock
        await findNextAvailablePart(bomData);
      } catch (error) {
        console.error('Error saving scanned data:', error.response || error.message);
        Alert.alert('Error', 'Failed to save scanned data.');
      }
    } else {
      Alert.alert('Invalid Internal SN', 'The entered Internal SN does not match.');
    }
  };

  return (
    <>
      <StatusBar backgroundColor="#00d163" barStyle="light-content" />
      
      {/* Navbar */}
      <View style={styles.navbar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Image source={require('../assets/icon/back.png')} style={styles.backIcon} />
        </TouchableOpacity>
        <Text style={styles.navbarTitle}>Kitting Details</Text>
      </View>

      <View style={styles.container}>
        {/* Show loading indicator while fetching data */}
        {loading ? (
          <ActivityIndicator size="large" color="#00d163" />
        ) : bomData.length > 0 && internalSnData ? (
          <>
            <ScrollView>
              <View style={styles.card}>
                <Text style={styles.label}>Part Number</Text>
                <TextInput
                  style={styles.inactiveInput}
                  value={bomData[currentIndex].COMPONENT || 'N/A'} // Use COMPONENT (exact case) to get part number
                  editable={false}
                />

                <Text style={styles.label}>Issue to Area</Text>
                <TextInput
                  style={styles.inactiveInput}
                  value={bomData[currentIndex].DEPARTMENT_CODE || 'N/A'} // Use COMPONENT (exact case) to get part number
                  editable={false}
                />

                <Text style={styles.label}>Internal SN</Text>
                <TextInput
                  style={styles.inactiveInput}
                  value={internalSnData.internal_sn || 'N/A'}
                  editable={false}
                />

                <Text style={styles.label}>Qty Stock</Text>
                <TextInput
                  style={styles.inactiveInput}
                  value={internalSnData.qty_stock ? internalSnData.qty_stock.toString() : '0'}
                  editable={false}
                />

                <Text style={styles.label}>Qty Issue</Text>
                <View style={styles.qtyControl}>
                  <TouchableOpacity onPress={() => setCurrentQtyIssue(currentQtyIssue - 1)} style={styles.qtyButton}>
                    <Text style={styles.qtyButtonText}>-</Text>
                  </TouchableOpacity>
                  <TextInput
                    style={styles.qtyInput}
                    value={currentQtyIssue.toString()}
                    keyboardType="numeric"
                    onChangeText={(text) => setCurrentQtyIssue(parseInt(text))}
                  />
                  <TouchableOpacity onPress={() => setCurrentQtyIssue(currentQtyIssue + 1)} style={styles.qtyButton}>
                    <Text style={styles.qtyButtonText}>+</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </ScrollView>

            {/* Button to move to the next item */}
            <TouchableOpacity style={styles.collectButton} onPress={handleNextItem}>
              <Text style={styles.collectButtonText}>
                {currentIndex < bomData.length - 1 ? 'Collect' : 'Finish'}
              </Text>
            </TouchableOpacity>
          </>
        ) : (
          <Text style={styles.noDataText}>No data available for this Job Order.</Text>
        )}
      </View>

      {/* Modal for Internal SN validation */}
      <Modal visible={modalVisible} transparent={true} animationType="slide">
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Verify Internal SN</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Enter Internal SN"
              value={inputInternalSN}
              onChangeText={setInputInternalSN}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.modalButton} onPress={handleValidateInternalSN}>
                <Text style={styles.modalButtonText}>Submit</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalButton, { backgroundColor: 'red' }]} onPress={() => setModalVisible(false)}>
                <Text style={styles.modalButtonText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  label: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  inactiveInput: {
    backgroundColor: '#e0e0e0',
    padding: 16,
    borderRadius: 8,
    color: '#333',
    fontSize: 16,
    marginBottom: 20,
  },
  qtyControl: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: 150,
    marginBottom: 20,
  },
  qtyButton: {
    backgroundColor: '#00d163',
    padding: 10,
    borderRadius: 5,
  },
  qtyButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  qtyInput: {
    borderWidth: 1,
    borderColor: '#ccc',
    paddingHorizontal: 10,
    width: 50,
    textAlign: 'center',
    fontSize: 16,
    borderRadius: 5,
  },
  collectButton: {
    backgroundColor: '#00d163',
    padding: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  collectButtonText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: 'bold',
  },
  noDataText: {
    fontSize: 16,
    textAlign: 'center',
    color: '#666',
    marginTop: 20,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 10,
    width: '80%',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  modalInput: {
    width: '100%',
    padding: 10,
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 5,
    marginBottom: 20,
    fontSize: 16,
    textAlign: 'center',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  modalButton: {
    backgroundColor: '#00d163',
    padding: 10,
    borderRadius: 5,
    width: '45%',
    alignItems: 'center',
  },
  modalButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default KittingDetails;
