import React, { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import AsyncStorage from '@react-native-async-storage/async-storage'; // Pastikan impor ini
import Login from './screens/Login';
import SplashScreen from './components/SplashScreen';
import Dashboard from './screens/Dashboard';
import Receiving from './screens/Receiving';
import AddNew from './screens/AddNew';
import TransferToStore from './screens/TransferToStore';
import Kitting from './screens/Kitting';
import KittingDetails from './screens/KittingDetails';
import SearchScreen from './screens/SearchScreen';
import VideoWebViewScreen from './screens/VideoWebViewScreen';
import Profile from './screens/Profile';
import MaterialShortageScreen from './screens/MaterialShortage';
import TransferToIQC from './screens/TransferToIQC';
import ReceivingToIQC from './screens/ReceivingToIQC';
import StockReplenishment from './screens/StockReplenishment';
import StockCard from './screens/StockCard';
import Shortage from './screens/Shortage';
import MasterData from './screens/MasterData';
import MaterialChemical from './screens/MaterialChemical';
import ReceivingMaterialChemical from './screens/ReceivingMaterialChemical';
import RequestMaterial from './screens/RequestMaterial';

const Stack = createStackNavigator();

function App() {
  const [initialRoute, setInitialRoute] = useState('Splash');

  useEffect(() => {
    const checkAuthToken = async () => {
      try {
        const userData = await AsyncStorage.getItem('user_data');
        if (userData) {
          setInitialRoute('Dashboard'); // Arahkan ke Dashboard jika token ditemukan
        } else {
          setInitialRoute('Login'); // Arahkan ke Login jika token tidak ada
        }
      } catch (error) {
        console.error('Error checking auth token:', error);
        setInitialRoute('Login');
      }
    };

    checkAuthToken();
  }, []);

  if (initialRoute === 'Splash') {
    // Sambil menunggu penentuan initialRoute, Anda dapat menampilkan layar splash
    return <SplashScreen />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName={initialRoute}
        screenOptions={{
          headerShown: false,
          animationEnabled: false,
        }}
      >
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="Login" component={Login} />
        <Stack.Screen name="Dashboard" component={Dashboard} />
        <Stack.Screen name="Receiving" component={Receiving} />
        <Stack.Screen name="AddNew" component={AddNew} />
        <Stack.Screen name="TransferToStore" component={TransferToStore} />
        <Stack.Screen name="Kitting" component={Kitting} />
        <Stack.Screen name="KittingDetails" component={KittingDetails} />
        <Stack.Screen name="SearchScreen" component={SearchScreen} />
        <Stack.Screen name="VideoWebViewScreen" component={VideoWebViewScreen} />
        <Stack.Screen name="Profile" component={Profile} />
        <Stack.Screen name="MaterialShortageScreen" component={MaterialShortageScreen} />
        <Stack.Screen name="TransferToIQC" component={TransferToIQC} />
        <Stack.Screen name="ReceivingToIQC" component={ReceivingToIQC} />
        <Stack.Screen name="StockReplenishment" component={StockReplenishment} />
        <Stack.Screen name="StockCard" component={StockCard} />
        <Stack.Screen name="Shortage" component={Shortage} />
        <Stack.Screen name="MasterData" component={MasterData} />
        <Stack.Screen name="MaterialChemical" component={MaterialChemical} />
        <Stack.Screen name="ReceivingMaterialChemical" component={ReceivingMaterialChemical} />
        <Stack.Screen name="RequestMaterial" component={RequestMaterial} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default App;
