import React, { useState, useEffect } from 'react';
import { View, TextInput, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Image, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';

const SearchMaterialScreen = () => {
  const [internalSN, setInternalSN] = useState('');
  const [material, setMaterial] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const navigation = useNavigation(); // Hook untuk navigasi

  useEffect(() => {
    if (internalSN.length > 0) {
      handleSearch();
    } else {
      setMaterial(null); // Clear the result when the input is empty
    }
  }, [internalSN]);

  const handleSearch = async () => {
    setLoading(true);
    setError('');
    setMaterial(null);

    try {
      const response = await fetch(`http://win-psfc.cei.com.sg:3000/api/material/internal_sn/${internalSN}`);
      if (response.status === 200) {
        const data = await response.json();
        setMaterial(data.material);
        if (!data.material) {
          setError('Material tidak ditemukan');
        }
      } else {
        setError('Material tidak ditemukan');
      }
    } catch (error) {
      setError('Terjadi kesalahan saat mengambil data');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.backgroundContainer}>
        <View style={styles.searchContainer}>
          <TouchableOpacity onPress={() => navigation.navigate('Dashboard')} style={styles.backIconContainer}>
            <Image source={require('../assets/icon/left-arrow.png')} style={styles.icon} />
          </TouchableOpacity>
          <TextInput
            style={styles.input}
            placeholder="Enter Internal Number Here ..."
            value={internalSN}
            onChangeText={setInternalSN}
            placeholderTextColor="#888"
          />
          <TouchableOpacity style={styles.qrIconContainer}>
            <Image source={require('../assets/icon/qr-code.png')} style={styles.icon} />
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#00d163" style={{ marginTop: 20 }} />
      ) : (
        <>
          {error && !material ? (
            <View style={styles.noDataContainer}>
              <Image source={require('../assets/icon/wrong.png')} style={styles.noDataImage} />
              <Text style={styles.noDataText}>No Data</Text>
            </View>
          ) : (
            material && (
              <View style={styles.resultContainer}>
                <Text style={styles.resultText}>
                  <Text style={styles.resultLabel}>Part ID: </Text>
                  <Text style={styles.boldText}>{material.part_id}</Text>
                </Text>
                <Text style={styles.resultText}>
                  <Text style={styles.resultLabel}>Part Desc: </Text>
                  <Text style={styles.boldText}>{material.part_desc}</Text>
                </Text>
                <Text style={styles.resultText}>
                  <Text style={styles.resultLabel}>Qty Stock: </Text>
                  <Text style={styles.boldText}>{material.qty_stock}</Text>
                </Text>
              </View>
            )
          )}
        </>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#f4f4f4',
    alignItems: 'center',
    paddingBottom: 40,
  },
  backgroundContainer: {
    backgroundColor: '#00d163',
    width: '100%',
    padding: 20,
    alignItems: 'center',
    borderBottomLeftRadius: 25, 
    borderBottomRightRadius: 25,
  },
  searchContainer: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: 25,
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 10,
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 5,
  },
  backIconContainer: {
    marginRight: 10,
  },
  icon: {
    width: 24,
    height: 24,
  },
  input: {
    flex: 1,
    height: 40,
    fontSize: 16,
    color: '#333',
  },
  qrIconContainer: {
    marginLeft: 10,
  },
  resultContainer: {
    marginTop: 20,
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 10,
    borderColor: '#ddd',
    borderWidth: 1,
    width: '90%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 5,
  },
  resultText: {
    fontSize: 18,
    marginBottom: 10,
    color: '#333',
  },
  resultLabel: {
    color: '#666',
    fontSize: 16,
  },
  boldText: {
    fontWeight: 'bold',
    color: '#000',
  },
  errorText: {
    color: 'red',
    fontSize: 16,
    marginTop: 20,
    textAlign: 'center',
  },
  noDataContainer: {
    alignItems: 'center',
    marginTop: 250,
  },
  noDataImage: {
    width: 100,
    height: 100,
    marginBottom: 10,
  },
  noDataText: {
    fontSize: 18,
    color: '#333',
    fontWeight: 'bold',
  },
});

export default SearchMaterialScreen;
