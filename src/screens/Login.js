import React, { useState, useRef, useEffect } from 'react';
import { 
  StyleSheet, SafeAreaView, View, Image, Text, ToastAndroid, StatusBar, 
  TextInput, ActivityIndicator 
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { useNavigation } from '@react-navigation/native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const Login = () => {
  const navigation = useNavigation();
  const [form, setForm] = useState({ badge: '' });
  const [isLoading, setIsLoading] = useState(false);
  const badgeInputRef = useRef(null);

  useEffect(() => {
    // Fokus input saat screen dibuka
    if (badgeInputRef.current) {
      badgeInputRef.current.focus();
    }

    // Cek session login di AsyncStorage
    const checkLoginStatus = async () => {
      try {
        const userDataString = await AsyncStorage.getItem('user_data');
        if (userDataString) {
          const userData = JSON.parse(userDataString);
          if (userData.token) {
            navigation.navigate('Dashboard', userData);
          }
        }
      } catch (error) {
        console.log('Error checking login status:', error);
      }
    };
    checkLoginStatus();
  }, []);

  const handleSignIn = async () => {
    if (form.badge.length < 5) {
      ToastAndroid.show('Badge invalid', ToastAndroid.SHORT);
      setForm({ badge: '' });
      return;
    }

    setIsLoading(true);

    try {
      const response = await axios.post('http://win-psfc.cei.com.sg:3000/api/login', { badge: form.badge });

      if (response.data.token) {
        const { token, user_name, area_affected, admin, badge } = response.data;
        ToastAndroid.showWithGravityAndOffset(
          'Login Success!',
          ToastAndroid.LONG,
          ToastAndroid.BOTTOM,
          0,
          200
        );

        // Simpan data user di AsyncStorage untuk session
        await AsyncStorage.setItem('user_data', JSON.stringify({ token, user_name, area_affected, admin, badge: badge.toString() }));

        // Navigasi ke Dashboard dengan data user
        navigation.navigate('Dashboard', { user_name, area_affected, admin, badge });
      } else {
        ToastAndroid.show('Badge invalid', ToastAndroid.SHORT);
        setForm({ badge: '' });
      }
    } catch (error) {
      console.error('Error:', error);
      ToastAndroid.show('Badge not match, please try again', ToastAndroid.SHORT);
    } finally {
      setIsLoading(false);
    }
  };

  // Otomatis login saat badge sudah 5 digit
  useEffect(() => {
    if (form.badge.length >= 5) {
      handleSignIn();
    }
  }, [form.badge]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#E8F4ED' }}>
      <StatusBar backgroundColor="#00d163" barStyle="light-content" />
      <View style={styles.container}>
        <KeyboardAwareScrollView>
          <View style={styles.header}>
            <Image
              alt="App Logo"
              resizeMode="contain"
              style={styles.headerImg}
              source={require('../assets/images/aem_logo.png')}
            />
            <Text style={styles.title}>
              Sign in to <Text style={{ color: '#00d163' }}>SFC App</Text>
            </Text>
            <Text style={styles.subtitle}>Application for Soft Floor Control (SFC)</Text>
          </View>

          <View style={styles.form}>
            <View style={styles.input}>
              <Text style={styles.inputLabel}>Badge</Text>
              <TextInput
                ref={badgeInputRef}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="numeric"
                onChangeText={badge => setForm({ ...form, badge })}
                placeholder="Please scan your badge..."
                placeholderTextColor="#6b7280"
                style={styles.inputControl}
                value={form.badge}
                showSoftInputOnFocus={false}
                onFocus={() => badgeInputRef.current.focus()}
              />
            </View>

            {isLoading && <ActivityIndicator size="large" color="#00d163" style={styles.loader} />}
          </View>

          <Text style={styles.footerText}>Powered by CEI_PTST</Text>
        </KeyboardAwareScrollView>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 24,
    paddingHorizontal: 0,
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
  },
  title: {
    fontSize: 31,
    fontWeight: '700',
    color: '#1D2A32',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 15,
    fontWeight: '500',
    color: '#929292',
  },
  header: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 36,
  },
  headerImg: {
    width: 80,
    height: 80,
    alignSelf: 'center',
    marginBottom: 36,
  },
  form: {
    marginBottom: 24,
    paddingHorizontal: 24,
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
  },
  input: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 17,
    fontWeight: '600',
    color: '#222',
    marginBottom: 8,
  },
  inputControl: {
    height: 50,
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    borderRadius: 12,
    fontSize: 15,
    fontWeight: '500',
    color: '#222',
    borderWidth: 1,
    borderColor: '#C9D3DB',
    borderStyle: 'solid',
  },
  footerText: {
    textAlign: 'center',
    marginTop: 20,
    fontSize: 16,
    color: '#929292',
  },
  loader: {
    marginTop: 20,
  },
});

export default Login;
