import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert, TouchableOpacity, StatusBar, Image, TextInput, RefreshControl  } from 'react-native';
import axios from 'axios';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import RNPrint from 'react-native-print';
import { Picker } from '@react-native-picker/picker';
import { useFocusEffect } from '@react-navigation/native';


// Function to generate barcode base64 image
const getBarcodeBase64 = async (text) => {
  try {
    // Validate that the text is not empty
    if (!text || text.trim() === '') {
      console.warn('The text for barcode generation is empty. Skipping barcode generation.');
      return null;
    }

    // Log the text parameter before making the request
    console.log('Generating barcode for text:', text);

    // Construct the URL with the encoded text
    const url = `https://bwipjs-api.metafloor.com/?bcid=code128&text=${encodeURIComponent(text)}&scale=2&height=10&includetext=false`;

    // Log the full URL to see if there are any issues
    console.log('Barcode API Request URL:', url);

    const response = await fetch(url, {
      method: 'GET',
    });

    if (!response.ok) {
      console.error(`Error: ${response.status} ${response.statusText}`);
      throw new Error(`Network response was not ok. Status: ${response.status}`);
    }

    const blob = await response.blob();
    const reader = new FileReader();

    return new Promise((resolve, reject) => {
      reader.onloadend = () => {
        resolve(reader.result);
      };
      reader.onerror = (err) => {
        console.error('Error reading blob as base64:', err);
        reject(err);
      };
      reader.readAsDataURL(blob);
    });
  } catch (error) {
    console.error('Error generating barcode:', error);
    return null;
  }
};


