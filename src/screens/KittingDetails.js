import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert, TouchableOpacity, StatusBar, TextInput, Image } from 'react-native';
import axios from 'axios';
import { useNavigation } from '@react-navigation/native';
import RNPrint from 'react-native-print';
import { Buffer } from 'buffer';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KittingDetails = ({ route }) => {
  const { jobOrder, issueToArea } = route.params;
  const [bomData, setBomData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [locator, setLocator] = useState('');
  const [sublocator, setSubLocator] = useState('');
  const [partNumbers, setPartNumbers] = useState([]);
  const [selectedPartNumber, setSelectedPartNumber] = useState('');
  const [internalSN, setInternalSN] = useState('');
  const [qtyStock, setQtyStock] = useState(null);
  const [qtyNet, setQtyNet] = useState(null);
  const [qtyReq, setQtyReq] = useState(null);
  const [isValidInternalSN, setIsValidInternalSN] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [selectedKitType, setSelectedKitType] = useState('Full Kit');
  const [manualQty, setManualQty] = useState(0);
  const [po, setPo] = useState('');
  const [receiptTraveller, setReceiptTraveller] = useState('');
  const [mfgDate, setMfgDate] = useState('');  // Make sure this is initially empty=
  const [partDesc, setPartDesc] = useState('');
  const [currentDate, setCurrentDate] = useState(''); // State for the current date
  const [userBadge, setUserBadge] = useState(null); // State to hold the logged-in user's badge
  const [lotNumber, setLotNumber] = useState('');
  const [mfgDateNumber, setMfgDateNumber] = useState('');  // Mengubah nama state menjadi mfgDateNumber
  const [isLeadfree, setIsLeadfree] = useState(true); // Default tercentang
  const [currentPartIndex, setCurrentPartIndex] = useState(0);

  const formatInputDate = (text) => {
    const regex = /^(\d{2})([\/\-])([A-Za-z]{3})([\/\-])(\d{2})$/; // Match DD-MMM-YY
    if (regex.test(text)) {
      const formattedText = text.toUpperCase(); // Ensure the month part is in uppercase (e.g., FEB)
      setMfgDateNumber(formattedText); // Update the state with the correctly formatted text
    } else if (text.length <= 8) {
      setMfgDateNumber(text); // If it's not fully matched, just set the text as it is
    }
  };
  

  const navigation = useNavigation();

  useEffect(() => {
    fetchUserBadge();
    fetchBOMData();
    fetchPartNumbers();
    const date = new Date();
    if (date instanceof Date && !isNaN(date)) {
      setCurrentDate(formatDate(date)); // Set the current date in desired format
    } else {
      setCurrentDate('');  // In case the date is invalid, you can set it to an empty string.
    }
  }, [jobOrder, issueToArea]);
  
  
  const formatDate = (date) => {
    if (date instanceof Date && !isNaN(date)) {
      const day = date.getDate().toString().padStart(2, '0');
      const month = date.toLocaleString('default', { month: 'short' });
      const year = date.getFullYear().toString().slice(2); // Get last two digits of year
      return `${day}-${month}-${year}`;
    } else {
      console.error('Invalid date passed to formatDate:', date);
      return ''; // Return an empty string if the date is invalid
    }
  };

  const fetchInternalSnMasterData = async (partNumber) => {
    try {
      const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material/master/${partNumber}`, {
        params: { part_number: partNumber },
      });
  
      const internalSnExists = response.data.some((item) => item.internal_sn === inputInternalSN);
  
      if (internalSnExists) {
        const matchedData = response.data.find((item) => item.internal_sn === inputInternalSN);
        setInternalSnData(matchedData);
        setSelectedMaterial({
          internal_sn: matchedData.internal_sn,
          part_number: partNumber,
          po: matchedData.po,
          receipt_traveller: matchedData.receipt_traveller,
          mfg_date: matchedData.mfg_date,
          part_desc: matchedData.part_desc,
          qty_stock: matchedData.r3_stock !== null && matchedData.r3_stock !== undefined 
                      ? matchedData.r3_stock 
                      : (matchedData.stock || 'N/A'), // Prioritizing r3_stock first, then stock if r3_stock is not available
          label_leadfree: matchedData.label_leadfree // Tambahkan ini untuk mengambil label_leadfree
        });
        setInternalSnError('');
      } else {
        setInternalSnData(null);
        setInternalSnError('Internal SN tidak ada');
      }
    } catch (error) {
      console.error('Error fetching Internal SN data:', error);
      setInternalSnError('Internal SN tidak ada');
    }
  };  

  const fetchUserBadge = async () => {
    try {
      const userData = await AsyncStorage.getItem('user_data');
      if (userData) {
        const parsedData = JSON.parse(userData);
        setUserBadge(parsedData.badge); // Set the badge from AsyncStorage
      }
    } catch (error) {
      console.error('Error fetching user badge:', error);
    }
  };

  const getBarcodeBase64 = async (text) => {
    try {
      const response = await axios.get(`https://bwipjs-api.metafloor.com/?bcid=code128&text=${text}&scale=2&height=6&includetext=false`, { responseType: 'arraybuffer' });
      if (response.status === 200) {
        const base64 = Buffer.from(response.data, 'binary').toString('base64');
        return `data:image/png;base64,${base64}`;
      } else {
        console.error('Error generating barcode, status code:', response.status);
        return null;
      }
    } catch (error) {
      console.error('Error generating barcode:', error);
      return null;
    }
  };

  const fetchBOMData = async () => {
    try {
      const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material/job-order/${jobOrder}/${issueToArea}`);
      
      // Periksa apakah response.data adalah array dan tidak kosong
      if (Array.isArray(response.data) && response.data.length > 0) {
        setBomData(response.data);
        setLoading(false);
      } else {
        Alert.alert('Data Error', 'Tidak ada data BOM yang tersedia.');
        setLoading(false);
      }
    } catch (error) {
      console.error('Error fetching BOM data:', error);
      setLoading(false);
      
      // Tambahkan penanganan error yang lebih spesifik
      if (error.response) {
        // Server responded with a status code that falls out of the range of 2xx
        Alert.alert('Error', `Gagal mengambil data BOM. Status: ${error.response.status}`);
      } else if (error.request) {
        // The request was made but no response was received
        Alert.alert('Error', 'Tidak ada response dari server. Periksa koneksi jaringan Anda.');
      } else {
        // Something happened in setting up the request that triggered an Error
        Alert.alert('Error', 'Terjadi kesalahan saat mengirim request.');
      }
    }
  };

const fetchPartNumbers = async () => {
    try {
      const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/job-order?search=${jobOrder}`);
  
      const matchingItems = response.data.filter(item =>
        item.supply_sub_inventory && item.supply_sub_inventory.includes(issueToArea)
      );
  
      const partNumbers = matchingItems
        .map(item => item.part_number)
        .filter((value, index, self) => self.indexOf(value) === index);
  
      if (partNumbers.length === 0) {
        Alert.alert('No Matching Job Orders', 'Tidak ada job order yang cocok dengan pencarian.');
        return;
      }
  
      const materialResponse = await axios.get('http://win-psfc.cei.com.sg:3000/api/material/master/');
      const availablePartNumbers = partNumbers.filter(partNumber =>
        materialResponse.data.some(material => material.part_number === partNumber)
      );
  
      if (availablePartNumbers.length === 0) {
        Alert.alert('All Material Not Available', 'No part numbers available in the database.');
      } else {
        setPartNumbers(availablePartNumbers);
        setSelectedPartNumber(availablePartNumbers[0]);
        fetchLocator(availablePartNumbers[0]);
      }
    } catch (error) {
      console.error('Error fetching part numbers:', error);
      Alert.alert('Error', 'Gagal mengambil part numbers.');
      setPartNumbers([]);
    }
};

  

  const fetchLocator = async (partNumber) => {
    try {
      const materialResponse = await axios.get('http://win-psfc.cei.com.sg:3000/api/material/master/');
      const material = materialResponse.data.find(item => item.part_number === partNumber);
      if (material) {
        setLocator(material.loc_master);
      } else {
        setLocator('No Locator Available');
      }
    } catch (error) {
      console.error('Error fetching locator:', error);
      Alert.alert('Error', 'Gagal mengambil locator.');
    }
  };

  const handleInternalSNChange = (text) => {
    setInternalSN(text.toUpperCase());
    validateInternalSN(text);
  };

  const checkQtyReqSufficient = async (jobOrder, partNumber) => {
    try {
      const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material/kitting/total/${jobOrder}/${partNumber}`);
      const { total_qty_issued, total_qty_shortage } = response.data;
  
      const totalQty = total_qty_issued + total_qty_shortage;
      
      // Dapatkan qty_req berdasarkan job_order dan part_number
      const qtyReqResponse = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material/job-order/${jobOrder}/${partNumber}`);
      const qtyReq = qtyReqResponse.data?.qty_req || 0;
  
      if (totalQty >= qtyReq) {
        return true; // Jika qty sudah cukup
      } else {
        return false; // Jika qty kurang
      }
    } catch (error) {
      console.error('Error checking qty req:', error);
      return false; // Kembalikan false jika terjadi error
    }
  };
  

  const validateInternalSN = async (internalSN) => {
    try {
        const materialResponse = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material/internal_sn/${internalSN}`);
        
        console.log('Material Response:', materialResponse.data); // Log the entire response

        if (Array.isArray(materialResponse.data) && materialResponse.data.length > 0) {
            const material = materialResponse.data[0]; // Access the first item if it's an array

            console.log('Material Data:', material); // Log the material data

            if (material) {
                setIsValidInternalSN(true);
                setQtyStock(material.qty_stock || 0); // Ensure qty_stock is being accessed correctly
                setErrorMessage('');

                const po = material.po || '';
                const receiptTraveller = material.receipt_traveller || '';
                const mfgDate = material.mfg_num || '';
                const partDesc = material.part_desc || '';

                setPo(po);
                setReceiptTraveller(receiptTraveller);
                setMfgDate(mfgDate);
                setPartDesc(partDesc);

                fetchQtyData(); // Fetch quantity data if needed
            } else {
                setIsValidInternalSN(false);
                setQtyStock(null);
                setErrorMessage('Internal SN tidak ada');
            }
        } else {
            setIsValidInternalSN(false);
            setQtyStock(null);
            setErrorMessage('Internal SN tidak ada');
        }
    } catch (error) {
        console.error('Error validating Internal SN:', error);
        setIsValidInternalSN(false);
        setQtyStock(null);
        setErrorMessage('Internal SN tidak ada');
    }
};
  
    const handleNextPart = () => {
      if (currentPartIndex < partNumbers.length - 1) {
        const nextIndex = currentPartIndex + 1;
        setCurrentPartIndex(nextIndex);
        setSelectedPartNumber(partNumbers[nextIndex]);
        fetchLocator(partNumbers[nextIndex]);
        setInternalSN('');
        setIsValidInternalSN(false);
        setQtyStock(null);
        setQtyNet(null);
        setQtyReq(null);
        setPo('');
        setReceiptTraveller('');
        setMfgDate('');
        setPartDesc('');
        setLotNumber('');
        setMfgDateNumber('');
        setManualQty(0);
      } else {
        Alert.alert('Info', 'Tidak ada part number selanjutnya.');
      }
    };

  const fetchQtyData = async () => {
    try {
      const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/job-order?search=${jobOrder}`);
      if (response.data && response.data.length > 0) {
        // Find the item with matching part number
        const item = response.data.find(item => item.part_number === selectedPartNumber);
        if (item) {
          setQtyReq(item.qty_request); // Set qty_request from the API response based on part_number
          setQtyNet(item.job_order_qty);
        } else {
          setQtyReq(null); // No matching part number found
          setQtyNet(null);
        }
      } else {
        setQtyReq(null);
        setQtyNet(null);
      }
    } catch (error) {
      console.error('Error fetching qty data:', error);
      Alert.alert('Error', 'Gagal mengambil qty data.');
    }
  };
  
  

  const handleSubmit = async () => {
    if (!internalSN || !selectedPartNumber || manualQty <= 0 || !userBadge || !selectedKitType || !issueToArea) {
      Alert.alert('Error', 'Please fill in all required fields.');
      return;
    }
  
    try {
      // Fetch job_order_id from material_job_order table based on job_order
      const jobOrderResponse = await axios.get(`http://win-psfc.cei.com.sg:3000/api/job-order?search=${jobOrder}`);
      const jobOrderId = jobOrderResponse.data[0]?.job_order_id;
  
      console.log('jobOrderId:', jobOrderId); // Debugging line
  
      // Pastikan qtyStock, qtyReq, dan manualQty adalah angka (number)
      const qtyStockNumber = Number(qtyStock);
      const qtyReqNumber = Number(qtyReq);
      const manualQtyNumber = Number(manualQty);
  
      // Log nilai untuk debugging
      console.log('qtyStock:', qtyStockNumber);
      console.log('qtyReq:', qtyReqNumber);
      console.log('manualQty:', manualQtyNumber);
  
      // Pengecekan kuantitas
      if (qtyStockNumber < manualQtyNumber) {
        Alert.alert('Error', 'Quantity requirement is not sufficient.');
        return; // Stop execution if qtyStock is less than qtyReq
      }
  
      if (manualQtyNumber > qtyStockNumber) {
        Alert.alert('Error', 'Manual quantity exceeds available stock.');
        return; // Stop execution if manualQty exceeds qtyStock
      }
  
      // Jika qtyStock cukup, lanjutkan proses submit
      const materialResponse = await axios.get('http://win-psfc.cei.com.sg:3000/api/material/master/');
      const material = materialResponse.data.find(item => item.internal_sn === internalSN);
      const idReceived = material?.id_received;
      const partId = material?.part_id; // Ambil part_id dari material
  
      console.log('Material:', material); // Debugging line
  
      const selectedMaterial = {
        job_order_id: jobOrderId,
        id_received: idReceived,
        part_number: selectedPartNumber,
        qty_issued: selectedKitType === 'Full Kit' ? manualQty : 0,
        qty_shortage: selectedKitType === 'Shortage' ? manualQty : 0,
        issue_to: issueToArea,
        kitting_badge: userBadge,
        kitting_scanned_datetime: new Date().toISOString(),
        remarks: selectedKitType,
      };
  
      console.log('Selected Material:', selectedMaterial); // Debugging line
  
      // Kirim data ke API kitting/scanned
      const response = await axios.post('http://win-psfc.cei.com.sg:3000/api/material/kitting/scanned', selectedMaterial);
  
      if (response.status === 201) {
        Alert.alert('Success', 'Scanned data successfully saved');
  
        // Kurangi qty_stock di material_receiving dan material_master
        const reduceQtyResponse = await axios.post('http://win-psfc.cei.com.sg:3000/api/material/reduce-qty-stock', {
          part_id: partId,
          qty_issued: selectedMaterial.qty_issued,
          internal_sn: internalSN,
        });
  
        if (reduceQtyResponse.status === 200) {
          Alert.alert('Success', 'Stock updated successfully');
        } else {
          Alert.alert('Error', 'Failed to update stock');
        }
  
        // Optionally print the label after successful submission
        handlePrintLabel(selectedMaterial);
  
        // Reset relevant state and fields
        setInternalSN('');
        setIsValidInternalSN(false);
        setErrorMessage('');
        setQtyStock(null);
        setPo('');
        setReceiptTraveller('');
        setMfgDate('');
        setPartDesc('');
        setManualQty(0);
        setSelectedPartNumber('');
        setLocator('');
        setQtyReq(null);
        setQtyNet(null);
        setSelectedKitType('Full Kit');
        setPartNumbers([]);
  
        // Check if all material has been submitted
        await checkAllMaterialsSubmitted(jobOrder);
  
        // Reload data to refresh the page
        fetchBOMData();  // Fetch BOM data again
        fetchPartNumbers();  // Fetch part numbers again
  
        // Optional: Reload the page (for refreshing)
        navigation.goBack();  // Navigate back to the previous screen if desired
        navigation.navigate('KittingDetails', { jobOrder, issueToArea }); // Or navigate to a fresh state
      } else {
        Alert.alert('Error', 'Failed to save scanned data');
      }
    } catch (error) {
      console.error('Error submitting scanned data:', error);
      Alert.alert('Error', 'Failed to submit scanned data. Please try again.');
    }
  };

  const checkAllMaterialsSubmitted = async (jobOrder) => {
    try {
      // Cek apakah semua part number sudah disubmit
      const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material/kitting/total/${jobOrder}`);
  
      const { total_qty_issued } = response.data;
      
      // Dapatkan semua part number terkait job order
      const partNumbersResponse = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material/kitting/${jobOrder}`);
      const allParts = partNumbersResponse.data;
  
      const allSubmitted = allParts.every(part => {
        const totalIssued = part.qty_issued + part.qty_shortage;
        return totalIssued >= part.qty_req;
      });
  
      if (allSubmitted) {
        Alert.alert('Success', 'All Material Already Submit');
      }
    } catch (error) {
      console.error('Error checking all materials submission:', error);
    }
  };
  
  
  const handlePrintLabel = async (selectedMaterial) => {
    if (!selectedMaterial) {
      Alert.alert('Error', 'Invalid Material Data.');
      return;
    }
  
    // Get material data based on internalSN and selectedPartNumber
    try {
      const materialResponse = await axios.get('http://win-psfc.cei.com.sg:3000/api/material/master/');
      const material = materialResponse.data.find(item => item.internal_sn === internalSN && item.part_number === selectedPartNumber);
  
      if (!material) {
        Alert.alert('Error', 'Material not found for the given Internal SN and Part Number.');
        return;
      }
  
      const barcodeBase64 = await getBarcodeBase64(internalSN);
      if (!barcodeBase64) {
        Alert.alert('Error', 'Failed to generate barcode. Please try again.');
        return;
      }
  
      // Generate the HTML content for printing, including the mfgDateNumber from state
      const pbFreeBase64 = 'data:image/png;base64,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'; // Base64 gambar

    const html = `
  <html>
    <head>
      <style>
        body { 
          font-size: 12px; 
          padding-left: 8px;
        }
        .barcode { 
          width: 190px; 
          height: 30px; 
        }
        h6 {
          margin: 0;
          padding-left: 11px;
          font-size: 8px;
          color: black;
        }
        .small-text {
          font-size: 12px;
          padding-left: 8px;
          display: flex;
          align-items: center;
        }
        table {
          width: 100%;
          cellpadding: 0;
          cellspacing: 0;
        }
        .header-row {
          display: flex;
          align-items: center;
          width: 100%;
        }
        b {
          font-size: 10px;
        }
      </style>
    </head>
    <body>
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr class="header-row">
          <td class="header-left">
            <h6><b>MAIN STORE [PTST]</b></h6>
          </td>
          <!-- Lot column -->
          <td class="right-column" style="margin-left: 15px; padding: 1px; border: 1px solid black;">
            <b>Lot: ${lotNumber.toUpperCase()}</b>
          </td>
          <!-- MSL column -->
          <td class="right-column" style="padding: 1px; border: 1px solid black;">
            <b>MSL: ${sublocator.toUpperCase()}</b>
          </td>
        </tr>
        <tr>
          <td class="small-text" style="padding-top:2px;">Internal S/N: ${internalSN}</td>
          <td></td>
        </tr>
        <tr>
          <td colspan="2" class="small-text" style="padding-top:2px;"><img src="${barcodeBase64}" class="barcode" /><br/></td>
        </tr>
        <tr>
          <td class="small-text" style="padding-top:2px;">P/N: ${selectedPartNumber}</td>
          <td></td>
        </tr>
        <tr>
          <td class="small-text" style="padding-top:2px;">
            PO: ${po}
            <span style="padding-left: 20px;">Date: ${currentDate}</span>
          </td>
          <td></td>
        </tr>
        <tr>
          <td class="small-text" style="padding-top:2px;">
            <span style="margin-right: 40px;">RT: ${receiptTraveller}</span>
            Qty: ${manualQty || ''}
          </td>
          <td></td>
        </tr>
        <tr>
          <td class="small-text">
            <span style="margin-right: 40px;">MFG Date: ${mfgDateNumber || 'Not Provided'}</span>
            ${isLeadfree ? `<img src="${pbFreeBase64}" style="width: 20px; height: 20px;" />` : ''}
          </td>
          <td></td>
        </tr>
        <tr>
          <td class="small-text" style="padding-top:2px;">Job: ${jobOrder}</td>
          <td></td>
        </tr>
        <tr>
          <td colspan="2" class="small-text" style="padding-top:2px;">${partDesc}</td>
        </tr>
      </table>
    </body>
  </html>
`;

      // Print handling
    try {
      await RNPrint.print({ html });
      Alert.alert(
        'Success', 
        'Label printed successfully. Print again?',
        [
          {
            text: 'Print Again',
            onPress: () => RNPrint.print({ html }),
          },
          {
            text: 'Close',
            style: 'cancel',
          },
        ]
      );
    } catch (printError) {
      console.error('Print error:', printError);
      Alert.alert('Error', 'Failed to print label. Please check printer connection.');
    }
    
  } catch (error) {
    console.error('Error:', error);
    Alert.alert('Error', 'An unexpected error occurred. Please try again.');
  }
};
  
  
  return (
    <>
      <StatusBar backgroundColor="#00d163" barStyle="light-content" />
      <View style={styles.navbar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Image source={require('../assets/icon/back.png')} style={styles.backIcon} />
        </TouchableOpacity>
        <Text style={styles.navbarTitle}>Kitting Details</Text>
        <TouchableOpacity onPress={handleNextPart} style={styles.nextButton}>
          <Text style={styles.nextButtonText}>Next Part</Text>
        </TouchableOpacity>
      </View>
  
      <View style={styles.container}>
        {loading ? (
          <ActivityIndicator size="large" color="#00d163" />
        ) : (
          <ScrollView>
            <View style={styles.card}>
              <Text style={styles.label}>Job Order</Text>
              <TextInput style={styles.inactiveInput} value={jobOrder} editable={false} />
  
              <Text style={styles.label}>Part Number</Text>
              <TextInput style={styles.inactiveInput} value={selectedPartNumber || 'No Part Number Available'} editable={false} />
  
              <Text style={styles.label}>Locator</Text>
              <TextInput style={styles.inactiveInput} value={locator || 'No Locator Available'} editable={false} />
  
              <Text style={styles.label}>Sub Locator</Text>
              <TextInput style={styles.inactiveInput} value={sublocator || 'No Sub Locator Available'} editable={false} />
  
              <Text style={styles.label}>Issue to Area</Text>
              <TextInput style={styles.inactiveInput} value={issueToArea} editable={false} />

              
  
              <Text style={styles.label}>Input Internal SN</Text>
              <TextInput style={styles.inputControl} value={internalSN} onChangeText={handleInternalSNChange} placeholder="Enter Internal SN" />
  
              {errorMessage && <Text style={styles.errorMessage}>{errorMessage}</Text>}
  
              {isValidInternalSN && qtyStock !== null && (
  <>
    <Text style={styles.label}>Qty Stock</Text>
    <TextInput style={styles.inactiveInput} value={qtyStock.toString()} editable={false} />

    {qtyNet !== null && (
      <>
        <Text style={styles.label}>Qty Net</Text>
        <TextInput style={styles.inactiveInput} value={qtyNet.toString()} editable={false} />
      </>
    )}

    <Text style={styles.label}>Qty Req</Text>
    <TextInput style={styles.inactiveInput} value={qtyReq !== null ? qtyReq.toString() : 'No Qty Req Available'} editable={false} />

      <>
        <Text style={styles.label}>Input MFG Date</Text>
        <TextInput
          style={styles.inputControl}
          value={mfgDateNumber}
          onChangeText={formatInputDate}
          placeholder="Enter MFG Date (e.g., 10-FEB-22)"
        />

        <Text style={styles.label}>Input Lot</Text>
        <TextInput
          style={styles.inputControl}
          value={lotNumber}
          onChangeText={(text) => setLotNumber(text)}
          placeholder="Enter Lot"
        />

        <Text style={styles.label}>Input MSL</Text>
        <TextInput
          style={styles.inputControl}
          value={sublocator}
          onChangeText={(text) => setSubLocator(text)}
          placeholder="Enter MSL"
        />
      </>

<View style={styles.leadfreeContainer}>
      <TouchableOpacity onPress={() => setIsLeadfree(!isLeadfree)} style={styles.checkbox}>
        {isLeadfree && <Image source={require('../assets/icon/check.png')} style={styles.checkIcon} />}
      </TouchableOpacity>
      <Text style={styles.leadfreeText}>Leadfree</Text>
    </View>

    <Text style={styles.label}>Kit Type</Text>
    <View style={styles.selectionContainer}>
      <TouchableOpacity
        style={[styles.selectionButton, selectedKitType === 'Full Kit' && styles.selectedButton]}
        onPress={() => setSelectedKitType('Full Kit')}>
        <Text style={styles.selectionButtonText}>Full Kit</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.selectionButton, selectedKitType === 'Shortage' && styles.selectedButton]}
        onPress={() => setSelectedKitType('Shortage')}>
        <Text style={styles.selectionButtonText}>Shortage</Text>
      </TouchableOpacity>
      
    </View>

    <View style={styles.manualQtyContainer}>
      <TouchableOpacity onPress={() => setManualQty(prevQty => Math.max(0, prevQty - 1))} style={styles.qtyButton}>
        <Text style={styles.qtyButtonText}>-</Text>
      </TouchableOpacity>
      <TextInput
        style={styles.qtyInput}
        value={manualQty.toString()}
        onChangeText={text => setManualQty(parseInt(text) || 0)}
        keyboardType="numeric"
      />
      <TouchableOpacity onPress={() => setManualQty(prevQty => prevQty + 1)} style={styles.qtyButton}>
        <Text style={styles.qtyButtonText}>+</Text>
      </TouchableOpacity>
    </View>

    {/* Submit Button */}
    <TouchableOpacity onPress={handleSubmit} style={styles.submitButton}>
      <Text style={styles.submitButtonText}>Submit</Text>
    </TouchableOpacity>
  </>
)}
            </View>
          </ScrollView>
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
    flex: 1, // Tambahkan ini agar teks mengambil ruang yang tersedia
    paddingLeft: 8, // Tambahkan paddingLeft untuk memberikan jarak dari ikon back
  },
  nextButton: {
    backgroundColor: '#fff',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  nextButtonText: {
    color: '#00d163',
    fontSize: 14,
    fontWeight: 'bold',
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
    textTransform: 'uppercase',
  },
  errorMessage: {
    color: 'red',
    fontSize: 14,
    marginBottom: 10,
  },
  submitButton: {
    backgroundColor: '#00d163',
    paddingVertical: 15,
    borderRadius: 8,
    marginTop: 20,
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
  },
  selectionContainer: {
    flexDirection: 'row',
    marginBottom: 20,
    justifyContent: 'space-between',
  },
  selectionButton: {
    paddingVertical: 15,
    paddingHorizontal: 25,
    backgroundColor: '#e0e0e0',
    borderRadius: 12,
    marginRight: 10,
  },
  selectionButtonText: {
    fontSize: 16,
    color: '#333',
    textAlign: 'center',
  },
  selectedButton: {
    backgroundColor: '#00d163',
  },
  manualQtyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
    justifyContent: 'center',
  },
  qtyButton: {
    backgroundColor: '#e0e0e0',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  qtyButtonText: {
    fontSize: 24,
    color: '#333',
  },
  qtyInput: {
    width: 180,
    height: 50,
    textAlign: 'center',
    fontSize: 18,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#C9D3DB',
    marginHorizontal: 10,
  },
  leadfreeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 1,
    borderColor: '#C9D3DB',
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  checkIcon: {
    width: 14,
    height: 14,
  },
  leadfreeText: {
    fontSize: 16,
    color: '#333',
  },
});

export default KittingDetails;