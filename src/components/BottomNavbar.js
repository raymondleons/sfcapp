import React, { useState, useEffect } from 'react';
import { View, TouchableOpacity, Image, Text, StyleSheet, ToastAndroid, Animated } from 'react-native';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';

const BottomNavBar = () => {
  const [activeTab, setActiveTab] = useState('Home');
  const navigation = useNavigation();
  const route = useRoute();
  const [scaleValue] = useState(new Animated.Value(1));

  useFocusEffect(
    React.useCallback(() => {
      const currentRoute = route.name;

      if (currentRoute === 'Dashboard') {
        setActiveTab('Home');
      } else if (currentRoute === 'SearchScreen') {
        setActiveTab('Search');
      } else if (currentRoute === 'ProfileScreen') { // Assume there is a ProfileScreen
        setActiveTab('Profile');
      }
    }, [route])
  );

  const handleTabPress = (tabName, routeName) => {
    setActiveTab(tabName);
    navigation.navigate(routeName);

    // Animasi untuk skala ikon
    Animated.sequence([
      Animated.timing(scaleValue, { toValue: 1.1, duration: 150, useNativeDriver: true }),
      Animated.timing(scaleValue, { toValue: 1, duration: 150, useNativeDriver: true }),
    ]).start();
  };

  const handleProfilPress = () => {
    ToastAndroid.show('Menu belum tersedia', ToastAndroid.SHORT);
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.navItem}
        onPress={() => handleTabPress('Home', 'Dashboard')}
      >
        {activeTab === 'Home' && <View style={styles.activeIndicator} />}
        <Animated.Image
          source={activeTab === 'Home' ? require('../assets/icon/home_active.png') : require('../assets/icon/home_inactive.png')}
          style={[
            styles.icon,
            activeTab === 'Home' && styles.activeIcon,
            { transform: [{ scale: activeTab === 'Home' ? scaleValue : 1 }] },
          ]}
        />
        <Text style={[styles.text, activeTab === 'Home' && styles.activeText]}>Home</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.navItem}
        onPress={() => handleTabPress('Search', 'SearchScreen')}
      >
        {activeTab === 'Search' && <View style={styles.activeIndicator} />}
        <Animated.Image
          source={activeTab === 'Search' ? require('../assets/icon/search_active.png') : require('../assets/icon/search_inactive.png')}
          style={[
            styles.icon,
            activeTab === 'Search' && styles.activeIcon,
            { transform: [{ scale: activeTab === 'Search' ? scaleValue : 1 }] },
          ]}
        />
        <Text style={[styles.text, activeTab === 'Search' && styles.activeText]}>Search</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.navItem}
        onPress={handleProfilPress} // Menggunakan handleProfilPress untuk menampilkan Toast
      >
        {activeTab === 'Profile' && <View style={styles.activeIndicator} />}
        <Animated.Image
          source={activeTab === 'Profile' ? require('../assets/icon/profile_active.png') : require('../assets/icon/profile_inactive.png')}
          style={[
            styles.icon,
            activeTab === 'Profile' && styles.activeIcon,
            { transform: [{ scale: activeTab === 'Profile' ? scaleValue : 1 }] },
          ]}
        />
        <Text style={[styles.text, activeTab === 'Profile' && styles.activeText]}>Profile</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 70,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 8, // For Android shadow
  },
  navItem: {
    alignItems: 'center',
    flex: 1,
    position: 'relative',
  },
  icon: {
    width: 28,
    height: 28,
    marginBottom: 5,
    tintColor: '#aaa', // Default color for inactive state
  },
  activeIcon: {
    tintColor: '#00C853', // Active color
    shadowColor: '#00C853',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 8,
  },
  text: {
    fontSize: 12,
    color: '#aaa',
  },
  activeText: {
    color: '#000', // Black color for active state
    fontWeight: 'bold', // Bold text for active state
  },
  activeIndicator: {
    position: 'absolute',
    top: -10,
    width: '60%',
    height: 4,
    borderRadius: 2,
    backgroundColor: '#00C853', // Green color
    alignSelf: 'center',
    shadowColor: '#00C853',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
    elevation: 4,
  },
});

export default BottomNavBar;
