import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, FlatList, ActivityIndicator, Alert, TouchableOpacity, StatusBar, Text } from 'react-native';
import { Card, Title, Paragraph } from 'react-native-paper';
import axios from 'axios';
import CustomHeader from '../components/CustomHeader'; // Sesuaikan dengan path yang benar
import { useNavigation } from '@react-navigation/native';

const KittingList = () => {
  const [materials, setMaterials] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isEndReached, setIsEndReached] = useState(false);
  const navigation = useNavigation();

  const fetchQPAData = useCallback(async (jobOrder) => {
    try {
      const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/bom/${jobOrder}`);
      const qpaData = response.data;

      // Sum the QPA values
      const totalParts = qpaData.reduce((sum, item) => sum + (parseFloat(item.QPA) || 0), 0);

      return totalParts;
    } catch (error) {
      console.error('Error fetching QPA data:', error);
      return 0;
    }
  }, []);

  const fetchAlreadyScanned = useCallback(async (jobOrder) => {
    try {
      const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material-kitting-scanned/${jobOrder}`);
      const scannedData = response.data;

      // Count the number of scanned items
      const alreadyScanned = scannedData.length;

      return alreadyScanned;
    } catch (error) {
      console.error('Error fetching scanned data:', error);
      return 0;
    }
  }, []);

  const fetchTotalEntries = useCallback(async (jobOrder) => {
    try {
      const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material-kitting-scanned/count/${jobOrder}`);
      const { count } = response.data;

      return count || 0;
    } catch (error) {
      console.error('Error fetching total entries:', error);
      return 0;
    }
  }, []);

  const fetchData = useCallback(async () => {
    if (isLoading || isEndReached) return;

    console.log('Fetching data...');
    setIsLoading(true);
    try {
      const response = await axios.get(`http://win-psfc.cei.com.sg:3000/api/material-kitting/`);
      const newMaterials = response.data;

      if (newMaterials.length > 0) {
        const materialsWithData = await Promise.all(
          newMaterials.map(async (item) => {
            const totalParts = await fetchQPAData(item.job_order);
            const alreadyScanned = await fetchAlreadyScanned(item.job_order);
            const totalEntries = await fetchTotalEntries(item.job_order);
            return { ...item, totalParts, alreadyScanned, totalEntries };
          })
        );

        setMaterials((prevMaterials) => {
          // Filter out any duplicate items
          const filteredMaterials = materialsWithData.filter(
            (newItem) => !prevMaterials.some((prevItem) => prevItem.job_order === newItem.job_order)
          );
          return [...prevMaterials, ...filteredMaterials];
        });
      } else {
        console.log('No more materials to load.');
        setIsEndReached(true);
      }
    } catch (error) {
      console.error('Error fetching materials:', error);
      Alert.alert('Error', 'Failed to fetch materials. Please try again.');
    } finally {
      setIsLoading(false);
      console.log('Loading finished.');
    }
  }, [isLoading, isEndReached, fetchQPAData, fetchAlreadyScanned, fetchTotalEntries]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000); // Update data every 30 seconds

    return () => clearInterval(interval); // Cleanup on component unmount
  }, [fetchData]);

  const renderFooter = () => {
    if (isLoading) {
      return (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color="#00d163" />
        </View>
      );
    }

    if (isEndReached) {
      return (
        <View style={styles.footer}>
          <Text>That's all for now!</Text>
        </View>
      );
    }

    return null;
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity onPress={() => navigation.navigate('KittingDetails', { jobOrder: item.job_order })}>
      <Card style={styles.card}>
        <Card.Content>
          <Title>{item.job_order}</Title>
          <Paragraph>Total Parts: {item.totalParts}</Paragraph>
          <Paragraph>Already Scanned: {item.alreadyScanned}</Paragraph>
          <Paragraph>Total Entries: {item.totalEntries}</Paragraph>
          <Paragraph>Status: {item.status_kitting}</Paragraph>
        </Card.Content>
      </Card>
    </TouchableOpacity>
  );

  return (
    <>
      <StatusBar backgroundColor="#00d163" barStyle="light-content" />
      <CustomHeader title="Kitting List" />
      <FlatList
        data={materials}
        renderItem={renderItem}
        keyExtractor={(item, index) => index.toString()}
        onEndReached={() => {
          if (!isLoading && !isEndReached) {
            fetchData();
          }
        }}
        onEndReachedThreshold={0.1}
        ListFooterComponent={renderFooter}
        contentContainerStyle={styles.scrollView}
      />
      {materials.length === 0 && !isLoading && (
        <View style={styles.noData}>
          <Text>No materials found</Text>
        </View>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  scrollView: {
    padding: 16,
    backgroundColor: '#f5f5f5',
  },
  card: {
    marginBottom: 10,
  },
  loader: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
  },
  footer: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
  },
  noData: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 20,
  },
});

export default KittingList;
