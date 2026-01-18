// Type definitions for navigation
import { StackNavigationProp } from "@react-navigation/stack";
import { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";

export type RootStackParamList = {
  MainTabs: undefined;
  ModalCalculator: undefined;
  ProductDetail: { productId: string };
  // Add more screen params here
};

export type MainTabParamList = {
  HomeTab: undefined;
  AddProductTab: undefined;
  ReportsTab: undefined;
  LearnTab: undefined;
};

// Helper type for navigation props
export type RootStackNavigationProp = StackNavigationProp<RootStackParamList>;
export type MainTabNavigationProp = BottomTabNavigationProp<MainTabParamList>;

// For useNavigation hook
declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
