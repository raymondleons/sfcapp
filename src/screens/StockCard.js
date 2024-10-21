import React, { useState, useEffect, useRef } from 'react';
import { View, Text, Image, StyleSheet, ScrollView, TextInput, TouchableOpacity, StatusBar, ToastAndroid, ActivityIndicator } from 'react-native';
import axios from 'axios';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const StockCard = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchType, setSearchType] = useState('internal_sn');
  const [stockCards, setStockCards] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [badge, setBadge] = useState(null);
  const navigation = useNavigation();

  const searchInputRef = useRef(null);

  useEffect(() => {
    const fetchBadge = async () => {
      const userData = await AsyncStorage.getItem('user_data');
      if (userData) {
        const { badge } = JSON.parse(userData);
        setBadge(badge);
      }
    };

    fetchBadge();

    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, []);

  // Reset searchQuery and stockCards when changing the search type
  useEffect(() => {
    setSearchQuery('');
    setStockCards([]);
  }, [searchType]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (searchQuery) {
        fetchData();
      } else {
        setStockCards([]);
      }
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const endpoint = searchType === 'internal_sn' ? `stock-card/internal_sn/${searchQuery}` : `stock-card/part_number/${searchQuery}`;
      const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material/${endpoint}`, {
        headers: {
          'Authorization': 'Bearer token',
          'Content-Type': 'application/json',
        },
      });
      const data = response.data;
      if (data.stockCards && data.stockCards.length > 0) {
        setStockCards(data.stockCards);
      } else {
        setStockCards([]);
        ToastAndroid.show('No stock cards found', ToastAndroid.SHORT);
      }
    } catch (error) {
      console.error('Error fetching stock card:', error);
      ToastAndroid.show('Failed to fetch stock card. Please try again.', ToastAndroid.SHORT);
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toISOString().slice(0, 10);
  };

  return (
    <>
      <StatusBar backgroundColor="#00d163" barStyle="light-content" />
      <View style={styles.headerContainer}>
        <TouchableOpacity onPress={() => navigation.navigate('Dashboard')} style={styles.backButton}>
          <Image source={require('../assets/icon/back.png')} style={styles.backIcon} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Stock Card</Text>
      </View>
      <View style={styles.container}>
        <View style={styles.buttonGroup}>
          <TouchableOpacity
            style={[styles.searchTypeButton, searchType === 'internal_sn' ? styles.activeButton : styles.inactiveButton]}
            onPress={() => setSearchType('internal_sn')}
          >
            <Text style={styles.buttonText}>Internal SN</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.searchTypeButton, searchType === 'part_number' ? styles.activeButton : styles.inactiveButton]}
            onPress={() => setSearchType('part_number')}
          >
            <Text style={styles.buttonText}>Part Number</Text>
          </TouchableOpacity>
        </View>

        <TextInput
          ref={searchInputRef}
          style={styles.input}
          placeholder={`Enter ${searchType === 'internal_sn' ? 'Internal SN' : 'Part Number'}`}
          value={searchQuery}
          onChangeText={(text) => setSearchQuery(text.toUpperCase())}
          placeholderTextColor="#666"
          autoFocus={true}
        />
      </View>
      {isLoading ? (
        <ActivityIndicator size="large" color="#00d163" style={styles.loader} />
      ) : (
        <ScrollView style={styles.scrollView}>
          {searchQuery === '' ? (
            <View style={styles.notFoundContainer}>
              <Image source={require('../assets/icon/searching.png')} style={styles.notFoundImage} />
              <Text style={styles.noResultText}>What are you looking for?</Text>
            </View>
          ) : stockCards.length > 0 ? (
            <View style={styles.tableContainer}>
              <View style={styles.tableHeader}>
                {['Date', 'Part ID', 'Qty Issue', 'Qty Record', 'Qty Balance', 'Internal SN', 'Job Order', 'Badge'].map((header, index) => (
                  <Text key={index} style={styles.tableHeaderText}>{header}</Text>
                ))}
              </View>
              {stockCards.map((material, index) => (
                <View key={index} style={[styles.tableRow, index % 2 === 0 && styles.evenRow]}>
                  <Text style={styles.tableCell}>{formatDate(material.date)}</Text>
                  <Text style={styles.tableCell}>{material.part_number}</Text>
                  <Text style={styles.tableCell}>{material.qty_issue}</Text>
                  <Text style={styles.tableCell}>{material.qty_record}</Text>
                  <Text style={styles.tableCell}>{material.qty_balance}</Text>
                  <Text style={styles.tableCell}>{material.internal_sn}</Text>
                  <Text style={styles.tableCell}>{material.job_order}</Text>
                  <Text style={styles.tableCell}>{material.badge}</Text>
                </View>
              ))}
            </View>
          ) : (
            !isLoading && (
              <View style={styles.notFoundContainer}>
                <Image source={require('../assets/icon/notfound.png')} style={styles.notFoundImage} />
                <Text style={styles.noResultText}>Stock card not found</Text>
              </View>
            )
          )}
        </ScrollView>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#00d163',
  },
  backButton: {
    marginRight: 8,
  },
  backIcon: {
    width: 24,
    height: 24,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  container: {
    padding: 16,
  },
  buttonGroup: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  searchTypeButton: {
    flex: 1,
    padding: 10,
    borderRadius: 5,
    marginHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeButton: {
    backgroundColor: '#00d163',
  },
  inactiveButton: {
    backgroundColor: '#ccc',
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  input: {
    height: 40,
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 16,
    marginBottom: 16,
    backgroundColor: '#fff',
    color: '#333',
    fontSize: 16,
  },
  scrollView: {
    flex: 1,
  },
  tableContainer: {
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    overflow: 'hidden',
    marginHorizontal: 8,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#00d163',
    paddingVertical: 10,
  },
  tableHeaderText: {
    flex: 1,
    textAlign: 'center',
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
    paddingHorizontal: 4,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 8,
    paddingHorizontal: 4,
    backgroundColor: '#f9f9f9',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  evenRow: {
    backgroundColor: '#e6f2ed',
  },
  tableCell: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    color: '#333',
    paddingHorizontal: 4,
  },
  notFoundContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 50,
  },
  notFoundImage: {
    width: 150,
    height: 150,
    marginBottom: 20,
  },
  loader: {
    marginTop: 20,
  },
});

export default StockCard;
