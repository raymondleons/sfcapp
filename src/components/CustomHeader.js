// components/CustomHeader.js
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { useNavigation } from '@react-navigation/native';

const CustomHeader = ({ title }) => {
  const navigation = useNavigation();

  return (
    <View style={styles.headerContainer}>
      <TouchableOpacity onPress={() => navigation.navigate('Dashboard')}>
        <Image source={require('../assets/icon/back.png')} style={styles.backIcon} />
      </TouchableOpacity>
      <Text style={styles.headerText}>{title}</Text>
      <View style={styles.rightComponent} />
    </View>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#00d163',
    height: 56,
    paddingHorizontal: 16,
  },
  backIcon: {
    width: 24,
    height: 24,
  },
  headerText: {
    flex: 1,
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  rightComponent: {
    width: 24,
    height: 24,
  },
});

export default CustomHeader;
