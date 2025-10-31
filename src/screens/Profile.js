import React, { useEffect, useState } from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity, ScrollView, StatusBar, ToastAndroid, Alert, PermissionsAndroid } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import RNFS from 'react-native-fs'; // Impor pustaka react-native-fs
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

  // Fungsi untuk meminta izin penyimpanan
  const requestStoragePermission = async () => {
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
        {
          title: 'Storage Permission',
          message: 'This app needs access to your storage to download updates.',
          buttonNeutral: 'Ask Me Later',
          buttonNegative: 'Cancel',
          buttonPositive: 'OK',
        }
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch (err) {
      console.warn(err);
      return false;
    }
  };

  // Fungsi untuk memeriksa pembaruan versi dan mengunduh APK
  const handleCheckUpdate = async () => {
    const currentVersion = "1.0.0"; // Versi aplikasi saat ini
    const versionCheckUrl = 'http://10.64.3.1/repo/version.json'; // URL ke version.json

    try {
      const response = await fetch(versionCheckUrl);
      if (!response.ok) {
        throw new Error('Failed to fetch version information');
      }

      const data = await response.json();
      const latestVersion = data.latest_version;
      const downloadUrl = data.download_url;
      const apkFilePath = `${RNFS.DownloadDirectoryPath}/app-release.apk`; // Path tempat menyimpan APK

      if (latestVersion !== currentVersion) {
        const permissionGranted = await requestStoragePermission();
        if (!permissionGranted) {
          Alert.alert('Permission Denied', 'Storage permission is required to download updates.');
          return;
        }

        // Unduh file APK
        RNFS.downloadFile({
          fromUrl: downloadUrl,
          toFile: apkFilePath,
        }).promise
          .then(() => {
            Alert.alert(
              'Download Complete',
              'The update has been downloaded. Please install it manually from your downloads folder.'
            );
          })
          .catch((error) => {
            console.error('Download failed:', error);
            Alert.alert('Error', 'Failed to download update. Please try again later.');
          });
      } else {
        // Jika tidak ada pembaruan, tampilkan ToastAndroid
        ToastAndroid.showWithGravityAndOffset(
          'Latest Version',
          ToastAndroid.SHORT,
          ToastAndroid.BOTTOM,
          0,
          200
        );
      }
    } catch (error) {
      console.error('Error checking for updates:', error);
      Alert.alert('Error', 'Failed to check for updates. Please try again later.');
    }
  };

  return (
    <>
      <StatusBar backgroundColor="#00d163" barStyle="light-content" />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Account</Text>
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

        <Text style={styles.sectionTitle}>General</Text>

        <View style={styles.settingsSection}>
          <TouchableOpacity style={styles.sectionItem} onPress={handleMenuPress}>
            <Image source={require('../assets/icon/settings.png')} style={styles.icon} />
            <View style={styles.sectionTextWrapper}>
              <Text style={styles.sectionText}>Settings</Text>
              <Text style={styles.sectionSubText}>Get the settings you need here</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.sectionItem} onPress={handleMenuPress}>
            <Image source={require('../assets/icon/security.png')} style={styles.icon} />
            <View style={styles.sectionTextWrapper}>
              <Text style={styles.sectionText}>Security Settings</Text>
              <Text style={styles.sectionSubText}>View and set security settings</Text>
            </View>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Help</Text>

        <View style={styles.settingsSection}>
          <TouchableOpacity style={styles.sectionItem} onPress={handleMenuPress}>
            <Image source={require('../assets/icon/question.png')} style={styles.icon} />
            <View style={styles.sectionTextWrapper}>
              <Text style={styles.sectionText}>Help Centre</Text>
              <Text style={styles.sectionSubText}>Get the help you need here.</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.sectionItem} onPress={handleMenuPress}>
            <Image source={require('../assets/icon/cs.png')} style={styles.icon} />
            <View style={styles.sectionTextWrapper}>
              <Text style={styles.sectionText}>Contact us</Text>
              <Text style={styles.sectionSubText}>Get direct help from our Team of Experts</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.sectionItem} onPress={handleMenuPress}>
            <Image source={require('../assets/icon/dont-know.png')} style={styles.icon} />
            <View style={styles.sectionTextWrapper}>
              <Text style={styles.sectionText}>Give Feedback</Text>
              <Text style={styles.sectionSubText}>View and set your favorite locations</Text>
            </View>
          </TouchableOpacity>

          {/* Menu Check Update Version */}
          <TouchableOpacity style={styles.sectionItem} onPress={handleCheckUpdate}>
            <Image source={require('../assets/icon/update.png')} style={styles.icon} />
            <View style={styles.sectionTextWrapper}>
              <Text style={styles.sectionText}>Check Update Version</Text>
              <Text style={styles.sectionSubText}>Check if a new update is available</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Tambahkan tulisan Version di atas tombol Logout */}
        <Text style={styles.versionText}>Version 1.1.4</Text>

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
    paddingBottom: 100,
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
