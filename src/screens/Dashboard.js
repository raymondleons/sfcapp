import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, Image, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BottomNavBar from '../components/BottomNavbar';
import Kitting from '../screens/Kitting';

const Dashboard = () => {
  const navigation = useNavigation();
  const [userName, setUserName] = useState('');
  const [badge, setBadge] = useState('');

  useEffect(() => {
    const fetchUserData = async () => {
      const userData = await AsyncStorage.getItem('user_data');
      if (userData) {
        const { user_name, badge } = JSON.parse(userData);
        setUserName(user_name);
        setBadge(badge);
      }
    };

    fetchUserData();
  }, []);

  const getCurrentDate = () => {
    const date = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    return date.toLocaleDateString('en-US', options);
  };

  const currentDate = getCurrentDate();

  const handleLogout = async () => {
    await AsyncStorage.clear();
    navigation.navigate('Login');
  };

  const handleReceivingPress = () => {
    navigation.navigate('Receiving');
  };

  const handleTransferPress = () => {
    navigation.navigate('TransferToStore');
  };

  const handleKitting = () => {
    navigation.navigate('Kitting');
  };

  return (
    <View style={styles.container}>
      <View style={styles.leftContainer}>
        <Text style={styles.dateText}>{currentDate}</Text>
        <Text style={styles.greetingText}>Hi, {userName}</Text>
      </View>
      <View style={styles.centerContainer}>
        <View style={styles.boxRow}>
          <TouchableOpacity onPress={handleReceivingPress} style={styles.boxContainer}>
            <Image source={require('../assets/icon/receiving.png')} style={styles.boxIcon} />
            <Text style={styles.boxText}>Receiving</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleTransferPress} style={styles.boxContainer}>
            <Image source={require('../assets/icon/transfer.png')} style={styles.boxIcon} />
            <Text style={styles.boxText}>Transfer to Store</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.boxRow}>
                <TouchableOpacity onPress={handleKitting} style={styles.boxContainer}>
                    <Image source={require('../assets/icon/kitting.png')} style={styles.boxIcon} />
                    <Text style={styles.boxText}>Kitting</Text>
                </TouchableOpacity>
          <View style={[styles.boxContainer, styles.inactiveBox]}>
            <Image source={require('../assets/icon/preparation.png')} style={styles.boxIcon} />
            <Text style={[styles.boxText, styles.inactiveText]}>Preparation</Text>
          </View>
        </View>
      </View>
      <TouchableOpacity onPress={handleLogout} style={styles.rightContainer}>
        <Image source={require('../assets/icon/logout.png')} style={styles.logoutIcon} />
      </TouchableOpacity>
      <BottomNavBar navigation={navigation} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  leftContainer: {
    alignItems: 'center',
  },
  centerContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  rightContainer: {
    position: 'absolute',
    top: 20,
    right: 20,
  },
  dateText: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  greetingText: {
    fontSize: 18,
    marginBottom: 20,
  },
  logoutIcon: {
    width: 30,
    height: 30,
    resizeMode: 'contain',
  },
  boxRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  boxContainer: {
    backgroundColor: '#fff',
    width: 120,
    height: 120,
    marginLeft: 20,
    marginRight: 20,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  inactiveBox: {
    backgroundColor: '#f3f4f6',
    opacity: 0.5,
  },
  boxIcon: {
    width: 60,
    height: 60,
    resizeMode: 'contain',
  },
  boxText: {
    marginTop: 10,
    fontSize: 16,
    color: '#6b7280',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  inactiveText: {
    color: '#cbd5e1',
  },
});

export default Dashboard;
