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
import { NavigationContainer, useNavigation } from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { LinearGradient } from "expo-linear-gradient";

// Import screens
import HomeScreen from "../screens/HomeScreen";
import AddProductScreen from "../screens/AddProductScreen";
import ReportsScreen from "../screens/ReportsScreen";
import ModalCalculatorScreen from "../screens/ModalCalculatorScreen";
import { tw } from "../utils/twConfig";
import { shadowStyles } from "../utils/twConfig";

// Definisikan tipe untuk Stack Navigator
type RootStackParamList = {
  Home: undefined;
  AddProduct: undefined;
  Reports: undefined;
  Calculator: undefined;
  Products: undefined;
  Sales: undefined;
  Notifications: undefined;
};

const Stack = createStackNavigator<RootStackParamList>();
const { width, height } = Dimensions.get("window");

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

// Sidebar Component dengan properti yang terdefinisi
interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  navigation: any;
}

function Sidebar({ isOpen, onClose, navigation }: SidebarProps) {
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

  const menuItems = [
    {
      name: "Dashboard",
      icon: "home-outline",
      screen: "Home" as keyof RootStackParamList,
      color: "#ec4899",
    },
    {
      name: "Tambah Produk",
      icon: "tag-plus-outline",
      screen: "AddProduct" as keyof RootStackParamList,
      color: "#10b981",
    },
    {
      name: "Laporan",
      icon: "chart-bar",
      screen: "Reports" as keyof RootStackParamList,
      color: "#3b82f6",
    },
    {
      name: "Kalkulator",
      icon: "calculator-variant",
      screen: "Calculator" as keyof RootStackParamList,
      color: "#f59e0b",
    },
    {
      name: "Produk Saya",
      icon: "package-variant",
      screen: "Products" as keyof RootStackParamList,
      color: "#8b5cf6",
    },
    {
      name: "Penjualan",
      icon: "cart-outline",
      screen: "Sales" as keyof RootStackParamList,
      color: "#22c55e",
    },
    {
      name: "Kategori",
      icon: "folder-outline",
      screen: "Home" as keyof RootStackParamList,
      color: "#f97316",
    },
    {
      name: "Pelanggan",
      icon: "account-group-outline",
      screen: "Home" as keyof RootStackParamList,
      color: "#06b6d4",
    },
    {
      name: "Stok",
      icon: "warehouse",
      screen: "Home" as keyof RootStackParamList,
      color: "#8b5cf6",
    },
    {
      name: "Promo",
      icon: "tag-outline",
      screen: "Home" as keyof RootStackParamList,
      color: "#ec4899",
    },
  ];

  const bottomMenuItems = [
    {
      name: "Pengaturan",
      icon: "cog-outline",
      color: "#6b7280",
    },
    {
      name: "Bantuan",
      icon: "help-circle-outline",
      color: "#6b7280",
    },
    {
      name: "Keluar",
      icon: "logout",
      color: "#ef4444",
    },
  ];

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
            width: width * 0.8,
            transform: [{ translateX }],
            zIndex: 50,
          },
        ]}
      >
        <View style={[tw`flex-1 bg-white`, shadowStyles.hard]}>
          {/* Sidebar Header minimalis */}
          <View style={tw`px-4 pt-12 pb-3 border-b border-gray-100`}>
            <View style={tw`flex-row items-center justify-between mb-3`}>
              <View style={tw`flex-row items-center`}>
                <LinearGradient
                  colors={["#ec4899", "#db2777"]}
                  style={tw`w-10 h-10 rounded-full justify-center items-center`}
                >
                  <Icon name="store" size={20} color="white" />
                </LinearGradient>
                <View style={tw`ml-3`}>
                  <Text style={tw`text-base font-bold text-gray-900`}>
                    Rachel's Hand
                  </Text>
                  <Text style={tw`text-xs text-gray-500`}>Bisnis Kuliner</Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={onClose}
                style={tw`w-8 h-8 rounded-full bg-gray-100 justify-center items-center`}
              >
                <Icon name="close" size={18} color="#6b7280" />
              </TouchableOpacity>
            </View>

            {/* Badge sederhana */}
            <View style={tw`flex-row items-center`}>
              <Icon name="check-circle" size={14} color="#10b981" />
              <Text style={tw`text-xs text-gray-600 ml-1`}>
                Verified Business
              </Text>
            </View>
          </View>

          {/* Scrollable Content */}
          <ScrollView
            style={tw`flex-1`}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={tw`pb-4`}
          >
            {/* Stats Bar minimalis */}
            <View style={tw`mx-4 my-4 p-3 bg-gray-50 rounded-lg`}>
              <View style={tw`flex-row justify-between`}>
                <View style={tw`items-center`}>
                  <Text style={tw`text-sm font-semibold text-gray-900`}>4</Text>
                  <Text style={tw`text-xs text-gray-500 mt-0.5`}>Produk</Text>
                </View>
                <View style={tw`items-center`}>
                  <Text style={tw`text-sm font-semibold text-gray-900`}>
                    12
                  </Text>
                  <Text style={tw`text-xs text-gray-500 mt-0.5`}>
                    Penjualan
                  </Text>
                </View>
                <View style={tw`items-center`}>
                  <Text style={tw`text-sm font-semibold text-gray-900`}>
                    89
                  </Text>
                  <Text style={tw`text-xs text-gray-500 mt-0.5`}>Score</Text>
                </View>
              </View>
            </View>

            {/* Menu Items minimalis */}
            <View style={tw`px-3`}>
              <Text
                style={tw`text-xs font-medium text-gray-400 uppercase tracking-wider mb-3 px-2`}
              >
                Menu Utama
              </Text>
              {menuItems.map((item, index) => (
                <TouchableOpacity
                  key={index}
                  style={tw`flex-row items-center px-2 py-2.5 rounded-lg mb-1 active:bg-gray-50`}
                  onPress={() => {
                    navigation.navigate(item.screen);
                    onClose();
                  }}
                >
                  <View
                    style={[
                      tw`w-8 h-8 rounded-lg justify-center items-center mr-3`,
                      { backgroundColor: `${item.color}15` },
                    ]}
                  >
                    <Icon name={item.icon} size={18} color={item.color} />
                  </View>
                  <Text style={tw`text-sm text-gray-700 font-medium flex-1`}>
                    {item.name}
                  </Text>
                  <Icon name="chevron-right" size={16} color="#d1d5db" />
                </TouchableOpacity>
              ))}
            </View>

            {/* Divider */}
            <View style={tw`h-px bg-gray-100 mx-4 my-3`} />

            {/* Bottom Menu Items dalam ScrollView juga */}
            <View style={tw`px-3`}>
              {bottomMenuItems.map((item, index) => (
                <TouchableOpacity
                  key={index}
                  style={tw`flex-row items-center px-2 py-2.5 rounded-lg mb-1 active:bg-gray-50`}
                  onPress={onClose}
                >
                  <View
                    style={[
                      tw`w-8 h-8 rounded-lg justify-center items-center mr-3`,
                      { backgroundColor: `${item.color}15` },
                    ]}
                  >
                    <Icon name={item.icon} size={18} color={item.color} />
                  </View>
                  <Text
                    style={[
                      tw`text-sm font-medium flex-1`,
                      { color: item.color },
                    ]}
                  >
                    {item.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Footer */}
            <View style={tw`px-4 mt-4 pt-3 border-t border-gray-100`}>
              <Text style={tw`text-xs text-gray-400 text-center`}>
                Rachel's Hand v1.0 • Made with ❤️
              </Text>
            </View>
          </ScrollView>
        </View>
      </Animated.View>
    </>
  );
}

// Header Component dengan Context - Versi minimalis
interface CustomHeaderProps {
  title: string;
}

function CustomHeader({ title }: CustomHeaderProps) {
  const { openSidebar } = useContext(SidebarContext);
  const navigation = useNavigation<any>();

  const handleNotificationPress = () => {
    navigation.navigate("Notifications");
  };

  return (
    <View
      style={[
        tw`flex-row items-center justify-between px-4 pt-10 pb-3 bg-white border-b border-gray-100`,
        { zIndex: 10 },
      ]}
    >
      <TouchableOpacity
        style={tw`w-9 h-9 rounded-full bg-pink-50 justify-center items-center`}
        onPress={openSidebar}
      >
        <Icon name="menu" size={22} color="#ec4899" />
      </TouchableOpacity>

      <View style={tw`flex-1 items-center`}>
        <Text style={tw`text-base font-semibold text-gray-900`}>{title}</Text>
      </View>

      <TouchableOpacity
        style={tw`w-9 h-9 rounded-full bg-gray-100 justify-center items-center relative`}
        onPress={handleNotificationPress}
      >
        <Icon name="bell-outline" size={18} color="#6b7280" />
        <View
          style={tw`absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-red-500 justify-center items-center border border-white`}
        >
          <Text style={tw`text-[10px] font-bold text-white`}>3</Text>
        </View>
      </TouchableOpacity>
    </View>
  );
}

// Placeholder for missing screens
interface PlaceholderScreenProps {
  route: {
    name: string;
  };
}

function PlaceholderScreen({ route }: PlaceholderScreenProps) {
  return (
    <View style={tw`flex-1 justify-center items-center p-6 bg-gray-50`}>
      <Icon name="alert-circle-outline" size={48} color="#9ca3af" />
      <Text style={tw`text-lg font-semibold text-gray-800 mt-4 mb-2`}>
        {route.name} Screen
      </Text>
      <Text style={tw`text-sm text-gray-600 text-center leading-5`}>
        Screen ini belum diimplementasikan
      </Text>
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
    default:
      return "Rachel's Hand";
  }
}

// Main Container dengan Sidebar
function MainContainer() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigation = useNavigation<any>();

  const sidebarContextValue = {
    isOpen: sidebarOpen,
    openSidebar: () => setSidebarOpen(true),
    closeSidebar: () => setSidebarOpen(false),
  };

  return (
    <View style={StyleSheet.absoluteFill}>
      <SidebarContext.Provider value={sidebarContextValue}>
        <Stack.Navigator
          initialRouteName="Home"
          screenOptions={({ route }) => ({
            header: () => <CustomHeader title={getHeaderTitle(route.name)} />,
            cardStyle: {
              backgroundColor: "#f9fafb",
            },
            headerStyle: {
              elevation: 0,
              shadowOpacity: 0,
            },
          })}
        >
          <Stack.Screen name="Home" component={HomeScreen} />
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
              presentation: "modal",
            }}
          />
          <Stack.Screen
            name="Calculator"
            component={ModalCalculatorScreen}
            options={{
              presentation: "modal",
            }}
          />
          <Stack.Screen name="Products" component={PlaceholderScreen} />
          <Stack.Screen name="Sales" component={PlaceholderScreen} />
          <Stack.Screen name="Notifications" component={PlaceholderScreen} />
        </Stack.Navigator>

        <Sidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          navigation={navigation}
        />
      </SidebarContext.Provider>
    </View>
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
