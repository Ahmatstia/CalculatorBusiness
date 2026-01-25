// src/navigation/AppNavigator.tsx
import React, { useState, createContext, useContext } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Dimensions,
  Animated,
  StyleSheet,
  ScrollView,
} from "react-native";
import {
  NavigationContainer,
  useNavigation,
  NavigationProp,
} from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

// Import screens
import HomeScreen from "../screens/HomeScreen";
import AddProductScreen from "../screens/AddProductScreen";
import ReportsScreen from "../screens/ReportsScreen";
import ModalCalculatorScreen from "../screens/ModalCalculatorScreen";
import AddSaleScreen from "../screens/AddSaleScreen";
import ProductDetailScreen from "../screens/ProductDetailScreen";
import ProductsScreen from "../screens/ProductsScreen";

import { tw } from "../utils/twConfig";
import { shadowStyles } from "../utils/twConfig";

// Definisikan tipe untuk Stack Navigator
export type RootStackParamList = {
  Home: undefined;
  AddProduct: undefined;
  Reports: undefined;
  Calculator: undefined;
  Products: undefined;
  Sales: undefined;
  Notifications: undefined;
  AddSale: undefined;
  ProductDetail: { productId: string };
  ProductsScreen: undefined;
};

const Stack = createStackNavigator<RootStackParamList>();
const { width } = Dimensions.get("window");

// Definisikan tipe untuk context sidebar
type SidebarContextType = {
  isOpen: boolean;
  openSidebar: () => void;
  closeSidebar: () => void;
};

// Create context untuk sidebar state
const SidebarContext = createContext<SidebarContextType>({
  isOpen: false,
  openSidebar: () => {},
  closeSidebar: () => {},
});

// Custom hook untuk menggunakan sidebar context
const useSidebar = () => useContext(SidebarContext);

// Sidebar Component
interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

