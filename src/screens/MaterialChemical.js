import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StatusBar, Image } from 'react-native';
import { useNavigation } from '@react-navigation/native';

const MaterialChemical = () => {
  const navigation = useNavigation();

  return (
    <>
      <StatusBar backgroundColor="#00d163" barStyle="light-content" />

      {/* Navbar */}
      <View style={styles.navbar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Image source={require('../assets/icon/back.png')} style={styles.backIcon} />
        </TouchableOpacity>
        <Text style={styles.navbarTitle}>Material Chemical</Text>
      </View>

      {/* Container */}
      <View style={styles.container}>
        {/* Instruction Text */}
        <Text style={styles.instructionText}>
          Please select a button below as per your need:
        </Text>

        {/* Button Input Material */}
        <TouchableOpacity
          style={[styles.button, styles.buttonPrimary]}
          onPress={() => navigation.navigate('ReceivingMaterialChemical')} // Navigate to "InputMaterial"
        >
          <Text style={styles.buttonText}>Input Material</Text>
        </TouchableOpacity>

        {/* Button Request Material */}
        <TouchableOpacity
          style={[styles.button, styles.buttonSecondary]}
          onPress={() => navigation.navigate('RequestMaterial')} // Navigate to "RequestMaterial"
        >
          <Text style={styles.buttonText}>Request Material</Text>
        </TouchableOpacity>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  navbar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#00d163',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 5,
  },
  backButton: {
    marginRight: 10,
  },
  backIcon: {
    width: 24,
    height: 24,
  },
  navbarTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
  },
  container: {
    flex: 1,
    backgroundColor: '#f9f9f9',
    padding: 20,
  },
  instructionText: {
    fontSize: 16,
    marginBottom: 30,
    color: '#555',
    textAlign: 'center',
    fontWeight: '500',
  },
  button: {
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  buttonPrimary: {
    backgroundColor: '#00d163',
  },
  buttonSecondary: {
    backgroundColor: '#00d163',
  },
  buttonText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
  },
});

export default MaterialChemical;