const KittingDetails = ({ route }) => {
  const { jobOrder, issueToArea } = route.params; // Retrieve jobOrder and issueToArea from the route params
  const [bomData, setBomData] = useState([]);
  const [internalSnData, setInternalSnData] = useState(null);
  const [inputInternalSN, setInputInternalSN] = useState('');
  const [kittingBadge, setKittingBadge] = useState('');
  const [currentQtyIssue, setCurrentQtyIssue] = useState(0);
  const [qtyShortage, setQtyShortage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [remarks, setRemarks] = useState('N/A'); // Default remarks value
  const [isSubmitDisabled, setIsSubmitDisabled] = useState(true);
  const [selectedMaterial, setSelectedMaterial] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0); // Track the current part number index
  const [locator, setLocator] = useState('');
  const [sublocator, setSubLocator] = useState('');
  const [internalSnError, setInternalSnError] = useState(''); // State untuk menyimpan pesan kesalahan
  const [totalQty, setQtyIssued] = useState('');
  const [refreshing, setRefreshing] = useState(false); // State for refresh control
  const [isDataLoaded, setIsDataLoaded] = useState(false); // New state to track if data is already loaded
  

  const navigation = useNavigation();

  useEffect(() => {
    fetchBOMData();
    fetchUserData();
    fetchLocatorData();
    fetchSubLocatorData();
    fetchInternalSnMasterData();
    fetchTotalQtyIssued();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      fetchBOMData();
      fetchLocatorData();
      fetchSubLocatorData();
      fetchInternalSnMasterData();
      fetchTotalQtyIssued();
    }, [])
  );
  

  const fetchUserData = async () => {
    try {
      const userData = await AsyncStorage.getItem('user_data');
      if (userData) {
        const parsedData = JSON.parse(userData);
        setKittingBadge(parsedData.badge);
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      // Panggil kembali fungsi yang diperlukan untuk merefresh data
      await Promise.all([
        fetchBOMData(),
        fetchLocatorData(bomData[currentIndex]?.ITEM_SEGMENTS),
        fetchSubLocatorData(bomData[currentIndex]?.ITEM_SEGMENTS),
        fetchInternalSnMasterData(bomData[currentIndex]?.ITEM_SEGMENTS),
        fetchTotalQtyIssued(bomData[currentIndex]?.ITEM_SEGMENTS)
      ]);
    } catch (error) {
      console.error('Error refreshing data:', error);
      Alert.alert('Error', 'Error refreshing data.');
    } finally {
      setRefreshing(false);
    }
  };
  
  useFocusEffect(
    React.useCallback(() => {
      if (!isDataLoaded) {
        // Set loading state to true before fetching data
        setLoading(true);

        // Fetch all required data once when the screen is focused, only if data hasn't been loaded yet
        const loadData = async () => {
          try {
            await Promise.all([
              fetchBOMData(),
              fetchLocatorData(bomData[currentIndex]?.ITEM_SEGMENTS),
              fetchSubLocatorData(bomData[currentIndex]?.ITEM_SEGMENTS),
              fetchInternalSnMasterData(bomData[currentIndex]?.ITEM_SEGMENTS),
              fetchTotalQtyIssued(bomData[currentIndex]?.ITEM_SEGMENTS),
            ]);

            // Mark data as loaded to prevent further fetching
            setIsDataLoaded(true);
          } catch (error) {
            console.error('Error loading data:', error);
          } finally {
            setLoading(false);
          }
        };

        loadData();
      }
    }, [isDataLoaded, bomData, currentIndex])
  );

  // Function to get BOM data
  const fetchBOMData = async () => {
    try {
      const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material/job-order/${jobOrder}/${issueToArea}`);
      setBomData(response.data);
      console.log('BOM Data:', response.data); // Log to check data
    } catch (error) {
      console.error(`Error fetching BOM data for Job Order: ${jobOrder} and Issue to Area: ${issueToArea}`, error);
      Alert.alert('Error', `Failed to fetch BOM data for Job Order: ${jobOrder} and Issue to Area: ${issueToArea}.`);
    } finally {
      setLoading(false);
    }
  };

  const fetchPartID = async (partNumber) => {
    try {
      const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material/master/${partNumber}`);
      if (response.data && response.data.length > 0) {
        return response.data[0].part_id; // Ambil part_id dari response
      } else {
        console.error('Part ID not found for part number:', partNumber);
        return null;
      }
    } catch (error) {
      console.error('Error fetching Part ID:', error);
      return null;
    }
  };  

  const handleQtyChange = (newQty) => {
    const maxQtyShortage = (bomData[currentIndex]?.QUANTITY_OPEN || 0) - totalQty; // Selisih antara Qty Req dan Qty Issued
  
    if (remarks === 'Shortage') {
      if (newQty > maxQtyShortage) {
        setQtyShortage(maxQtyShortage);  // Set ke maksimum yang diizinkan
      } else {
        setQtyShortage(newQty);
      }
    } else {
      const maxQtyIssue = (bomData[currentIndex]?.QUANTITY_OPEN || 0) - totalQty;
      if (newQty > maxQtyIssue) {
        setCurrentQtyIssue(maxQtyIssue);  // Set ke maksimum yang diizinkan
      } else {
        setCurrentQtyIssue(newQty);
      }
    }
  };
  
  const handleQtyIncrement = () => {
    const maxQtyShortage = (bomData[currentIndex]?.QUANTITY_OPEN || 0) - totalQty; // Selisih antara Qty Req dan Qty Issued
  
    if (remarks === 'Shortage') {
      if (qtyShortage < maxQtyShortage) {
        setQtyShortage(qtyShortage + 1);
      }
    } else {
      const maxQtyIssue = (bomData[currentIndex]?.QUANTITY_OPEN || 0) - totalQty;
      if (currentQtyIssue < maxQtyIssue) {
        setCurrentQtyIssue(currentQtyIssue + 1);
      }
    }
  };
  
  
  const handleQtyDecrement = () => {
    if (remarks === 'Shortage') {
      if (qtyShortage > 0) {
        setQtyShortage(qtyShortage - 1);
      }
    } else {
      if (currentQtyIssue > 0) {
        setCurrentQtyIssue(currentQtyIssue - 1);
      }
    }
  };
  
  

  const fetchLocatorData = async (partNumber) => {
    try {
      const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material/master`, {
        params: { part_number: partNumber },
      });
  
      const latestLocator = response.data.reduce((latest, current) => {
        const currentDate = new Date(`${current.date_received} ${current.time_received}`);
        if (!latest || currentDate > new Date(`${latest.date_received} ${latest.time_received}`)) {
          return current;
        }
        return latest;
      }, null);
  
      if (latestLocator) {
        setLocator(latestLocator.location_rack);
      } else {
        console.warn('No location rack found for the part number:', partNumber);
        setLocator('N/A'); // Set to 'N/A' if not found
      }
    } catch (error) {
      console.error('Error fetching Locator data:', error);
      setLocator('N/A');
    }
  };
  
  const fetchSubLocatorData = async (partNumber) => {
    try {
      const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material/master`, {
        params: { part_number: partNumber },
      });
  
      const latestSubLocator = response.data.reduce((latest, current) => {
        const currentDate = new Date(`${current.date_received} ${current.time_received}`);
        if (!latest || currentDate > new Date(`${latest.date_received} ${latest.time_received}`)) {
          return current;
        }
        return latest;
      }, null);
  
      if (latestSubLocator) {
        setSubLocator(latestSubLocator.remarks_received);
      } else {
        console.warn('No remarks received found for the part number:', partNumber);
        setSubLocator('N/A');
      }
    } catch (error) {
      console.error('Error fetching Sub Locator data:', error);
      setSubLocator('N/A');
    }
  };

  const fetchTotalQtyIssued = async (partNumber) => {
    try {
      console.log('Fetching total qty issued for jobOrder:', jobOrder, 'partNumber:', partNumber);
      const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material/kitting/total/${jobOrder}/${partNumber}`);
      
      console.log('API Response:', response.data);
      
      const totalQty = response.data.total_qty;
      setQtyIssued(totalQty);
    } catch (error) {
      console.error(`Error fetching total Qty Issued for Job Order: ${jobOrder} and Part Number: ${partNumber}`, error);
    }
  };

  useEffect(() => {
  if (jobOrder && bomData[currentIndex]?.ITEM_SEGMENTS) {
    fetchTotalQtyIssued(bomData[currentIndex]?.ITEM_SEGMENTS);
  }

  // Logika otomatis mengganti Part Number jika Qty Issued sama dengan Qty Req
  if (bomData.length > 0 && totalQty === bomData[currentIndex]?.QUANTITY_OPEN) {
    handleNextPart();
  }
}, [jobOrder, bomData, currentIndex, totalQty]);

  const fetchInternalSnData = async (partNumber) => {
    try {
        const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material/internal_sn/${partNumber}`);
        if (response.data && response.data.material) {
            setInternalSnData(response.data.material);
            setSelectedMaterial({
                internal_sn: response.data.material.internal_sn,
                part_number: partNumber,
                po: response.data.material.po,
                receipt_traveller: response.data.material.receipt_traveller,
                mfg_date: response.data.material.mfg_date,
                part_desc: response.data.material.part_desc,
                qty_stock: response.data.material.r3_stock || response.data.material.stock || 'N/A' // Mengambil dari r3_stock atau stock
            });
        } else {
            setInternalSnData(null);
        }
    } catch (error) {
        setInternalSnData(null);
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
                          : (matchedData.stock || 'N/A') // Prioritizing r3_stock first, then stock if r3_stock is not available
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

  useEffect(() => {
    if (inputInternalSN.length >= 3) {
      fetchInternalSnMasterData(bomData[currentIndex]?.ITEM_SEGMENTS);
    }
  }, [inputInternalSN, currentIndex]);

  useEffect(() => {
  const maxQtyIssue = (bomData[currentIndex]?.QUANTITY_OPEN || 0) - totalQty;

  // Aktifkan tombol Submit jika ada internalSnData, dan ada kuantitas yang valid untuk semua remarks
  if (
    internalSnData &&
    (
      (remarks !== 'Shortage' && currentQtyIssue > 0 && currentQtyIssue <= maxQtyIssue) || 
      (remarks === 'Shortage' && qtyShortage > 0 && qtyShortage <= maxQtyIssue)
    )
  ) {
    setIsSubmitDisabled(false);
  } else {
    setIsSubmitDisabled(true);
  }
}, [currentQtyIssue, qtyShortage, remarks, internalSnData, bomData, currentIndex, totalQty]);

const handleSubmit = async () => {
  if (!isSubmitDisabled) {
    try {
      const currentDateTime = new Date().toISOString();

      // Dapatkan part_id dari part number di material_master
      const partID = await fetchPartID(bomData[currentIndex]?.ITEM_SEGMENTS);
      if (!partID) {
        Alert.alert('Error', 'Failed to get part ID.');
        return;
      }

      // Data untuk API kitting/scanned
      const dataToSend = {
        job_order: jobOrder,
        internal_sn: internalSnData?.internal_sn,
        part_number: bomData[currentIndex]?.ITEM_SEGMENTS,
        qty_issued: remarks === 'Shortage' ? 0 : currentQtyIssue,
        qty_shortage: remarks === 'Shortage' ? qtyShortage : 0,
        issue_to: issueToArea,
        remarks: remarks,
        kitting_badge: kittingBadge,
        kitting_scanned_datetime: currentDateTime,
        model: bomData[currentIndex]?.FG_NAME,
      };

      if (!dataToSend.internal_sn || !dataToSend.part_number || !dataToSend.issue_to || !dataToSend.remarks) {
        Alert.alert('Error', 'Please make sure all fields are filled out.');
        return;
      }

      // Kirim data ke API kitting/scanned
      const response = await axios.post('http://win-psfc.cei.com.sg:3000/api/material/kitting/scanned', dataToSend);

      if (response.status === 201) {
        // Jika berhasil kirim ke kitting/scanned, lanjutkan ke pengiriman data ke API stock-card
        const qtyBalance = internalSnData?.r3_stock || internalSnData?.stock || 0; // Ambil qty balance dari R3-Stock atau Stock
        const stockCardData = {
          part_id: partID,
          qty_issue: dataToSend.qty_issued,
          qty_balance: qtyBalance,
          internal_sn: internalSnData?.internal_sn,
          po: internalSnData?.po,
          job_order: jobOrder,
          badge: kittingBadge,
        };

        // Kirim data ke API stock-card
        const stockCardResponse = await axios.post('http://win-psfc.cei.com.sg:3000/api/material/stock-card/', stockCardData);

        if (stockCardResponse.status === 201) {
          // Kurangi qty_stock di material_receiving dan material_master
          const reduceQtyResponse = await axios.post('http://win-psfc.cei.com.sg:3000/api/material/reduce-qty-stock', {
            part_id: partID,
            qty_issued: dataToSend.qty_issued,
            internal_sn: internalSnData?.internal_sn,
          });

          if (reduceQtyResponse.status === 200) {
            if (remarks === 'Shortage') {
              Alert.alert('Success', 'Material submitted as Shortage and stock card updated.');
              resetForm();
              handleNextPart();
            } else {
              await handlePrintLabel();
              Alert.alert('Success', 'Material and stock card updated successfully, label printed.');
              resetForm();

              if (currentQtyIssue === bomData[currentIndex]?.QUANTITY_OPEN) {
                handleNextPart();
              }
            }
          } else {
            Alert.alert('Error', 'Failed to reduce qty stock.');
          }
        } else {
          Alert.alert('Error', 'Failed to update stock card.');
        }
      } else {
        Alert.alert('Error', 'Failed to submit scanned data.');
      }
    } catch (error) {
      console.error('Error submitting data:', error.response ? error.response.data : error.message);
      Alert.alert('Error', 'Failed to submit data.');
    }
  }
};

  const resetForm = () => {
    setInputInternalSN('');
    setRemarks('N/A');
    setCurrentQtyIssue(0);
    setQtyShortage(0);
    setSelectedMaterial(null);
    setInternalSnData(null);
  };

  const handleNextPart = () => {
    if (currentIndex < bomData.length - 1) {
      setCurrentIndex(currentIndex + 1);
      fetchInternalSnData(bomData[currentIndex + 1].ITEM_SEGMENTS);
    } else {
      Alert.alert("Info", "All part numbers have been processed.", [
        { text: "OK", onPress: () => navigation.navigate('Kitting') } // Arahkan ke Kitting List
      ]);
    }
  };
  

  const handlePrintLabel = async () => {
    if (!selectedMaterial) {
      Alert.alert('Error', 'No material selected for printing.');
      return;
    }
  
    // Log and validate each field before generating a barcode
    const internalSNText = selectedMaterial.internal_sn;
    const partNumberText = bomData[currentIndex]?.ITEM_SEGMENTS;
    const poText = selectedMaterial.po;
    const rtText = selectedMaterial.receipt_traveller;
  
    if (!internalSNText) {
      console.warn('Internal SN is empty. Skipping barcode generation for Internal SN.');
      return;
    }
  
    if (!partNumberText) {
      console.warn('Part Number is empty. Skipping barcode generation for Part Number.');
      return;
    }
  
    if (!poText) {
      console.warn('PO is empty. Skipping barcode generation for PO.');
      return;
    }
  
    if (!rtText) {
      console.warn('Receipt Traveller is empty. Skipping barcode generation for Receipt Traveller.');
      return;
    }
  
    // Generate barcodes only if the values are valid
    const barcodeInternalSNBase64 = await getBarcodeBase64(internalSNText);
    if (!barcodeInternalSNBase64) {
      Alert.alert('Error', 'Failed to generate barcode for Internal SN.');
      return;
    }
  
    const barcodePartNumberBase64 = await getBarcodeBase64(partNumberText);
    if (!barcodePartNumberBase64) {
      Alert.alert('Error', 'Failed to generate barcode for Part Number.');
      return;
    }
  
    const barcodePOBase64 = await getBarcodeBase64(poText);
    if (!barcodePOBase64) {
      Alert.alert('Error', 'Failed to generate barcode for PO.');
      return;
    }
  
    const barcodeRTBase64 = await getBarcodeBase64(rtText);
    if (!barcodeRTBase64) {
      Alert.alert('Error', 'Failed to generate barcode for Receipt Traveller.');
      return;
    }
  
    const currentDate = formatDate(new Date());
    const html = `
      <html>
        <head>
          <style>
            body {
              font-size: 4px;
            }
            .barcode {
              width: 160px;
              height: 20px;
            }
            h6 {
              margin: 0;
              padding: 5px;
              padding-left: 18px;
              font-size: 11px;
              color: black;
            }
            .small-text {
              font-size: 4px;
              padding-left: 18px;
            }
            .table-row {
              display: flex;
              padding-left: 13px;
            }
            .table-row td {
              padding: 0 5px;
            }
            .inline-block {
              display: inline-block;
            }
          </style>
        </head>
        <body>
          <table width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td width="100%">
                <h6><b>MAIN STORE [PTST]</b></h6>
              </td>
            </tr>
            <tr>
              <td class="small-text" style="padding-top:2px;">P/N: ${partNumberText}</td>
            </tr>
            <tr>
              <td colspan="2" class="small-text" style="padding-top:2px;">
                <img src="${barcodePartNumberBase64}" class="barcode" /><br/>
              </td>
            </tr>
            <tr>
              <td class="small-text" style="padding-top:2px;">S/N: ${internalSNText}</td>
            </tr>
            <tr>
              <td colspan="2" class="small-text" style="padding-top:2px;">
                <img src="${barcodeInternalSNBase64}" class="barcode" /><br/>
              </td>
            </tr>
            <tr>
              <td class="small-text" style="padding-top:2px;">PO: ${poText}</td>
            </tr>
            <tr>
              <td colspan="2" class="small-text" style="padding-top:2px;">
                <img src="${barcodePOBase64}" class="barcode" /><br/>
              </td>
            </tr>
            <tr class="table-row">
              <td class="small-text" style="padding-top:2px;">RT: ${rtText}</td>
              <td class="small-text" style="padding-top:2px; padding-left: 33px;">Date: ${currentDate}</td>
            </tr>
            <tr class="table-row">
              <td class="small-text" style="padding-top:2px;">
                <span class="inline-block">MFG Date: ${selectedMaterial.mfg_date}</span>
                <span class="inline-block" style="padding-left: 43px;">Job#: ${jobOrder}</span>
              </td>
            </tr>
            <tr>
              <td colspan="2" class="small-text" style="padding-top:2px;">Qty: ${currentQtyIssue}</td>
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
  
      // Setelah sukses print, kita panggil onRefresh untuk reload data di halaman Kitting Details
      onRefresh();
    } catch (error) {
      console.error('Error printing:', error);
      Alert.alert('Error', 'Failed to print label.');
    }
  };
  
  const formatDate = (date) => {
    const day = (`0${date.getDate()}`).slice(-2);
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const month = monthNames[date.getMonth()];
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  };

  return (
    <>
      <StatusBar backgroundColor="#00d163" barStyle="light-content" />
      <View style={styles.navbar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Image source={require('../assets/icon/back.png')} style={styles.backIcon} />
        </TouchableOpacity>
        <Text style={styles.navbarTitle}>Kitting Details</Text>
      </View>

      <View style={styles.container}>
        {loading ? (
          <ActivityIndicator size="large" color="#00d163" />
        ) : (
          
          <ScrollView refreshControl={
    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
  }>
            <View style={styles.card}>
              <Text style={styles.label}>Job Order</Text>
              <TextInput
                style={styles.inactiveInput}
                value={bomData.length > 0 ? jobOrder : ''}
                editable={false}
              />

              <Text style={styles.label}>Part Number</Text>
              <TextInput
                style={styles.inactiveInput}
                value={bomData.length > 0 ? bomData[currentIndex]?.ITEM_SEGMENTS : ''}
                editable={false}
              />

              <Text style={styles.label}>Locator</Text>
              <TextInput
                style={styles.inactiveInput}
                value={locator}
                editable={false}
              />

              <Text style={styles.label}>Sub Locator</Text>
              <TextInput
                style={styles.inactiveInput}
                value={sublocator}
                editable={false}
              />

              <Text style={styles.label}>Issue to Area</Text>
              <TextInput
                style={styles.inactiveInput}
                value={issueToArea} // Display the selected sub-inventory (Issue to Area)
                editable={false}
              />

              <Text style={styles.label}>Qty Req</Text>
              <TextInput
                style={styles.inactiveInput}
                value={bomData.length > 0 ? bomData[currentIndex]?.QUANTITY_OPEN.toString() : ''}
                editable={false}
              />

            <Text style={styles.label}>Qty Issued</Text>
            <TextInput
                style={styles.inactiveInput}
                value={totalQty.toString()} // Konversi totalQty ke string
                editable={false}
              />


        <Text style={styles.label}>Internal SN</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter Internal SN"
          value={inputInternalSN}
          onChangeText={(text) => setInputInternalSN(text.toUpperCase())} // Mengubah input menjadi huruf besar
          autoFocus={true}
        />


  {/* Display error message if the internal_sn doesn't exist */}
  {internalSnError ? (
    <Text style={styles.errorText}>{internalSnError}</Text>
  ) : null}

  {/* Only show these fields if internal SN is valid and data exists */}
  {internalSnData && (
    <>
      <Text style={styles.label}>Qty Stock</Text>
      <TextInput
        style={styles.inactiveInput}
        value={internalSnData?.r3_stock?.toString() || ''}
        editable={false}
      />


      <Text style={styles.label}>Remarks</Text>
      <View style={styles.pickerContainer}>
        <Picker
          selectedValue={remarks}
          onValueChange={(itemValue) => setRemarks(itemValue)}
          style={styles.picker}
        >
          <Picker.Item label="N/A" value="N/A" />
          <Picker.Item label="Full Kit" value="Full Kit" />
          <Picker.Item label="Shortage" value="Shortage" />
        </Picker>
      </View>

      <Text style={styles.label}>{remarks === 'Shortage' ? 'Qty Shortage' : 'Qty Issue'}</Text>
<View style={styles.qtyControl}>
  <TouchableOpacity
    style={styles.qtyButton}
    onPress={handleQtyDecrement}  // Gunakan handleQtyDecrement
  >
    <Text style={styles.qtyButtonText}>-</Text>
  </TouchableOpacity>

  <TextInput
    style={styles.qtyInput}
    value={remarks === 'Shortage' ? qtyShortage.toString() : currentQtyIssue.toString()}
    onChangeText={(text) => {
      const value = text === '' ? 0 : parseInt(text, 10); // Jika input kosong, setel nilai menjadi 0
      handleQtyChange(value);  // Panggil handleQtyChange untuk validasi
    }}
    keyboardType="numeric"
    maxLength={6}
  />

  <TouchableOpacity
    style={styles.qtyButton}
    onPress={handleQtyIncrement}  // Gunakan handleQtyIncrement
  >
    <Text style={styles.qtyButtonText}>+</Text>
  </TouchableOpacity>
</View>


      <TouchableOpacity
  style={[styles.submitButton, isSubmitDisabled && styles.submitButtonDisabled]}
  onPress={handleSubmit}
  disabled={isSubmitDisabled}  // Tombol dinonaktifkan jika isSubmitDisabled = true
>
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
  input: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 8,
    color: '#333',
    fontSize: 16,
    marginBottom: 20,
    borderColor: '#ddd',
    borderWidth: 1,
  },
  pickerContainer: {
    backgroundColor: '#fff',
    borderColor: '#ddd',
    borderWidth: 1,
    borderRadius: 8,
    marginBottom: 20,
    height: 50, // Atur ketinggian picker
  },
  picker: {
    height: 50, // Tentukan tinggi picker secara eksplisit
    width: '100%',
    color: '#000', // Pastikan warna teks picker terlihat
  },
  qtyControl: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  qtyButton: {
    backgroundColor: '#00d163',
    padding: 12,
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
    textAlign: 'center',
    fontSize: 16,
    borderRadius: 5,
    flex: 1,
    marginLeft: 10,
    marginRight: 10,
    color: '#000', // Tambahkan warna teks di qtyInput
  },
  submitButton: {
    backgroundColor: '#00d163',
    padding: 16,
    borderRadius: 8,
    marginTop: 20,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    backgroundColor: '#cccccc',
  },
  submitButtonText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: 'bold',
  },
});

export default KittingDetails;
