import React, { useState } from 'react';
import { View, TouchableOpacity, Image, Text, StyleSheet, Alert } from 'react-native'; // Import Alert dari react-native
import Dashboard from '../screens/Dashboard';

const BottomNavBar = ({ navigation }) => {
  const [isDashboard, setIsDashboard] = useState(true);

  const handleProfilPress = () => {
    Alert.alert('Menu belum tersedia'); // Tampilkan alert ketika icon Profil ditekan
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.navItem}
        onPress={() => {
          navigation.navigate('Dashboard');
          setIsDashboard(true);
        }}
      >
        <Image
          source={isDashboard ? require('../assets/icon/home_active.png') : require('../assets/icon/home_inactive.png')}
          style={styles.icon}
        />
        <Text style={[styles.text, isDashboard ? { color: '#000', fontWeight: 'bold' } : null]}>Home</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.navItem}
        onPress={handleProfilPress} // Menggunakan fungsi handleProfilPress
      >
        <Image
          source={require('../assets/icon/user.png')}
          style={styles.icon}
        />
        <Text style={styles.text}>Profil</Text>
      </TouchableOpacity>

      {/* Add more TouchableOpacity for additional navigation items */}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#ccc',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  navItem: {
    alignItems: 'center',
  },
  icon: {
    width: 24,
    height: 24,
    marginBottom: 5,
  },
  text: {
    fontSize: 12,
    color: '#555',
  },
});

export default BottomNavBar;