function Sidebar({ isOpen, onClose }: SidebarProps) {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const translateX = React.useRef(new Animated.Value(-width)).current;

  React.useEffect(() => {
    if (isOpen) {
      Animated.timing(translateX, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(translateX, {
        toValue: -width,
        duration: 250,
        useNativeDriver: true,
      }).start();
    }
  }, [isOpen]);

  type MenuItemType = {
    name: string;
    icon: string;
    screen: keyof RootStackParamList;
    color: string;
  };

  const menuItems: MenuItemType[] = [
    {
      name: "Dashboard",
      icon: "home",
      screen: "Home",
      color: "primary-600",
    },
    {
      name: "Tambah Produk",
      icon: "plus-circle",
      screen: "AddProduct",
      color: "emerald-600",
    },
    {
      name: "Produk Saya",
      icon: "package-variant",
      screen: "Products",
      color: "blue-600",
    },
    {
      name: "Penjualan",
      icon: "cart",
      screen: "Sales",
      color: "green-600",
    },
    {
      name: "Laporan",
      icon: "chart-bar",
      screen: "Reports",
      color: "violet-600",
    },
    {
      name: "Kalkulator",
      icon: "calculator",
      screen: "Calculator",
      color: "amber-600",
    },
  ];

  const settingsItems: MenuItemType[] = [
    {
      name: "Pengaturan",
      icon: "cog",
      color: "gray-600",
      screen: "Home",
    },
    {
      name: "Bantuan",
      icon: "help-circle",
      color: "gray-600",
      screen: "Home",
    },
  ];

  const handleNavigation = (screen: keyof RootStackParamList) => {
    // Type assertion untuk memastikan TypeScript tahu tipe yang tepat
    switch (screen) {
      case "Home":
        navigation.navigate("Home");
        break;
      case "AddProduct":
        navigation.navigate("AddProduct");
        break;
      case "Reports":
        navigation.navigate("Reports");
        break;
      case "Calculator":
        navigation.navigate("Calculator");
        break;
      case "Products":
        navigation.navigate("Products");
        break;
      case "Sales":
        navigation.navigate("Sales");
        break;
      case "Notifications":
        navigation.navigate("Notifications");
        break;
      case "AddSale":
        navigation.navigate("AddSale");
        break;
      case "ProductDetail":
        // Untuk ProductDetail perlu params, tapi di sidebar tidak ada
        navigation.navigate("Home");
        break;
      default:
        navigation.navigate("Home");
    }
    onClose();
  };

  return (
    <>
      {isOpen && (
        <TouchableOpacity
          style={[StyleSheet.absoluteFill, tw`bg-black/40 z-40`]}
          activeOpacity={1}
          onPress={onClose}
        />
      )}

      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            width: width * 0.75,
            transform: [{ translateX }],
            zIndex: 50,
          },
        ]}
      >
        <View style={[tw`flex-1 bg-white`, shadowStyles.medium]}>
          {/* Sidebar Header */}
          <View style={[tw`px-5 pt-12 pb-6`, tw`bg-primary-500`]}>
            <View style={tw`flex-row items-center justify-between mb-4`}>
              <View style={tw`flex-row items-center`}>
                <View
                  style={tw`w-10 h-10 bg-white rounded-xl items-center justify-center`}
                >
                  <Icon
                    name="hand-heart"
                    size={20}
                    color={tw.color("primary-500")}
                  />
                </View>
                <View style={tw`ml-3`}>
                  <Text style={tw`text-lg font-bold text-white`}>
                    Rachel's Hand
                  </Text>
                  <Text style={tw`text-xs text-primary-100`}>
                    Business Suite
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={onClose}
                style={tw`w-8 h-8 rounded-full bg-white/20 justify-center items-center`}
              >
                <Icon name="close" size={18} color="white" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Menu Items */}
          <ScrollView
            style={tw`flex-1`}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={tw`pb-4`}
          >
            <View style={tw`px-4 mt-4`}>
              <Text
                style={tw`text-xs font-medium text-gray-400 uppercase tracking-wider mb-3`}
              >
                Menu Utama
              </Text>
              {menuItems.map((item, index) => {
                const colorValue = tw.color(item.color);
                const bgColor = colorValue ? colorValue + "10" : "#f3f4f6";

                return (
                  <TouchableOpacity
                    key={index}
                    style={tw`flex-row items-center p-3 rounded-lg mb-1`}
                    onPress={() => handleNavigation(item.screen)}
                    activeOpacity={0.7}
                  >
                    <View
                      style={[
                        tw`w-8 h-8 rounded-lg justify-center items-center mr-3`,
                        { backgroundColor: bgColor },
                      ]}
                    >
                      <Icon name={item.icon} size={18} color={colorValue} />
                    </View>
                    <Text style={tw`text-sm text-gray-700 font-medium flex-1`}>
                      {item.name}
                    </Text>
                    <Icon
                      name="chevron-right"
                      size={16}
                      color={tw.color("gray-400")}
                    />
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Settings Section */}
            <View style={tw`px-4 mt-4`}>
              <Text
                style={tw`text-xs font-medium text-gray-400 uppercase tracking-wider mb-3`}
              >
                Lainnya
              </Text>
              {settingsItems.map((item, index) => {
                const colorValue = tw.color(item.color);
                const bgColor = colorValue ? colorValue + "10" : "#f3f4f6";

                return (
                  <TouchableOpacity
                    key={index}
                    style={tw`flex-row items-center p-3 rounded-lg mb-1`}
                    onPress={() => handleNavigation(item.screen)}
                    activeOpacity={0.7}
                  >
                    <View
                      style={[
                        tw`w-8 h-8 rounded-lg justify-center items-center mr-3`,
                        { backgroundColor: bgColor },
                      ]}
                    >
                      <Icon name={item.icon} size={18} color={colorValue} />
                    </View>
                    <Text style={tw`text-sm text-gray-700 font-medium flex-1`}>
                      {item.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Footer */}
            <View style={tw`px-4 mt-6 pt-4 border-t border-gray-100`}>
              <Text style={tw`text-xs text-gray-400`}>Rachel's Hand v1.0</Text>
              <Text style={tw`text-xs text-gray-400 mt-1`}>
                © {new Date().getFullYear()} • Made for entrepreneurs
              </Text>
            </View>
          </ScrollView>
        </View>
      </Animated.View>
    </>
  );
}

// Header Component dengan Context
interface CustomHeaderProps {
  title: string;
}

function CustomHeader({ title }: CustomHeaderProps) {
  const { openSidebar } = useSidebar();
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();

  const handleNotifications = () => {
    navigation.navigate("Notifications");
  };

  return (
    <View
      style={[
        tw`flex-row items-center justify-between px-5 pt-12 pb-4 bg-white border-b border-gray-100`,
        { zIndex: 10 },
      ]}
    >
      <TouchableOpacity
        onPress={openSidebar}
        style={tw`w-10 h-10 rounded-full bg-gray-100 justify-center items-center`}
      >
        <Icon name="menu" size={20} color={tw.color("gray-600")} />
      </TouchableOpacity>

      <View style={tw`flex-1 items-center`}>
        <Text style={tw`text-base font-semibold text-gray-900`}>{title}</Text>
      </View>

      <TouchableOpacity
        style={tw`w-10 h-10 rounded-full bg-gray-100 justify-center items-center`}
        onPress={handleNotifications}
      >
        <Icon name="bell-outline" size={18} color={tw.color("gray-600")} />
      </TouchableOpacity>
    </View>
  );
}

// Placeholder for missing screens
interface PlaceholderScreenProps {
  route: {
    name: string;
  };
  navigation: any;
}

function PlaceholderScreen({ route, navigation }: PlaceholderScreenProps) {
  const handleGoBack = () => {
    navigation.goBack();
  };

  return (
    <View style={tw`flex-1 justify-center items-center p-6 bg-white`}>
      <View
        style={tw`w-16 h-16 rounded-full bg-gray-100 items-center justify-center mb-4`}
      >
        <Icon
          name="alert-circle-outline"
          size={32}
          color={tw.color("gray-400")}
        />
      </View>
      <Text style={tw`text-lg font-semibold text-gray-800 mb-2`}>
        {route.name} Screen
      </Text>
      <Text style={tw`text-sm text-gray-500 text-center mb-6`}>
        Screen ini akan segera hadir
      </Text>
      <TouchableOpacity
        onPress={handleGoBack}
        style={[tw`px-6 py-3 rounded-xl`, tw`bg-primary-500`]}
      >
        <Text style={tw`text-white font-semibold`}>Kembali</Text>
      </TouchableOpacity>
    </View>
  );
}

// Helper function untuk header title
function getHeaderTitle(routeName: string): string {
  switch (routeName) {
    case "Home":
      return "Dashboard";
    case "AddProduct":
      return "Tambah Produk";
    case "Reports":
      return "Laporan";
    case "Calculator":
      return "Kalkulator";
    case "Products":
      return "Produk Saya";
    case "Sales":
      return "Penjualan";
    case "AddSale":
      return "Rekam Penjualan";
    case "ProductDetail":
      return "Detail Produk";
    case "Notifications":
      return "Notifikasi";
    default:
      return "Rachel's Hand";
  }
}

// Main Container dengan Sidebar
function MainContainer() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const sidebarContextValue = {
    isOpen: sidebarOpen,
    openSidebar: () => setSidebarOpen(true),
    closeSidebar: () => setSidebarOpen(false),
  };

  return (
    <SidebarContext.Provider value={sidebarContextValue}>
      <View style={StyleSheet.absoluteFill}>
        <Stack.Navigator
          initialRouteName="Home"
          screenOptions={({ route }) => ({
            header: () => <CustomHeader title={getHeaderTitle(route.name)} />,
            cardStyle: {
              backgroundColor: "#ffffff",
            },
            headerStyle: {
              elevation: 0,
              shadowOpacity: 0,
            },
          })}
        >
          <Stack.Screen
            name="Home"
            component={HomeScreen}
            options={{ headerShown: true }}
          />
          <Stack.Screen
            name="AddProduct"
            component={AddProductScreen}
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="Reports"
            component={ReportsScreen}
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="Calculator"
            component={ModalCalculatorScreen}
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="AddSale"
            component={AddSaleScreen}
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="Products"
            component={ProductsScreen}
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="ProductDetail"
            component={ProductDetailScreen}
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen name="Sales" component={PlaceholderScreen} />
          <Stack.Screen name="Notifications" component={PlaceholderScreen} />
        </Stack.Navigator>

        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      </View>
    </SidebarContext.Provider>
  );
}

// Main App Navigator
export default function AppNavigator() {
  return (
    <NavigationContainer>
      <MainContainer />
    </NavigationContainer>
  );
}
