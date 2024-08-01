import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ActivityIndicator, Alert, Text, Image, TouchableOpacity, TextInput, Modal } from 'react-native';
import { Card, Title, Paragraph, Appbar } from 'react-native-paper';
import axios from 'axios';
import { useNavigation, useRoute } from '@react-navigation/native';
import RNPrint from 'react-native-print';

const KittingDetails = () => {
  const [components, setComponents] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [qtyIssue, setQtyIssue] = useState(1);
  const [qtyStock, setQtyStock] = useState(null);
  const [location, setLocation] = useState(null);
  const [po, setPo] = useState('');
  const [rt, setRt] = useState('');
  const [mfgDate, setMfgDate] = useState('');
  const [internalSN, setInternalSN] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [isBarcodeValid, setIsBarcodeValid] = useState(false);
  const [internalSNInput, setInternalSNInput] = useState('');
  const [isInternalSNValid, setIsInternalSNValid] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [qtyToIssue, setQtyToIssue] = useState('');
  const route = useRoute();
  const navigation = useNavigation();
  const { jobOrder } = route.params;

  const checkPartNumberExists = async (partNumber) => {
    try {
      const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material/kitting/scanned/check/${jobOrder}/${partNumber}`);
      return response.data.exists;
    } catch (error) {
      console.error('Error checking part number:', error);
      return false;
    }
  };

  const fetchComponents = async () => {
    setIsLoading(true);
    try {
      const responseBom = await axios.get(`http://win-psfc.cei.com.sg:3000/api/bom/${jobOrder}`);
      console.log('API Response BOM:', responseBom.data);

      const filteredComponents = await Promise.all(
        responseBom.data.map(async component => {
          const exists = await checkPartNumberExists(component.COMPONENT);
          return exists ? null : component;
        })
      ).then(components => components.filter(component => component !== null));
      
      setComponents(filteredComponents);

      const responseMaterialKitting = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material/kitting`);
      console.log('API Response Material Kitting:', responseMaterialKitting.data);
      const materialKittingData = responseMaterialKitting.data;

      const jobOrderData = materialKittingData.find(item => item.job_order === jobOrder);
      if (jobOrderData) {
        setQtyIssue(jobOrderData.qty_issue);
      } else {
        console.warn(`No material kitting data found for job_order: ${jobOrder}`);
      }
    } catch (error) {
      console.error('Error fetching components:', error);
      Alert.alert('Error', 'Failed to fetch components. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchMaterialMasterData = async (partNumber) => {
    try {
      const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material/master/part_number/${partNumber}`);
      console.log('API Response Material Master:', response.data);
      if (response.data) {
        setQtyStock(response.data.qty_stock);
        setLocation(response.data.location);
      } else {
        setQtyStock(null);
        setLocation(null);
      }
    } catch (error) {
      console.error('Error fetching material master data:', error);
      setQtyStock(null);
      setLocation(null);
    }
  };

  const fetchMaterialData = async (partNumber) => {
    try {
      const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material/partNumber/${partNumber}`);
      console.log('API Response Material:', response.data);
      if (response.data.length > 0) {
        const material = response.data[0];
        setPo(material.po);
        setRt(material.rt);
        setMfgDate(material.mfg_date);
      } else {
        setPo('');
        setRt('');
        setMfgDate('');
      }
    } catch (error) {
      console.error('Error fetching material data:', error);
      setPo('');
      setRt('');
      setMfgDate('');
    }
  };

  const fetchMaterialWithOldestSN = async (partNumber) => {
    try {
      const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material/oldest_sn/${partNumber}`);
      console.log('API Response Material with Oldest SN:', response.data);
      if (response.data && response.data.qty_stock > 0) {
        setInternalSN(response.data.internal_sn);
        setQtyStock(response.data.qty_stock);
      } else {
        // Insert to low_stock_kitting and move to the next component
        const currentTime = new Date();
        const dateMissed = currentTime.toISOString().split('T')[0] + ' ' + currentTime.toTimeString().split(' ')[0];
        const responseLowStock = await axios.post('http://win-psfc.cei.com.sg:3000/api/material/low_stock_kitting', {
          part_number: partNumber,
          qty_missed: calculatedQuantity,
          date_missed: dateMissed
        });

        if (responseLowStock.status === 200) {
          console.log('Part number and qty successfully inserted into low_stock_kitting');
        } else {
          console.error('Failed to insert part number and qty into low_stock_kitting');
        }
        handleNextComponent();
      }
    } catch (error) {
      console.error('Error fetching material with oldest SN:', error);
      setInternalSN('');
      setQtyStock(null);
      handleNextComponent(); // Ensure the flow continues to the next component
    }
  };

  useEffect(() => {
    fetchComponents();
  }, [jobOrder]);

  useEffect(() => {
    if (components.length > 0 && components[currentIndex]) {
      const partNumber = components[currentIndex].COMPONENT;
      fetchMaterialMasterData(partNumber);
      fetchMaterialData(partNumber);
      fetchMaterialWithOldestSN(partNumber);
    }
  }, [components, currentIndex]);

  const handleNextComponent = () => {
    if (currentIndex < components.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      Alert.alert('Info', 'All components have been processed.');
    }
    setBarcodeInput('');
    setIsBarcodeValid(false);
    setInternalSNInput('');
    setIsInternalSNValid(false);
    setQtyToIssue('');
  };

  const handleBarcodeInput = (input) => {
    setBarcodeInput(input);
    if (input === currentComponent.COMPONENT) {
      setIsBarcodeValid(true);
    } else {
      setIsBarcodeValid(false);
    }
  };

  const handleInternalSNInput = async (input) => {
    setInternalSNInput(input);
    if (isBarcodeValid && input === internalSN) {
      setIsInternalSNValid(true);
      setModalVisible(true);
    } else {
      setIsInternalSNValid(false);
      Alert.alert('Error', 'Internal SN Tidak Sesuai dengan yang dimunculkan');
    }
  };

  const handlePrint = async () => {
    const html = `
      <html>
        <head>
          <style>
            body { font-size: 10px; }
            .barcode { width: 150px; height: 20px; }
            h6 { margin: 0; padding: 5px; font-size: 15px; color: #fff; background-color: #00CED1; }
            .small-text { font-size: 15px; }
          </style>
        </head>
        <body>
          <table width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td width="100%" style="background-color:#00CED1;"><h6><b>MAIN STORE [PTST]</b></h6></td>
              <td width="20%"></td>
            </tr>
            <tr>
              <td class="small-text" style="padding-top:2px;">P/N: ${currentComponent.COMPONENT}</td>
              <td></td>
            </tr>
            <tr>
              <td colspan="2" class="small-text" style="padding-top:2px;"><img src="https://barcode.tec-it.com/barcode.ashx?data=${currentComponent.COMPONENT}" class="barcode" /><br/></td>
            </tr>
            <tr>
              <td class="small-text" style="padding-top:2px;">PO: ${po}</td>
              <td></td>
            </tr>
            <tr>
              <td colspan="2" class="small-text" style="padding-top:2px;"><img src="https://barcode.tec-it.com/barcode.ashx?data=${po}" class="barcode" /><br/></td>
            </tr>
            <tr>
              <td class="small-text" style="padding-top:2px;">RT: ${rt}</td>
              <td></td>
            </tr>
            <tr>
              <td colspan="2" class="small-text" style="padding-top:2px;"><img src="https://barcode.tec-it.com/barcode.ashx?data=${rt}" class="barcode" /><br/></td>
            </tr>
            <tr>
              <td class="small-text" style="padding-top:2px;">MFG Date: ${mfgDate}</td>
              <td></td>
            </tr>
            <tr>
              <td colspan="2" class="small-text" style="padding-top:2px;"><img src="https://barcode.tec-it.com/barcode.ashx?data=${mfgDate}" class="barcode" /><br/></td>
            </tr>
            <tr>
              <td class="small-text" style="padding-top:2px;">Qty: ${calculatedQuantity}</td>
              <td></td>
            </tr>
            <tr>
              <td colspan="2" class="small-text" style="padding-top:2px;">Desc: ${currentComponent.DESCRIPTION}</td>
            </tr>
          </table>
        </body>
      </html>
    `;

    try {
      await RNPrint.print({ html });
      // Navigasi kembali ke KittingDetails setelah cetak berhasil
      navigation.navigate('KittingDetails');
    } catch (error) {
      console.error('Printing Error:', error);
      Alert.alert('Error', 'Failed to print label. Please try again.');
    }
  };

  const handleSubmitBarcode = async () => {
    if (isInternalSNValid) {
      const qtyIssued = parseInt(qtyToIssue);
      if (qtyIssued <= calculatedQuantity) {
        if (qtyIssued <= qtyStock) {
          try {
            const badge_kitting = 'badge_data_here'; // Sesuaikan dengan data badge login
    
            const data = {
              job_order: jobOrder,
              part_number: currentComponent.COMPONENT,
              qty_issued: qtyIssued,
              kitting_badge: badge_kitting
            };
    
            const response = await axios.post('http://win-psfc.cei.com.sg:3000/api/material/kitting/scanned', data);
    
            if (response.status === 201) {
              // Kurangi qty_stock untuk internal SN yang dipilih
              await axios.post('http://win-psfc.cei.com.sg:3000/api/material/update_qty_stock', {
                internal_sn: internalSN,
                qty_stock: qtyIssued
              });
    
              Alert.alert('Success', 'Komponen Sukses Diambil');
              await handlePrint();
              handleNextComponent();
            } else {
              Alert.alert('Error', 'Failed to insert scanned data');
            }
          } catch (error) {
            console.error('Error submitting barcode:', error);
            Alert.alert('Error', 'Failed to insert scanned data');
          } finally {
            setModalVisible(false);
          }
        } else {
          Alert.alert('Error', 'Stock Tidak Cukup');
        }
      } else {
        Alert.alert('Error', 'Quantity yang diissue melebihi dari Total Request');
      }
    } else {
      Alert.alert('Error', 'Internal SN Tidak Sesuai');
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#00d163" />
      </View>
    );
  }

  if (components.length === 0) {
    return (
      <View style={styles.noData}>
        <Text>No components found</Text>
      </View>
    );
  }

  const currentComponent = components[currentIndex];
  console.log('Current Component:', currentComponent);

  const calculatedQuantity = currentComponent.QPA * qtyIssue;

  return (
    <View style={styles.container}>
      <Appbar.Header>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Image source={require('../assets/icon/left-arrow.png')} style={styles.backIcon} />
        </TouchableOpacity>
        <Appbar.Content title="Kitting Details" />
      </Appbar.Header>
      <Card style={styles.card}>
        <Card.Content>
          <Title>{currentComponent.COMPONENT}</Title>
          <Paragraph>Description: {currentComponent.DESCRIPTION}</Paragraph>
          <Paragraph>Total Request: {calculatedQuantity}</Paragraph>
          <Paragraph>Quantity Stock: {qtyStock !== null ? qtyStock : 'No Component'}</Paragraph>
          <Paragraph>Internal SN: {internalSN !== '' ? internalSN : 'No Component'}</Paragraph>
          <Paragraph>Department Code: {currentComponent.DEPARTMENT_CODE}</Paragraph>
          <Paragraph>Location: {location}</Paragraph>
        </Card.Content>
      </Card>
      <TextInput
        style={styles.barcodeInput}
        placeholder="Scan or enter barcode"
        value={barcodeInput}
        onChangeText={handleBarcodeInput}
        onSubmitEditing={() => setInternalSNInput('')}
        returnKeyType="done"
      />
      {isBarcodeValid && (
        <TextInput
          style={styles.barcodeInput}
          placeholder="Scan or enter Internal SN"
          value={internalSNInput}
          onChangeText={handleInternalSNInput}
          onSubmitEditing={handleSubmitBarcode}
          returnKeyType="done"
        />
      )}
      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Quantity to Issue</Text>
            <TextInput
              style={styles.qtyInput}
              value={qtyToIssue}
              onChangeText={(text) => setQtyToIssue(text)}
              keyboardType="numeric"
            />
            <TouchableOpacity
              style={styles.submitButton}
              onPress={handleSubmitBarcode}
            >
              <Text style={styles.submitButtonText}>Ambil Komponen</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  backButton: {
    marginLeft: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: {
    width: 24,
    height: 24,
  },
  card: {
    margin: 16,
  },
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noData: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 20,
  },
  barcodeInput: {
    height: 40,
    borderColor: 'gray',
    borderWidth: 1,
    margin: 16,
    paddingLeft: 8,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    width: 300,
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  qtyInput: {
    height: 40,
    borderColor: 'gray',
    borderWidth: 1,
    width: '100%',
    marginBottom: 20,
    paddingLeft: 8,
    textAlign: 'center',
  },
  submitButton: {
    padding: 10,
    backgroundColor: '#00d163',
    borderRadius: 5,
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
  },
});

export default KittingDetails;