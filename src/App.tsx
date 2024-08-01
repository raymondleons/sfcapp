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

const Stack = createStackNavigator();

function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Splash" screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="Login" component={Login} />
        <Stack.Screen name="Dashboard" component={Dashboard} />
        <Stack.Screen name="Receiving" component={Receiving} />
        <Stack.Screen name="AddNew" component={AddNew} />
        <Stack.Screen name="TransferToStore" component={TransferToStore} />
        <Stack.Screen name="Kitting" component={Kitting} />
        <Stack.Screen name="KittingDetails" component={KittingDetails} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default App;
