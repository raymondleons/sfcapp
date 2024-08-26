import React, { useEffect, useState } from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity, ScrollView, StatusBar, ToastAndroid, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BottomNavbar from '../components/BottomNavbar'; // Sesuaikan path dengan lokasi BottomNavbar Anda

const Profile = () => {
  const navigation = useNavigation();
  const [userData, setUserData] = useState({
    user_name: 'No Data',
    badge: '',
    email: 'no.data@aem.com.sg',
    company: 'PT Surya Teknologi Batam',
  });

  const getInitials = (name) => {
    const nameParts = name.split(' ');
    const initials = nameParts[0][0] + (nameParts.length > 1 ? nameParts[nameParts.length - 1][0] : '');
    return initials.toUpperCase();
  };

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const data = await AsyncStorage.getItem('user_data');
        if (data) {
          const parsedData = JSON.parse(data);
          setUserData({
            ...parsedData,
            email: parsedData.email || generateEmail(parsedData.user_name),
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

  const handleMenuPress = () => {
    ToastAndroid.showWithGravityAndOffset(
      'Menu belum tersedia',
      ToastAndroid.SHORT,
      ToastAndroid.BOTTOM,
      0,
      200
    );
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
              // Hapus semua data di AsyncStorage
              await AsyncStorage.clear();

              // Hapus data lain yang terkait, seperti token, cookies, atau cache di sini.
              // Jika Anda menggunakan pustaka seperti `react-native-cookies`, Anda dapat memanggil fungsi seperti `clearAll()`.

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

  return (
    <>
      <StatusBar backgroundColor="#33da82" barStyle="light-content" />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Akun</Text>
        </View>
        <View style={styles.profileContainer}>
          <View style={styles.profileInfo}>
            <View style={styles.profileImageWrapper}>
              <View style={styles.initialsContainer}>
                <Text style={styles.initialsText}>{getInitials(userData.user_name)}</Text>
              </View>
            </View>
            <View style={styles.profileTextContainer}>
              <Text style={styles.profileName}>{userData.user_name}</Text>
              <Text style={styles.profileEmail}>{userData.email}</Text>
              <Text style={styles.profileBadge}>Store Area</Text>
            </View>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Umum</Text>

        <View style={styles.settingsSection}>
          <TouchableOpacity style={styles.sectionItem} onPress={handleMenuPress}>
            <Image source={require('../assets/icon/settings.png')} style={styles.icon} />
            <View style={styles.sectionTextWrapper}>
              <Text style={styles.sectionText}>Pengaturan</Text>
              <Text style={styles.sectionSubText}>Dapatkan pengaturan yang anda butuhkan disini</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.sectionItem} onPress={handleMenuPress}>
            <Image source={require('../assets/icon/security.png')} style={styles.icon} />
            <View style={styles.sectionTextWrapper}>
              <Text style={styles.sectionText}>Pengaturan Keamanan</Text>
              <Text style={styles.sectionSubText}>Lihat dan atur pengaturan keamanan</Text>
            </View>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Bantuan</Text>

        <View style={styles.settingsSection}>
          <TouchableOpacity style={styles.sectionItem} onPress={handleMenuPress}>
            <Image source={require('../assets/icon/question.png')} style={styles.icon} />
            <View style={styles.sectionTextWrapper}>
              <Text style={styles.sectionText}>Pusat Bantuan</Text>
              <Text style={styles.sectionSubText}>Dapatkan bantuan yang diperlukan</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.sectionItem} onPress={handleMenuPress}>
            <Image source={require('../assets/icon/cs.png')} style={styles.icon} />
            <View style={styles.sectionTextWrapper}>
              <Text style={styles.sectionText}>Hubungi Kami</Text>
              <Text style={styles.sectionSubText}>Dapatkan bantuan langsung dari Tim Ahli kami</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.sectionItem} onPress={handleMenuPress}>
            <Image source={require('../assets/icon/dont-know.png')} style={styles.icon} />
            <View style={styles.sectionTextWrapper}>
              <Text style={styles.sectionText}>Kasih Masukan</Text>
              <Text style={styles.sectionSubText}>Lihat dan atur lokasi favoritmu</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Tambahkan tulisan Version di atas tombol Logout */}
        <Text style={styles.versionText}>Version 1.0.0</Text>

        {/* Tombol Logout */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutButtonText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>
      <BottomNavbar /> 
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#f5f5f5',
    paddingBottom: 100, // Tambahan padding bawah agar konten tidak tertutup BottomNavbar
    padding: 15,
  },
  header: {
    paddingVertical: 10,
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'left',
  },
  profileContainer: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 10,
    marginBottom: 20,
  },
  profileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileImageWrapper: {
    marginRight: 15,
  },
  initialsContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#00d163',
    justifyContent: 'center',
    alignItems: 'center',
  },
  initialsText: {
    fontSize: 24,
    color: '#fff',
    fontWeight: 'bold',
  },
  profileTextContainer: {
    flex: 1,
  },
  profileName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  profileEmail: {
    fontSize: 14,
    color: '#666',
  },
  profileBadge: {
    fontSize: 14,
    color: '#00d163',
    fontWeight: 'bold',
    marginTop: 5,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  settingsSection: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    marginBottom: 20,
  },
  sectionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  icon: {
    width: 24,
    height: 24,
    marginRight: 15,
    tintColor: '#888',
  },
  sectionTextWrapper: {
    flex: 1,
  },
  sectionText: {
    fontSize: 16,
    color: '#333',
  },
  sectionSubText: {
    fontSize: 14,
    color: '#888',
  },
  versionText: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    marginBottom: 20,
  },
  logoutButton: {
    backgroundColor: '#ff4d4d',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 25,
    alignItems: 'center',
    marginTop: 10,
  },
  logoutButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default Profile;
