import React, { useEffect, useState } from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity, ScrollView, StatusBar, Alert, ToastAndroid } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BottomNavBar from '../components/BottomNavbar';

const Profile = () => {
  const navigation = useNavigation();
  const [userData, setUserData] = useState({
    user_name: '',
    badge: '',
    email: '',
    company: 'PT Surya Teknologi Batam',
  });

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const data = await AsyncStorage.getItem('user_data');
        if (data) {
          const parsedData = JSON.parse(data);
          const email = generateEmail(parsedData.user_name);
          setUserData({
            user_name: parsedData.user_name,
            badge: parsedData.badge,
            email: email,
            company: parsedData.company || 'PT Surya Teknologi Batam',
          });
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
      }
    };

    fetchUserData();
  }, []);

  const generateEmail = (fullName) => {
    if (!fullName) return 'default@aem.com.sg';
    const nameParts = fullName.split(' ');
    const firstName = nameParts[0].toLowerCase();
    const lastName = nameParts[nameParts.length - 1].toLowerCase();
    return `${firstName}.${lastName}@aem.com.sg`;
  };

  const handleLogout = async () => {
    try {
      Alert.alert(
        'Logout',
        'Are you sure you want to logout?',
        [
          {
            text: 'Cancel',
            style: 'cancel',
          },
          {
            text: 'Logout',
            onPress: async () => {
              await AsyncStorage.clear();
              ToastAndroid.showWithGravityAndOffset(
                'Logout Success!',
                ToastAndroid.LONG,
                ToastAndroid.BOTTOM,
                0,
                200
              );
              navigation.replace('Login');
            },
            style: 'destructive',
          },
        ],
        { cancelable: false }
      );
    } catch (error) {
      console.error('Error during logout:', error);
      Alert.alert('Error', 'Failed to log out. Please try again.');
    }
  };

  const handleEditPress = () => {
    ToastAndroid.showWithGravityAndOffset(
      'Fitur belum tersedia',
      ToastAndroid.SHORT,
      ToastAndroid.BOTTOM,
      0,
      200
    );
  };

  return (
    <>
      <StatusBar backgroundColor="#00d163" barStyle="light-content" />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.profileHeader}>
          <View style={styles.profileInfo}>
            <View style={styles.profileImageWrapper}>
              <Image
                source={{ uri: 'https://example.com/profile-pic.jpg' }}
                style={styles.profileImage}
              />
            </View>
            <View style={styles.profileDetails}>
              <Text style={styles.name}>{userData.user_name}</Text>
              <Text style={styles.email}>{userData.email}</Text>
              <Text style={styles.company}>{userData.company}</Text>
            </View>
            <TouchableOpacity onPress={handleEditPress}>
              <Image source={require('../assets/icon/edit.png')} style={styles.editIcon} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.profileSection}>
          <Text style={styles.sectionTitle}>Pengaturan Akun</Text>
          <TouchableOpacity style={styles.sectionItem}>
            <View style={styles.sectionIcon}>
              <Image source={require('../assets/icon/question.png')} style={styles.icon} />
            </View>
            <View style={styles.sectionContent}>
              <Text style={styles.sectionText}>Pusat Bantuan</Text>
              <Text style={styles.sectionSubText}>Cek riwayat & aktivitas aktif</Text>
            </View>
            <Image source={require('../assets/icon/arrow.png')} style={styles.arrowIcon} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.sectionItem}>
            <View style={styles.sectionIcon}>
              <Image source={require('../assets/icon/subscription.png')} style={styles.icon} />
            </View>
            <View style={styles.sectionContent}>
              <Text style={styles.sectionText}>Langgananku</Text>
              <View style={styles.newBadge}>
                <Text style={styles.newBadgeText}>Baru</Text>
              </View>
            </View>
            <Image source={require('../assets/icon/arrow.png')} style={styles.arrowIcon} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutButtonText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>
      <BottomNavBar />
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#f9f9f9',
    paddingVertical: 20,
    paddingBottom: 80,
  },
  profileHeader: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 20,
    marginHorizontal: 15,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  profileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileImageWrapper: {
    marginRight: 15,
  },
  profileImage: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#e0e0e0',
  },
  profileDetails: {
    flex: 1,
  },
  name: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  email: {
    fontSize: 14,
    color: '#888',
  },
  company: {
    fontSize: 14,
    color: '#666',
  },
  editIcon: {
    width: 24,
    height: 24,
    tintColor: '#888',
  },
  profileSection: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 15,
    marginHorizontal: 15,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 15,
  },
  sectionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  sectionIcon: {
    marginRight: 15,
  },
  icon: {
    width: 34,
    height: 34,
    tintColor: '#888',
  },
  sectionContent: {
    flex: 1,
  },
  sectionText: {
    fontSize: 16,
    color: '#333',
  },
  sectionSubText: {
    fontSize: 14,
    color: '#999',
  },
  newBadge: {
    backgroundColor: '#00d163',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  newBadgeText: {
    color: '#fff',
    fontSize: 12,
  },
  arrowIcon: {
    width: 16,
    height: 16,
    tintColor: '#ccc',
  },
  logoutButton: {
    backgroundColor: '#ff4d4d',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 25,
    alignItems: 'center',
    marginTop: 20,
    marginHorizontal: 15,
  },
  logoutButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default Profile;
