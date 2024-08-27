import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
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

const Stack = createStackNavigator();

function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Splash"
        screenOptions={{
          headerShown: false,
          animationEnabled: false,  // Menonaktifkan animasi transisi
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
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default App;
