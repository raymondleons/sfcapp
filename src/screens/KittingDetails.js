import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ActivityIndicator, Alert, Button, Text, Image, TouchableOpacity, TextInput } from 'react-native';
import { Card, Title, Paragraph, Appbar } from 'react-native-paper';
import axios from 'axios';
import { useNavigation, useRoute } from '@react-navigation/native';
import RNPrint from 'react-native-print'; // Import modul RNPrint

const KittingDetails = () => {
  const [components, setComponents] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [qtyIssue, setQtyIssue] = useState(1); // Default to 1 to avoid multiplication issues
  const [qtyStock, setQtyStock] = useState(null);
  const [location, setLocation] = useState(null);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [isBarcodeValid, setIsBarcodeValid] = useState(false);
  const route = useRoute();
  const navigation = useNavigation();
  const { jobOrder } = route.params;

  const checkPartNumberExists = async (partNumber) => {
    try {
      const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material-kitting-scanned/check/${jobOrder}/${partNumber}`);
      return response.data.exists;
    } catch (error) {
      console.error('Error checking part number:', error);
      return false;
    }
  };

  const fetchComponents = async () => {
    setIsLoading(true);
    try {
      // Fetch BOM data
      const responseBom = await axios.get(`http://win-psfc.cei.com.sg:3000/api/bom/${jobOrder}`);
      console.log('API Response BOM:', responseBom.data);

      // Filter out components that have already been scanned
      const filteredComponents = await Promise.all(
        responseBom.data.map(async component => {
          const exists = await checkPartNumberExists(component.COMPONENT);
          return exists ? null : component;
        })
      ).then(components => components.filter(component => component !== null));
      
      setComponents(filteredComponents);

      // Fetch material kitting data
      const responseMaterialKitting = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material-kitting`);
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
      const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material-master?part_number=${partNumber}`);
      console.log('API Response Material Master:', response.data);
      if (response.data.length > 0) {
        setQtyStock(response.data[0].qty_stock);
        setLocation(response.data[0].location);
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

  useEffect(() => {
    fetchComponents();
  }, [jobOrder]);

  useEffect(() => {
    if (components.length > 0 && components[currentIndex]) {
      fetchMaterialMasterData(components[currentIndex].COMPONENT);
    }
  }, [components, currentIndex]);

  const handleNextComponent = () => {
    if (currentIndex < components.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      Alert.alert('Info', 'All components have been processed.');
    }
    setBarcodeInput(''); // Reset barcode input for next component
    setIsBarcodeValid(false); // Reset barcode validation
  };

  const handleBarcodeInput = (input) => {
    setBarcodeInput(input);
    if (input === currentComponent.COMPONENT) {
      setIsBarcodeValid(true);
    } else {
      setIsBarcodeValid(false);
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
              <td class="small-text" style="padding-top:2px;">PO: ${currentComponent.COMPONENT}</td>
              <td></td>
            </tr>
            <tr>
              <td colspan="2" class="small-text" style="padding-top:2px;"><img src="https://barcode.tec-it.com/barcode.ashx?data=${currentComponent.COMPONENT}" class="barcode" /><br/></td>
            </tr>
            <tr>
              <td class="small-text" style="padding-top:2px;">RT: ${currentComponent.COMPONENT}</td>
              <td></td>
            </tr>
            <tr>
              <td colspan="2" class="small-text" style="padding-top:2px;"><img src="https://barcode.tec-it.com/barcode.ashx?data=${currentComponent.COMPONENT}" class="barcode" /><br/></td>
            </tr>
            <tr>
              <td class="small-text" style="padding-top:2px;">MFG Date: ${currentComponent.COMPONENT}</td>
              <td></td>
            </tr>
            <tr>
              <td colspan="2" class="small-text" style="padding-top:2px;"><img src="https://barcode.tec-it.com/barcode.ashx?data=${currentComponent.COMPONENT}" class="barcode" /><br/></td>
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
    } catch (error) {
      console.error('Printing Error:', error);
      Alert.alert('Error', 'Failed to print label. Please try again.');
    }
  };

  const handleSubmitBarcode = async () => {
    if (isBarcodeValid) {
      try {
        const data = {
          job_order: jobOrder,
          part_number: currentComponent.COMPONENT,
          qty_issued: calculatedQuantity,
          kitting_badge: 'badge_data_here' // Ganti dengan data badge sebenarnya
        };

        const response = await axios.post('http://win-psfc.cei.com.sg:3000/api/material-kitting-scanned', data);

        if (response.status === 201) {
          Alert.alert('Success', 'Komponen Sukses Diambil');
          await handlePrint(); // Call handlePrint after success
          handleNextComponent();
        } else {
          Alert.alert('Error', 'Failed to insert scanned data');
        }
      } catch (error) {
        console.error('Error submitting barcode:', error);
        Alert.alert('Error', 'Failed to insert scanned data');
      }
    } else {
      Alert.alert('Error', 'Barcode Tidak Sesuai');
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

  // Calculate the quantity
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
          <Paragraph>Quantity Request: {calculatedQuantity}</Paragraph>
          <Paragraph>Quantity Stock: {qtyStock !== null ? qtyStock : 'No Component'}</Paragraph>
          <Paragraph>QPA: {currentComponent.QPA}</Paragraph>
          <Paragraph>Department Code: {currentComponent.DEPARTMENT_CODE}</Paragraph>
          <Paragraph>Location: {location !== null ? location : 'Location Not Found'}</Paragraph>
        </Card.Content>
      </Card>
      <TextInput
        style={styles.barcodeInput}
        placeholder="Scan or enter barcode"
        value={barcodeInput}
        onChangeText={handleBarcodeInput}
        onSubmitEditing={handleSubmitBarcode}
        returnKeyType="done"
      />
      <Button title="Ambil Komponen" onPress={handleSubmitBarcode} disabled={!isBarcodeValid} />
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
});

export default KittingDetails;
