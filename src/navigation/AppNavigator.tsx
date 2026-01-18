import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

// Import screens
import HomeScreen from "../screens/HomeScreen";
import AddProductScreen from "../screens/AddProductScreen";
import ReportsScreen from "../screens/ReportsScreen";
import LearnScreen from "../screens/LearnScreen";
import ModalCalculatorScreen from "../screens/ModalCalculatorScreen";

// Create navigators
const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

// Main Bottom Tab Navigator
function MainTabs() {
  return (
    <Tab.Navigator
      initialRouteName="HomeTab"
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: string = "help-circle";

          if (route.name === "HomeTab") {
            iconName = focused ? "home" : "home-outline";
          } else if (route.name === "AddProductTab") {
            iconName = focused ? "plus-circle" : "plus-circle-outline";
          } else if (route.name === "ReportsTab") {
            iconName = focused ? "chart-bar" : "chart-box-outline";
          } else if (route.name === "LearnTab") {
            iconName = focused ? "book" : "book-outline";
          } else if (route.name === "CalculatorTab") {
            iconName = focused ? "calculator" : "calculator-variant-outline";
          }

          return <Icon name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: "#7B61FF",
        tabBarInactiveTintColor: "gray",
        headerShown: false,
        tabBarStyle: {
          backgroundColor: "white",
          borderTopWidth: 1,
          borderTopColor: "#f0f0f0",
          paddingBottom: 5,
          height: 60,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          marginBottom: 5,
        },
      })}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeScreen}
        options={{ title: "Dashboard" }}
      />
      <Tab.Screen
        name="AddProductTab"
        component={AddProductScreen}
        options={{ title: "Tambah Produk" }}
      />
      <Tab.Screen
        name="ReportsTab"
        component={ReportsScreen}
        options={{ title: "Laporan" }}
      />
      <Tab.Screen
        name="LearnTab"
        component={LearnScreen}
        options={{ title: "Belajar" }}
      />
      <Tab.Screen
        name="CalculatorTab"
        component={ModalCalculatorScreen}
        options={{ title: "Kalkulator" }}
      />
    </Tab.Navigator>
  );
}

// Main Stack Navigator
function MainStack() {
  return (
    <Stack.Navigator
      initialRouteName="MainTabs"
      screenOptions={{
        headerStyle: {
          backgroundColor: "#7B61FF",
        },
        headerTintColor: "white",
        headerTitleStyle: {
          fontWeight: "bold",
        },
        headerBackTitleVisible: false,
      }}
    >
      {/* Main Tabs */}
      <Stack.Screen
        name="MainTabs"
        component={MainTabs}
        options={{ headerShown: false }}
      />

      {/* Modal Calculator - Screen Terpisah (untuk navigasi dari AddProductScreen) */}
      <Stack.Screen
        name="ModalCalculator"
        component={ModalCalculatorScreen}
        options={{
          title: "Kalkulator Modal",
          headerStyle: {
            backgroundColor: "white",
          },
          headerTintColor: "#7B61FF",
        }}
      />
    </Stack.Navigator>
  );
}

// Main App Navigator
export default function AppNavigator() {
  return (
    <NavigationContainer>
      <MainStack />
    </NavigationContainer>
  );
}
