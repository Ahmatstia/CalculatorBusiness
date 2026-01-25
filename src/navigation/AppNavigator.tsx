import React, { useState } from "react";
import { NavigationContainer, useNavigation } from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";
import {
  View,
  StyleSheet,
  Text,
  TouchableOpacity,
  Dimensions,
  Animated,
} from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

// Import screens
import HomeScreen from "../screens/HomeScreen";
import AddProductScreen from "../screens/AddProductScreen";
import ReportsScreen from "../screens/ReportsScreen";
import ModalCalculatorScreen from "../screens/ModalCalculatorScreen";

const Stack = createStackNavigator();
const { width } = Dimensions.get("window");

// Sidebar Component
function Sidebar({ isOpen, onClose, navigation }: any) {
  const translateX = React.useRef(new Animated.Value(-width * 0.8)).current;

  React.useEffect(() => {
    if (isOpen) {
      Animated.timing(translateX, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(translateX, {
        toValue: -width * 0.8,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [isOpen]);

  const menuItems = [
    {
      name: "Dashboard",
      icon: "home",
      screen: "Home",
      color: "#7B61FF",
    },
    {
      name: "Tambah Produk",
      icon: "plus-circle",
      screen: "AddProduct",
      color: "#34C759",
    },
    {
      name: "Laporan",
      icon: "chart-box",
      screen: "Reports",
      color: "#FF9500",
    },
    {
      name: "Kalkulator",
      icon: "calculator",
      screen: "Calculator",
      color: "#5856D6",
    },
  ];

  return (
    <>
      {isOpen && (
        <TouchableOpacity
          style={styles.overlay}
          activeOpacity={1}
          onPress={onClose}
        />
      )}
      <Animated.View
        style={[styles.sidebarContainer, { transform: [{ translateX }] }]}
      >
        <View style={styles.sidebar}>
          {/* Sidebar Header */}
          <View style={styles.sidebarHeader}>
            <View style={styles.profileContainer}>
              <View style={styles.profileImage}>
                <Icon name="account-circle" size={60} color="#7B61FF" />
              </View>
              <Text style={styles.profileName}>Rachel's Hand</Text>
              <Text style={styles.profileEmail}>admin@rachelshand.com</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Icon name="close" size={24} color="#666" />
            </TouchableOpacity>
          </View>

          {/* Menu Items */}
          <View style={styles.menuContainer}>
            {menuItems.map((item, index) => (
              <TouchableOpacity
                key={index}
                style={styles.menuItem}
                onPress={() => {
                  navigation.navigate(item.screen);
                  onClose();
                }}
              >
                <View
                  style={[
                    styles.iconContainer,
                    { backgroundColor: `${item.color}15` },
                  ]}
                >
                  <Icon name={item.icon} size={24} color={item.color} />
                </View>
                <Text style={styles.menuText}>{item.name}</Text>
                <Icon name="chevron-right" size={20} color="#CCC" />
              </TouchableOpacity>
            ))}
          </View>

          {/* Bottom Menu */}
          <View style={styles.bottomMenu}>
            <TouchableOpacity style={styles.bottomMenuItem}>
              <Icon name="cog" size={20} color="#666" />
              <Text style={styles.bottomMenuText}>Settings</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.bottomMenuItem}>
              <Icon name="help-circle" size={20} color="#666" />
              <Text style={styles.bottomMenuText}>Help & Support</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.bottomMenuItem}>
              <Icon name="logout" size={20} color="#FF3B30" />
              <Text style={[styles.bottomMenuText, { color: "#FF3B30" }]}>
                Logout
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Animated.View>
    </>
  );
}

// Wrapper component untuk Sidebar dengan navigation context
function MainStackWithSidebar() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigation = useNavigation();

  return (
    <>
      <Stack.Navigator
        initialRouteName="Home"
        screenOptions={{
          headerStyle: {
            backgroundColor: "#FFFFFF",
            elevation: 0,
            shadowOpacity: 0,
            borderBottomWidth: 0,
          },
          headerTintColor: "#1C1C1E",
          headerTitleStyle: {
            fontWeight: "600",
            fontSize: 17,
          },
          headerLeft: () => (
            <TouchableOpacity
              style={styles.headerLeft}
              onPress={() => setSidebarOpen(true)}
            >
              <Icon name="menu" size={24} color="#7B61FF" />
            </TouchableOpacity>
          ),
        }}
      >
        <Stack.Screen
          name="Home"
          component={HomeScreen}
          options={{ title: "Dashboard" }}
        />
        <Stack.Screen
          name="AddProduct"
          component={AddProductScreen}
          options={{ title: "Tambah Produk" }}
        />
        <Stack.Screen
          name="Reports"
          component={ReportsScreen}
          options={{ title: "Laporan" }}
        />
        <Stack.Screen
          name="Calculator"
          component={ModalCalculatorScreen}
          options={{ title: "Kalkulator Modal" }}
        />
      </Stack.Navigator>

      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        navigation={navigation}
      />
    </>
  );
}

// Main App Navigator
export default function AppNavigator() {
  return (
    <NavigationContainer>
      <MainStackWithSidebar />
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    zIndex: 1000,
  },
  sidebarContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    bottom: 0,
    width: width * 0.8,
    zIndex: 1001,
  },
  sidebar: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  sidebarHeader: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  profileContainer: {
    flex: 1,
  },
  profileImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#F5F5F5",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 15,
    borderWidth: 3,
    borderColor: "#7B61FF",
  },
  profileName: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1C1C1E",
    marginBottom: 5,
  },
  profileEmail: {
    fontSize: 14,
    color: "#666",
  },
  closeButton: {
    padding: 5,
  },
  menuContainer: {
    paddingVertical: 20,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  menuText: {
    fontSize: 16,
    color: "#333",
    flex: 1,
  },
  bottomMenu: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#F0F0F0",
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
  },
  bottomMenuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
  },
  bottomMenuText: {
    fontSize: 14,
    color: "#666",
    marginLeft: 15,
  },
  headerLeft: {
    paddingHorizontal: 16,
  },
});
