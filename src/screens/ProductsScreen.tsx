// screens/ProductsScreen.tsx
import React, { useState, useEffect, useRef } from "react";
import {
  View,
  ScrollView,
  Text,
  TouchableOpacity,
  SafeAreaView,
  Animated,
  Dimensions,
  TextInput,
  RefreshControl,
  Alert,
} from "react-native";
import { Snackbar, Searchbar } from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";

import { tw } from "../utils/twConfig";
import { shadowStyles } from "../utils/twConfig";
import { storage } from "../utils/storage";
import { businessCalculations } from "../utils/businessCalculations";
import { Product, SaleRecord } from "../types";

const { width } = Dimensions.get("window");

export default function ProductsScreen({ navigation }: any) {
  // === STATE UTAMA ===
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"name" | "margin" | "sales" | "price">(
    "name",
  );
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  // === STATE UI ===
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState("");

  // Animasi
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  // === LOAD DATA ===
  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    filterAndSortProducts();
  }, [products, searchQuery, selectedCategory, sortBy, sortOrder]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [productsData, salesData] = await Promise.all([
        storage.getProducts(),
        storage.getSales(),
      ]);

      setProducts(productsData);
      setSales(salesData);

      // Animate in
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }),
      ]).start();
    } catch (error) {
      console.error("Error loading products:", error);
      showSnackbar("Gagal memuat data produk");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  // === FILTER & SORT ===
  const filterAndSortProducts = () => {
    let filtered = [...products];

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(
        (product) =>
          product.name.toLowerCase().includes(query) ||
          product.category.toLowerCase().includes(query) ||
          product.notes.toLowerCase().includes(query),
      );
    }

    // Filter by category
    if (selectedCategory !== "all") {
      filtered = filtered.filter(
        (product) => product.category === selectedCategory,
      );
    }

    // Sort products
    filtered.sort((a, b) => {
      let comparison = 0;

      switch (sortBy) {
        case "name":
          comparison = a.name.localeCompare(b.name);
          break;
        case "margin":
          comparison = a.margin - b.margin;
          break;
        case "sales":
          const salesA = getProductSales(a.id);
          const salesB = getProductSales(b.id);
          comparison = salesA - salesB;
          break;
        case "price":
          comparison = a.sellingPrice - b.sellingPrice;
          break;
      }

      return sortOrder === "asc" ? comparison : -comparison;
    });

    setFilteredProducts(filtered);
  };

  // === HELPER FUNCTIONS ===
  const getProductSales = (productId: string): number => {
    return sales
      .filter((sale) => sale.productId === productId)
      .reduce((total, sale) => total + sale.quantity, 0);
  };

  const getProductRevenue = (productId: string): number => {
    const product = products.find((p) => p.id === productId);
    if (!product) return 0;

    const unitsSold = getProductSales(productId);
    return unitsSold * product.sellingPrice;
  };

  const getCategories = (): string[] => {
    const categories = [...new Set(products.map((p) => p.category))];
    return ["all", ...categories];
  };

  const formatCurrency = (value: number): string => {
    if (!value || isNaN(value) || !isFinite(value)) return "0";
    return Math.round(value).toLocaleString("id-ID");
  };

  const formatCompactCurrency = (value: number): string => {
    if (value >= 1000000) return `Rp ${(value / 1000000).toFixed(1)}jt`;
    if (value >= 1000) return `Rp ${Math.round(value / 1000)}rb`;
    return `Rp ${Math.round(value)}`;
  };

  const showSnackbar = (message: string) => {
    setSnackbarMessage(message);
    setSnackbarVisible(true);
  };

  const handleDeleteProduct = (productId: string, productName: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    Alert.alert(
      "Hapus Produk",
      `Apakah Anda yakin ingin menghapus "${productName}"?`,
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Hapus",
          style: "destructive",
          onPress: async () => {
            try {
              await storage.deleteProduct(productId);
              showSnackbar(`✅ "${productName}" berhasil dihapus`);
              loadData();
            } catch (error) {
              showSnackbar("Gagal menghapus produk");
            }
          },
        },
      ],
    );
  };

  const handleSort = (newSortBy: "name" | "margin" | "sales" | "price") => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (sortBy === newSortBy) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(newSortBy);
      setSortOrder("asc");
    }
  };

  const getSortIcon = (field: "name" | "margin" | "sales" | "price") => {
    if (sortBy !== field) return "unfold-more-horizontal";
    return sortOrder === "asc" ? "arrow-up" : "arrow-down";
  };

  const getCategoryIcon = (category: string): string => {
    const icons: Record<string, string> = {
      food: "food",
      drink: "cup-water",
      dessert: "cupcake",
      snack: "popcorn",
      bread: "bread-slice",
      coffee: "coffee",
      cake: "cake",
      tea: "tea",
      juice: "bottle-soda",
      milk: "cup",
      water: "water",
      default: "tag-heart-outline",
    };
    return icons[category] || icons.default;
  };

  // === RENDER LOADING ===
  if (loading && products.length === 0) {
    return (
      <SafeAreaView style={tw`flex-1 bg-neutral-50`}>
        <View style={tw`flex-1 justify-center items-center`}>
          <View
            style={tw`w-24 h-24 rounded-full bg-primary-50 items-center justify-center mb-4`}
          >
            <Icon
              name="package-variant"
              size={40}
              color={tw.color("primary-500")}
            />
          </View>
          <Text style={tw`text-gray-500`}>Memuat data produk...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // === RENDER EMPTY STATE ===
  const renderEmptyState = () => (
    <Animated.View
      style={[
        tw`flex-1 justify-center items-center px-10 pt-20`,
        { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
      ]}
    >
      <View
        style={[
          tw`w-20 h-20 rounded-3xl items-center justify-center mb-6`,
          shadowStyles.medium,
          tw`bg-primary-50`,
        ]}
      >
        <Icon
          name="package-variant-off"
          size={60}
          color={tw.color("primary-500")!}
        />
      </View>
      <Text style={tw`text-2xl font-bold text-gray-800 mb-3 text-center`}>
        Belum Ada Produk 🛍️
      </Text>
      <Text style={tw`text-center text-gray-600 text-sm mb-8 px-6 leading-6`}>
        Tambahkan produk pertama Anda untuk mulai melacak penjualan dan
        keuntungan.
      </Text>
      <TouchableOpacity
        style={[
          tw`px-8 py-4 rounded-2xl flex-row items-center`,
          shadowStyles.medium,
          tw`bg-primary-500`,
        ]}
        onPress={() => navigation.navigate("AddProduct")}
        activeOpacity={0.8}
      >
        <Icon name="plus" size={20} color="white" />
        <Text style={tw`text-white font-bold ml-2`}>Tambah Produk Pertama</Text>
      </TouchableOpacity>
    </Animated.View>
  );

  // === RENDER CATEGORY FILTER ===
  const renderCategoryFilter = () => {
    const categories = getCategories();

    return (
      <View style={tw`mb-6`}>
        <Text style={tw`text-gray-700 font-semibold mb-3`}>
          Filter Kategori
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={tw`pb-2`}
        >
          <View style={tw`flex-row gap-2`}>
            {categories.map((category) => (
              <TouchableOpacity
                key={category}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setSelectedCategory(category);
                }}
                style={[
                  tw`px-4 py-2.5 rounded-xl flex-row items-center`,
                  shadowStyles.soft,
                  selectedCategory === category
                    ? tw`bg-primary-500`
                    : tw`bg-white border border-gray-200`,
                ]}
              >
                {category === "all" ? (
                  <Icon
                    name="view-grid-outline"
                    size={16}
                    color={
                      selectedCategory === category
                        ? "white"
                        : tw.color("gray-600")
                    }
                    style={tw`mr-2`}
                  />
                ) : (
                  <Icon
                    name={getCategoryIcon(category)}
                    size={16}
                    color={
                      selectedCategory === category
                        ? "white"
                        : tw.color("gray-600")
                    }
                    style={tw`mr-2`}
                  />
                )}
                <Text
                  style={[
                    tw`text-sm font-semibold`,
                    selectedCategory === category
                      ? tw`text-white`
                      : tw`text-gray-600`,
                  ]}
                >
                  {category === "all" ? "Semua" : category}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </View>
    );
  };

  // === RENDER SORT OPTIONS ===
  const renderSortOptions = () => (
    <View style={tw`mb-6`}>
      <Text style={tw`text-gray-700 font-semibold mb-3 text-base`}>
        Urutkan
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={tw`pb-1`}
      >
        <View style={tw`flex-row gap-2`}>
          {[
            { id: "name", label: "Nama", icon: "sort-alphabetical-ascending" },
            { id: "margin", label: "Margin", icon: "percent" },
            { id: "sales", label: "Terjual", icon: "chart-line" },
            { id: "price", label: "Harga", icon: "tag" },
          ].map((sortOption) => {
            const isActive = sortBy === sortOption.id;

            return (
              <TouchableOpacity
                key={sortOption.id}
                onPress={() => handleSort(sortOption.id as any)}
                style={[
                  tw`px-4 py-3 rounded-lg flex-row items-center`,
                  shadowStyles.soft,
                  isActive
                    ? tw`bg-primary-500 border-primary-500`
                    : tw`bg-white border border-gray-100`,
                ]}
                activeOpacity={0.7}
              >
                <Icon
                  name={sortOption.icon}
                  size={18}
                  color={isActive ? "white" : tw.color("primary-500")}
                  style={tw`mr-2`}
                />
                <Text
                  style={[
                    tw`text-sm font-semibold`,
                    isActive ? tw`text-white` : tw`text-gray-700`,
                  ]}
                >
                  {sortOption.label}
                </Text>
                <Icon
                  name={getSortIcon(sortOption.id as any)}
                  size={14}
                  color={isActive ? "white" : tw.color("primary-400")}
                  style={tw`ml-2`}
                />
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );

  // === RENDER PRODUCT CARD ===
  const renderProductCard = (product: Product) => {
    const unitsSold = getProductSales(product.id);
    const revenue = getProductRevenue(product.id);
    const salesProgress =
      product.targetSales > 0 ? (unitsSold / product.targetSales) * 100 : 0;

    return (
      <TouchableOpacity
        key={product.id}
        onPress={() =>
          navigation.navigate("ProductDetail", { productId: product.id })
        }
        style={[
          tw`rounded-2xl mb-4`,
          shadowStyles.medium,
          tw`bg-white border border-gray-200`,
        ]}
        activeOpacity={0.9}
      >
        <View style={tw`p-4`}>
          {/* Header Row */}
          <View style={tw`flex-row items-start justify-between mb-3`}>
            <View style={tw`flex-row items-center flex-1`}>
              <View
                style={tw`w-12 h-12 rounded-xl bg-primary-50 items-center justify-center mr-3`}
              >
                <Icon
                  name={getCategoryIcon(product.category)}
                  size={24}
                  color={tw.color("primary-500")}
                />
              </View>
              <View style={tw`flex-1`}>
                <Text
                  style={tw`font-bold text-gray-800 mb-1`}
                  numberOfLines={2}
                >
                  {product.name}
                </Text>
                <View style={tw`flex-row items-center`}>
                  <Text style={tw`text-xs text-gray-500 mr-3`}>
                    {product.category}
                  </Text>
                  <Text style={tw`text-xs text-gray-500`}>
                    {new Date(product.createdAt).toLocaleDateString("id-ID")}
                  </Text>
                </View>
              </View>
            </View>

            {/* Margin Badge */}
            <View style={tw`items-end`}>
              <View
                style={[
                  tw`px-3 py-1.5 rounded-full`,
                  product.margin >= 40
                    ? tw`bg-success-100`
                    : product.margin >= 25
                      ? tw`bg-warning-100`
                      : tw`bg-primary-100`,
                ]}
              >
                <Text
                  style={[
                    tw`text-sm font-bold`,
                    product.margin >= 40
                      ? tw`text-success-700`
                      : product.margin >= 25
                        ? tw`text-warning-700`
                        : tw`text-primary-700`,
                  ]}
                >
                  {product.margin.toFixed(0)}%
                </Text>
              </View>
            </View>
          </View>

          {/* Price & Stats Row */}
          <View style={tw`flex-row justify-between items-center mb-4`}>
            <View style={tw`flex-1`}>
              <Text style={tw`text-xs text-gray-500 mb-1`}>Harga Jual</Text>
              <Text style={tw`font-bold text-primary-500 text-lg`}>
                {formatCompactCurrency(product.sellingPrice)}
              </Text>
            </View>

            <View style={tw`flex-1 items-center`}>
              <Text style={tw`text-xs text-gray-500 mb-1`}>Terjual</Text>
              <Text style={tw`font-bold text-gray-800 text-lg`}>
                {unitsSold}
              </Text>
            </View>

            <View style={tw`flex-1 items-end`}>
              <Text style={tw`text-xs text-gray-500 mb-1`}>Revenue</Text>
              <Text style={tw`font-bold text-green-500 text-lg`}>
                {formatCompactCurrency(revenue)}
              </Text>
            </View>
          </View>

          {/* Sales Progress */}
          <View style={tw`mb-3`}>
            <View style={tw`flex-row justify-between mb-1`}>
              <Text style={tw`text-xs text-gray-600`}>Target Penjualan</Text>
              <Text style={tw`text-xs text-gray-600`}>
                {unitsSold} / {product.targetSales} unit
              </Text>
            </View>
            <View style={tw`h-2 bg-gray-200 rounded-full overflow-hidden`}>
              <View
                style={[
                  tw`h-full rounded-full`,
                  salesProgress >= 100
                    ? tw`bg-success-500`
                    : salesProgress >= 70
                      ? tw`bg-warning-500`
                      : tw`bg-primary-500`,
                  { width: `${Math.min(salesProgress, 100)}%` },
                ]}
              />
            </View>
          </View>

          {/* Action Buttons */}
          <View style={tw`flex-row gap-2`}>
            <TouchableOpacity
              onPress={() =>
                navigation.navigate("AddSale", { productId: product.id })
              }
              style={[
                tw`flex-1 py-2.5 rounded-xl items-center`,
                shadowStyles.soft,
                tw`bg-primary-500`,
              ]}
            >
              <Icon name="cart-plus" size={18} color="white" />
              <Text style={tw`text-white text-xs mt-1`}>Jual</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() =>
                navigation.navigate("ProductDetail", { productId: product.id })
              }
              style={[
                tw`flex-1 py-2.5 rounded-xl items-center`,
                shadowStyles.soft,
                tw`bg-blue-500`,
              ]}
            >
              <Icon name="eye" size={18} color="white" />
              <Text style={tw`text-white text-xs mt-1`}>Detail</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleDeleteProduct(product.id, product.name)}
              style={[
                tw`flex-1 py-2.5 rounded-xl items-center`,
                shadowStyles.soft,
                tw`bg-danger-500`,
              ]}
            >
              <Icon name="trash-can" size={18} color="white" />
              <Text style={tw`text-white text-xs mt-1`}>Hapus</Text>
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  // === RENDER STATS SUMMARY ===
  const renderStatsSummary = () => {
    const totalProducts = products.length;
    const totalSales = sales.reduce((sum, sale) => sum + sale.quantity, 0);
    const totalRevenue = products.reduce((sum, product) => {
      const productSales = getProductSales(product.id);
      return sum + productSales * product.sellingPrice;
    }, 0);
    const avgMargin =
      products.length > 0
        ? products.reduce((sum, p) => sum + p.margin, 0) / products.length
        : 0;

    return (
      <View style={tw`mb-4 mt-6`}>
        <View style={tw`flex-row justify-between items-center mb-4`}>
          <Text style={tw`text-lg font-bold text-gray-800`}>Daftar Produk</Text>
          <Text style={tw`text-sm text-gray-500`}>
            {filteredProducts.length} dari {totalProducts} produk
          </Text>
        </View>

        {/* Quick Stats */}
        <View style={tw`flex-row gap-3 mb-4`}>
          <View style={[tw`flex-1 p-3 rounded-xl`, tw`bg-blue-50`]}>
            <Text style={tw`text-xs text-blue-700 mb-1`}>Total Produk</Text>
            <Text style={tw`font-bold text-blue-600 text-lg`}>
              {totalProducts}
            </Text>
          </View>

          <View style={[tw`flex-1 p-3 rounded-xl`, tw`bg-green-50`]}>
            <Text style={tw`text-xs text-green-700 mb-1`}>Total Terjual</Text>
            <Text style={tw`font-bold text-green-600 text-lg`}>
              {totalSales}
            </Text>
          </View>

          <View style={[tw`flex-1 p-3 rounded-xl`, tw`bg-primary-50`]}>
            <Text style={tw`text-xs text-primary-700 mb-1`}>Avg Margin</Text>
            <Text style={tw`font-bold text-primary-600 text-lg`}>
              {avgMargin.toFixed(1)}%
            </Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-neutral-50`}>
      <ScrollView
        style={tw`flex-1`}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[tw.color("primary-500")!]}
            tintColor={tw.color("primary-500")}
          />
        }
        contentContainerStyle={tw`pb-6`}
      >
        {/* Header */}
        <LinearGradient
          colors={[tw.color("primary-400")!, tw.color("primary-600")!]}
          style={tw`px-5 pt-14 pb-8 rounded-b-3xl`}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        >
          <View style={tw`flex-row items-center justify-between mb-6`}>
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={tw`w-10 h-10 rounded-full bg-white/20 items-center justify-center`}
            >
              <Icon name="arrow-left" size={20} color="white" />
            </TouchableOpacity>

            <View style={tw`items-center`}>
              <Text style={tw`text-2xl font-bold text-white mb-1`}>
                Produk Saya
              </Text>
              <Text style={tw`text-primary-100 text-sm`}>
                Kelola semua produk bisnis Anda
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => navigation.navigate("AddProduct")}
              style={tw`w-10 h-10 rounded-full bg-white/20 items-center justify-center`}
            >
              <Icon name="plus" size={20} color="white" />
            </TouchableOpacity>
          </View>

          {/* Search Bar */}
          <View
            style={[
              tw`h-11 rounded-2xl px-4 flex-row items-center`,
              shadowStyles.medium,
              tw`bg-white`,
            ]}
          >
            <Icon
              name="magnify"
              size={20}
              color={tw.color("gray-500")}
              style={tw`mr-3`}
            />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Cari produk..."
              placeholderTextColor={tw.color("gray-400")}
              style={tw`flex-1 text-gray-800 text-base`}
            />
            {searchQuery ? (
              <TouchableOpacity onPress={() => setSearchQuery("")}>
                <Icon
                  name="close-circle"
                  size={20}
                  color={tw.color("gray-400")}
                />
              </TouchableOpacity>
            ) : null}
          </View>
        </LinearGradient>

        {/* Content */}
        <View style={tw`px-5 -mt-4`}>
          <Animated.View
            style={{
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            }}
          >
            {/* Empty State */}
            {products.length === 0 ? (
              renderEmptyState()
            ) : (
              <>
                {renderStatsSummary()}
                {renderCategoryFilter()}
                {renderSortOptions()}

                {/* Product List */}
                <View style={tw`mb-6`}>
                  {filteredProducts.length === 0 ? (
                    <View style={tw`items-center py-10`}>
                      <Icon
                        name="magnify-close"
                        size={60}
                        color={tw.color("gray-300")}
                      />
                      <Text style={tw`text-gray-500 mt-4 text-center`}>
                        Tidak ada produk yang sesuai dengan filter
                      </Text>
                      <TouchableOpacity
                        onPress={() => {
                          setSearchQuery("");
                          setSelectedCategory("all");
                        }}
                        style={tw`mt-4 px-6 py-3 bg-primary-500 rounded-xl`}
                      >
                        <Text style={tw`text-white font-semibold`}>
                          Reset Filter
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    filteredProducts.map(renderProductCard)
                  )}
                </View>

                {/* Summary */}
                {filteredProducts.length > 0 && (
                  <View
                    style={[
                      tw`rounded-2xl bg-white p-5`,
                      shadowStyles.medium,
                      tw`border border-gray-100`,
                    ]}
                  >
                    <Text style={tw`text-sm font-semibold text-gray-800 mb-3`}>
                      📊 Ringkasan Produk
                    </Text>
                    <View style={tw`gap-2`}>
                      <View style={tw`flex-row justify-between`}>
                        <Text style={tw`text-sm text-gray-600`}>
                          Total produk ditampilkan:
                        </Text>
                        <Text style={tw`text-sm font-semibold text-gray-800`}>
                          {filteredProducts.length}
                        </Text>
                      </View>
                      <View style={tw`flex-row justify-between`}>
                        <Text style={tw`text-sm text-gray-600`}>
                          Rata-rata margin:
                        </Text>
                        <Text
                          style={tw`text-sm font-semibold text-primary-500`}
                        >
                          {(
                            filteredProducts.reduce(
                              (sum, p) => sum + p.margin,
                              0,
                            ) / filteredProducts.length
                          ).toFixed(1)}
                          %
                        </Text>
                      </View>
                      <View style={tw`flex-row justify-between`}>
                        <Text style={tw`text-sm text-gray-600`}>
                          Total nilai inventory:
                        </Text>
                        <Text style={tw`text-sm font-semibold text-green-500`}>
                          {formatCompactCurrency(
                            filteredProducts.reduce(
                              (sum, p) => sum + p.costPerUnit * p.targetSales,
                              0,
                            ),
                          )}
                        </Text>
                      </View>
                    </View>
                  </View>
                )}
              </>
            )}
          </Animated.View>
        </View>
      </ScrollView>

      {/* Floating Action Button */}
      {products.length > 0 && (
        <Animated.View
          style={[
            tw`absolute bottom-6 right-5`,
            {
              opacity: fadeAnim,
              transform: [{ scale: fadeAnim }],
            },
          ]}
        >
          <TouchableOpacity
            style={[
              tw`w-16 h-16 rounded-full items-center justify-center`,
              shadowStyles.hard,
              tw`bg-primary-500`,
            ]}
            onPress={() => navigation.navigate("AddProduct")}
            activeOpacity={0.8}
          >
            <Icon name="plus" size={26} color="white" />
          </TouchableOpacity>
        </Animated.View>
      )}

      {/* Snackbar */}
      <Snackbar
        visible={snackbarVisible}
        onDismiss={() => setSnackbarVisible(false)}
        duration={2000}
        style={[tw`bg-gray-800 rounded-xl mx-5 mb-20`, shadowStyles.medium]}
      >
        <Text style={tw`text-white`}>{snackbarMessage}</Text>
      </Snackbar>
    </SafeAreaView>
  );
}
