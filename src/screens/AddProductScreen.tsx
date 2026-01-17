import React, { useState, useEffect } from "react";
import {
  View,
  ScrollView,
  Text,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Dimensions,
} from "react-native";
import {
  TextInput,
  Button,
  Card,
  SegmentedButtons,
  Snackbar,
  Divider,
  Avatar,
  Chip,
  List,
  Switch,
} from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { Slider } from "@miblanchard/react-native-slider";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInUp,
} from "react-native-reanimated";

import { tw } from "../utils/twConfig";
import { storage } from "../utils/storage";
import { businessCalculations } from "../utils/businessCalculations";
import { Product } from "../types";

const { width } = Dimensions.get("window");

// Fungsi simple untuk generate ID
const generateId = (): string => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

interface CostItem {
  id: string;
  name: string;
  cost: number;
}

// Tipe harga: satuan (per unit) atau kemasan (package)
type PriceType = "unit" | "package";

interface PricePackage {
  name: string;
  quantity: number;
  price: number;
  margin: number;
}

// Educational content yang relevan dengan Add Product
const relevantTips = [
  {
    id: "tip1",
    title: "Harga Satuan vs Kemasan",
    content:
      "Harga satuan untuk retail, harga kemasan untuk bulk. Hitung margin masing-masing.",
    icon: "package-variant",
    category: "pricing",
  },
  {
    id: "tip2",
    title: "Tips atur biaya",
    content: "Hitung semua biaya termasuk tenaga kerja, listrik, dan overhead.",
    icon: "cash",
    category: "cost",
  },
  {
    id: "tip3",
    title: "Strategi Harga",
    content: "Gunakan 'keystone pricing' (2x modal) untuk margin 50%.",
    icon: "tag",
    category: "strategy",
  },
  {
    id: "tip4",
    title: "Rekomendasi Margin",
    content: "Makanan: 50-70%, Minuman: 60-80%, Dessert: 60-100%.",
    icon: "chart-bar",
    category: "margin",
  },
];

export default function AddProductScreen() {
  // === STATE ===
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [product, setProduct] = useState<Partial<Product>>({
    id: generateId(),
    name: "",
    category: "food",
    costPerUnit: 0,
    sellingPrice: 0,
    margin: 0,
    targetSales: 50,
    createdAt: new Date(),
    notes: "",
  });

  const [costItems, setCostItems] = useState<CostItem[]>([
    { id: generateId(), name: "Bahan Baku", cost: 0 },
    { id: generateId(), name: "Packaging", cost: 0 },
    { id: generateId(), name: "Tenaga Kerja", cost: 0 },
    { id: generateId(), name: "Overhead", cost: 0 },
  ]);

  // State baru untuk pricing strategies
  const [priceType, setPriceType] = useState<PriceType>("unit");
  const [useCostPlus, setUseCostPlus] = useState(true);
  const [targetMargin, setTargetMargin] = useState(50); // Default 50% margin
  const [targetMarkup, setTargetMarkup] = useState(100); // Default 100% markup
  const [pricePackages, setPricePackages] = useState<PricePackage[]>([
    { name: "Satuan", quantity: 1, price: 0, margin: 0 },
    { name: "Paket 6", quantity: 6, price: 0, margin: 0 },
    { name: "Paket 12", quantity: 12, price: 0, margin: 0 },
  ]);

  // UI State
  const [loading, setLoading] = useState(false);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState("");
  const [showTipIndex, setShowTipIndex] = useState(0);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // === EFFECTS ===
  // Hitung total biaya per unit
  useEffect(() => {
    const totalCost = costItems.reduce((sum, item) => sum + item.cost, 0);
    setProduct((prev) => ({ ...prev, costPerUnit: totalCost }));
  }, [costItems]);

  // Hitung harga berdasarkan margin target
  useEffect(() => {
    if (product.costPerUnit && product.costPerUnit > 0) {
      let calculatedPrice = 0;

      if (useCostPlus) {
        // Menggunakan margin (persentase dari harga jual)
        calculatedPrice = product.costPerUnit / (1 - targetMargin / 100);
      } else {
        // Menggunakan markup (persentase dari modal)
        calculatedPrice = product.costPerUnit * (1 + targetMarkup / 100);
      }

      // Update harga satuan
      const updatedPrice = Math.round(calculatedPrice / 100) * 100; // Bulatkan ke 100 terdekat
      const newMargin = businessCalculations.calculateMargin(
        product.costPerUnit,
        updatedPrice,
      );

      setProduct((prev) => ({
        ...prev,
        sellingPrice: updatedPrice,
        margin: newMargin,
      }));

      // Update semua package prices
      updatePackagePrices(product.costPerUnit, updatedPrice);
    }
  }, [product.costPerUnit, targetMargin, targetMarkup, useCostPlus]);

  // Rotate tips setiap 8 detik
  useEffect(() => {
    const interval = setInterval(() => {
      setShowTipIndex((prev) => (prev + 1) % relevantTips.length);
    }, 8000);
    return () => clearInterval(interval);
  }, []);

  // === FUNCTIONS ===
  const updatePackagePrices = (costPerUnit: number, unitPrice: number) => {
    const updatedPackages = pricePackages.map((pkg) => {
      let packagePrice = 0;

      if (pkg.quantity === 1) {
        packagePrice = unitPrice;
      } else {
        // Diskon untuk paket: harga satuan * quantity * discount factor
        const discountFactor = getPackageDiscount(pkg.quantity);
        packagePrice =
          Math.round((unitPrice * pkg.quantity * discountFactor) / 100) * 100;
      }

      const packageMargin = businessCalculations.calculateMargin(
        costPerUnit * pkg.quantity,
        packagePrice,
      );

      return {
        ...pkg,
        price: packagePrice,
        margin: packageMargin,
      };
    });

    setPricePackages(updatedPackages);
  };

  const getPackageDiscount = (quantity: number): number => {
    // Semakin banyak quantity, semakin besar diskon
    if (quantity >= 12) return 0.85; // 15% diskon
    if (quantity >= 6) return 0.9; // 10% diskon
    if (quantity >= 3) return 0.95; // 5% diskon
    return 1; // Tidak ada diskon
  };

  const getRecommendedPrices = (cost: number) => {
    const strategies = [
      {
        name: "Keystone",
        description: "Standard 100% markup",
        multiplier: 2.0,
        price: Math.round(cost * 2.0),
        margin: 50,
        color: "rachel-green",
      },
      {
        name: "Cost Plus",
        description: "Margin 33.3%",
        multiplier: 1.5,
        price: Math.round(cost * 1.5),
        margin: 33.3,
        color: "rachel-blue",
      },
      {
        name: "Premium",
        description: "High margin produk berkualitas",
        multiplier: 2.5,
        price: Math.round(cost * 2.5),
        margin: 60,
        color: "rachel-purple",
      },
      {
        name: "Competitive",
        description: "Harga pasar",
        multiplier: 1.8,
        price: Math.round(cost * 1.8),
        margin: 44.4,
        color: "rachel-orange",
      },
      {
        name: "Economy",
        description: "Harga terjangkau",
        multiplier: 1.3,
        price: Math.round(cost * 1.3),
        margin: 23.1,
        color: "rachel-peach",
      },
    ];

    return strategies.map((strategy) => ({
      ...strategy,
      price: Math.round(strategy.price / 100) * 100, // Bulatkan ke 100
      profit: Math.round(strategy.price - cost),
    }));
  };

  const handleNextStep = () => {
    if (step === 1 && !product.name) {
      showSnackbar("Kasih nama dulu produknya ya!");
      return;
    }
    if (step === 2 && product.costPerUnit === 0) {
      showSnackbar("Isi biaya produksi dulu");
      return;
    }
    if (step === 3 && (product.sellingPrice || 0) <= 0) {
      showSnackbar("Tentukan harga jual dulu");
      return;
    }
    setStep((step + 1) as 1 | 2 | 3 | 4);
  };

  const handlePrevStep = () => {
    if (step > 1) setStep((step - 1) as 1 | 2 | 3 | 4);
  };

  const handleSaveProduct = async () => {
    if (!product.name) {
      showSnackbar("Nama produk belum diisi");
      return;
    }

    if ((product.costPerUnit || 0) <= 0) {
      showSnackbar("Biaya produksi harus lebih dari 0");
      return;
    }

    if ((product.sellingPrice || 0) <= 0) {
      showSnackbar("Tentukan harga jual dulu");
      return;
    }

    setLoading(true);

    try {
      const fullProduct: Product = {
        id: product.id || generateId(),
        name: product.name || "",
        category: product.category || "food",
        costPerUnit: product.costPerUnit || 0,
        sellingPrice: product.sellingPrice || 0,
        margin: product.margin || 0,
        targetSales: product.targetSales || 50,
        createdAt: new Date(),
        notes: `Harga Satuan: Rp ${product.sellingPrice?.toLocaleString()}\nPaket Tersedia: ${pricePackages.map((p) => `${p.name}: Rp ${p.price.toLocaleString()}`).join(", ")}`,
      };

      await storage.saveProduct(fullProduct);

      showSnackbar(`✅ "${product.name}" berhasil disimpan!`);

      setTimeout(() => {
        resetForm();
        setLoading(false);
      }, 2000);
    } catch (error) {
      showSnackbar("Gagal menyimpan, coba lagi");
      setLoading(false);
    }
  };

  const resetForm = () => {
    setStep(1);
    setProduct({
      id: generateId(),
      name: "",
      category: "food",
      costPerUnit: 0,
      sellingPrice: 0,
      margin: 0,
      targetSales: 50,
      createdAt: new Date(),
      notes: "",
    });
    setCostItems([
      { id: generateId(), name: "Bahan Baku", cost: 0 },
      { id: generateId(), name: "Packaging", cost: 0 },
      { id: generateId(), name: "Tenaga Kerja", cost: 0 },
      { id: generateId(), name: "Overhead", cost: 0 },
    ]);
    setTargetMargin(50);
    setTargetMarkup(100);
    setPricePackages([
      { name: "Satuan", quantity: 1, price: 0, margin: 0 },
      { name: "Paket 6", quantity: 6, price: 0, margin: 0 },
      { name: "Paket 12", quantity: 12, price: 0, margin: 0 },
    ]);
  };

  const showSnackbar = (message: string) => {
    setSnackbarMessage(message);
    setSnackbarVisible(true);
  };

  // === CALCULATIONS ===
  const profitPerUnit =
    (product.sellingPrice || 0) - (product.costPerUnit || 0);
  const monthlyProfit = profitPerUnit * (product.targetSales || 0);
  const margin = product.margin || 0;
  const priceRecommendations = getRecommendedPrices(product.costPerUnit || 0);

  // Rekomendasi margin berdasarkan kategori
  const getCategoryMarginRange = () => {
    switch (product.category) {
      case "food":
        return { min: 50, max: 70 };
      case "drink":
        return { min: 60, max: 80 };
      case "dessert":
        return { min: 60, max: 100 };
      case "snack":
        return { min: 40, max: 60 };
      default:
        return { min: 50, max: 70 };
    }
  };

  // Step icons
  const stepIcons = ["tag-plus", "calculator", "currency-usd", "target"];
  const stepTitles = ["Identitas", "Biaya", "Harga", "Target"];
  const stepDescriptions = [
    "Isi detail produk",
    "Hitung modal per unit",
    "Tentukan harga jual",
    "Set target penjualan",
  ];

  // === RENDER FUNCTIONS ===
  const renderEducationalTip = () => {
    const tip = relevantTips[showTipIndex];

    return (
      <Animated.View
        entering={FadeInDown.duration(500)}
        style={tw`mb-6 p-4 bg-gradient-to-r from-rachel-purple/5 to-rachel-blue/5 rounded-2xl border border-rachel-purple/10`}
      >
        <View style={tw`flex-row items-center mb-2`}>
          <View
            style={tw`w-10 h-10 rounded-full bg-rachel-purple/10 items-center justify-center mr-3`}
          >
            <Icon name={tip.icon} size={20} color="#7B61FF" />
          </View>
          <View style={tw`flex-1`}>
            <Text style={tw`font-bold text-gray-800 text-base`}>
              {tip.title}
            </Text>
            <Text style={tw`text-gray-600 text-sm mt-1`}>{tip.content}</Text>
          </View>
        </View>
        <View style={tw`flex-row justify-between items-center mt-3`}>
          <Chip
            compact
            textStyle={tw`text-xs`}
            style={tw`bg-white border border-rachel-purple/20`}
          >
            {tip.category}
          </Chip>
          <View style={tw`flex-row`}>
            {relevantTips.map((_, idx) => (
              <View
                key={idx}
                style={tw.style(
                  `w-2 h-2 rounded-full mx-1`,
                  idx === showTipIndex ? "bg-rachel-purple" : "bg-gray-200",
                )}
              />
            ))}
          </View>
        </View>
      </Animated.View>
    );
  };

  const renderStep1 = () => (
    <Animated.View entering={FadeIn.duration(600)} style={tw`p-6`}>
      <View style={tw`mb-8`}>
        <Text style={tw`text-3xl font-bold text-gray-900 mb-2`}>
          Tambah Produk
        </Text>
        <Text style={tw`text-gray-500 text-base`}>
          Langkah 1: Isi detail produk baru Anda
        </Text>
      </View>

      {renderEducationalTip()}

      <Card style={tw`mb-6 border border-gray-100 shadow-sm rounded-2xl`}>
        <Card.Content style={tw`p-5`}>
          <Text style={tw`text-lg font-semibold text-gray-800 mb-4`}>
            Informasi Produk
          </Text>

          <View style={tw`mb-5`}>
            <Text style={tw`text-sm font-medium text-gray-700 mb-2`}>
              Nama Produk
            </Text>
            <TextInput
              value={product.name || ""}
              onChangeText={(text) => setProduct({ ...product, name: text })}
              mode="flat"
              placeholder="Contoh: Brownies Coklat Keju"
              style={tw`bg-gray-50 rounded-lg`}
              underlineColor="transparent"
              activeUnderlineColor="#7B61FF"
              left={<TextInput.Icon icon="tag" color="#9CA3AF" />}
            />
          </View>

          <View style={tw`mb-5`}>
            <Text style={tw`text-sm font-medium text-gray-700 mb-3`}>
              Kategori
            </Text>
            <SegmentedButtons
              value={product.category || "food"}
              onValueChange={(value) =>
                setProduct({ ...product, category: value as any })
              }
              buttons={[
                { value: "food", label: "🍔 Makanan", style: tw`min-h-12` },
                { value: "drink", label: "🥤 Minuman", style: tw`min-h-12` },
                { value: "dessert", label: "🍰 Dessert", style: tw`min-h-12` },
                { value: "snack", label: "🍿 Snack", style: tw`min-h-12` },
                { value: "other", label: "📦 Lain", style: tw`min-h-12` },
              ]}
              style={tw`bg-gray-50`}
              theme={{ colors: { secondaryContainer: "#7B61FF" } }}
            />
          </View>

          <View>
            <Text style={tw`text-sm font-medium text-gray-700 mb-2`}>
              Catatan (Opsional)
            </Text>
            <TextInput
              value={product.notes || ""}
              onChangeText={(text) => setProduct({ ...product, notes: text })}
              mode="flat"
              placeholder="Deskripsi atau catatan khusus..."
              style={tw`bg-gray-50 rounded-lg`}
              multiline
              numberOfLines={3}
              underlineColor="transparent"
              activeUnderlineColor="#7B61FF"
              left={<TextInput.Icon icon="note-text" color="#9CA3AF" />}
            />
          </View>
        </Card.Content>
      </Card>

      <TouchableOpacity
        onPress={handleNextStep}
        style={tw`bg-gradient-to-r from-rachel-purple to-rachel-purple-dark py-4 rounded-xl shadow-lg`}
        disabled={!product.name}
      >
        <View style={tw`flex-row items-center justify-center`}>
          <Text style={tw`text-white font-semibold text-base mr-2`}>
            Lanjut ke Biaya Produksi
          </Text>
          <Icon name="arrow-right" size={20} color="white" />
        </View>
      </TouchableOpacity>
    </Animated.View>
  );

  const renderStep2 = () => {
    const totalCost = costItems.reduce((sum, item) => sum + item.cost, 0);
    const marginRange = getCategoryMarginRange();

    return (
      <Animated.View entering={FadeIn.duration(600)} style={tw`p-6`}>
        <View style={tw`mb-8`}>
          <Text style={tw`text-3xl font-bold text-gray-900 mb-2`}>
            Biaya Produksi
          </Text>
          <Text style={tw`text-gray-500 text-base`}>
            Langkah 2: Hitung semua biaya per unit
          </Text>
        </View>

        <Card style={tw`mb-6 border border-gray-100 shadow-sm rounded-2xl`}>
          <Card.Content style={tw`p-5`}>
            <View style={tw`flex-row items-center mb-4`}>
              <View
                style={tw`w-10 h-10 rounded-full bg-rachel-blue/10 items-center justify-center mr-3`}
              >
                <Icon name="information" size={20} color="#5AC8FA" />
              </View>
              <View>
                <Text style={tw`font-bold text-gray-800`}>Komponen Biaya</Text>
                <Text style={tw`text-gray-600 text-sm`}>
                  Detail semua biaya yang diperlukan
                </Text>
              </View>
            </View>

            <View style={tw`space-y-4 mb-6`}>
              {costItems.map((item, index) => (
                <View key={item.id} style={tw`flex-row items-center`}>
                  <View
                    style={tw`w-8 h-8 rounded-lg bg-rachel-purple/10 items-center justify-center mr-3`}
                  >
                    <Text style={tw`font-bold text-rachel-purple`}>
                      {index + 1}
                    </Text>
                  </View>
                  <TextInput
                    value={item.name}
                    onChangeText={(text) =>
                      setCostItems(
                        costItems.map((i) =>
                          i.id === item.id ? { ...i, name: text } : i,
                        ),
                      )
                    }
                    style={tw`flex-1 mr-3 bg-gray-50 rounded-lg`}
                    mode="flat"
                    placeholder="Jenis biaya"
                    underlineColor="transparent"
                    activeUnderlineColor="#7B61FF"
                  />
                  <TextInput
                    value={item.cost === 0 ? "" : item.cost.toString()}
                    onChangeText={(text) =>
                      setCostItems(
                        costItems.map((i) =>
                          i.id === item.id
                            ? { ...i, cost: parseFloat(text) || 0 }
                            : i,
                        ),
                      )
                    }
                    style={tw`w-28 bg-gray-50 rounded-lg`}
                    mode="flat"
                    placeholder="0"
                    keyboardType="numeric"
                    left={<TextInput.Affix text="Rp" />}
                    underlineColor="transparent"
                    activeUnderlineColor="#7B61FF"
                  />
                </View>
              ))}
            </View>

            <TouchableOpacity
              onPress={() =>
                setCostItems([
                  ...costItems,
                  { id: generateId(), name: "Biaya Lain", cost: 0 },
                ])
              }
              style={tw`flex-row items-center justify-center py-3 border border-dashed border-gray-300 rounded-lg mb-6`}
            >
              <Icon name="plus-circle" size={20} color="#7B61FF" />
              <Text style={tw`ml-2 text-rachel-purple font-medium`}>
                Tambah Biaya Lain
              </Text>
            </TouchableOpacity>

            {/* Total Cost Summary */}
            <View
              style={tw`p-4 bg-gradient-to-r from-rachel-purple/5 to-rachel-blue/5 rounded-xl`}
            >
              <View style={tw`flex-row justify-between items-center`}>
                <View>
                  <Text style={tw`text-gray-600 text-sm`}>
                    Total Modal per Unit
                  </Text>
                  <Text style={tw`text-2xl font-bold text-rachel-purple`}>
                    Rp {totalCost.toLocaleString("id-ID")}
                  </Text>
                  <Text style={tw`text-gray-500 text-xs mt-1`}>
                    Rekomendasi margin: {marginRange.min}% - {marginRange.max}%
                  </Text>
                </View>
                <View
                  style={tw`w-12 h-12 rounded-full bg-rachel-purple/10 items-center justify-center`}
                >
                  <Icon name="calculator" size={24} color="#7B61FF" />
                </View>
              </View>
            </View>
          </Card.Content>
        </Card>

        <View style={tw`flex-row`}>
          <TouchableOpacity
            onPress={handlePrevStep}
            style={tw`flex-1 mr-3 py-4 border border-gray-300 rounded-xl items-center`}
          >
            <Text style={tw`text-gray-700 font-medium`}>Kembali</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleNextStep}
            style={tw.style(
              `flex-1 py-4 rounded-xl items-center`,
              totalCost <= 0
                ? "bg-gray-200"
                : "bg-gradient-to-r from-rachel-purple to-rachel-purple-dark shadow-lg",
            )}
            disabled={totalCost <= 0}
          >
            <Text style={tw`text-white font-medium`}>Lanjut ke Harga</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    );
  };

  const renderStep3 = () => {
    const totalCost = product.costPerUnit || 0;
    const marginRange = getCategoryMarginRange();
    const isMarginInRange =
      margin >= marginRange.min && margin <= marginRange.max;

    return (
      <Animated.View entering={FadeIn.duration(600)} style={tw`p-6`}>
        <View style={tw`mb-8`}>
          <Text style={tw`text-3xl font-bold text-gray-900 mb-2`}>
            Strategi Harga
          </Text>
          <Text style={tw`text-gray-500 text-base`}>
            Langkah 3: Tentukan harga jual optimal
          </Text>
        </View>

        <Card style={tw`mb-6 border border-gray-100 shadow-sm rounded-2xl`}>
          <Card.Content style={tw`p-5`}>
            <View style={tw`mb-5`}>
              <Text style={tw`text-sm font-medium text-gray-700 mb-3`}>
                Tipe Harga
              </Text>
              <View style={tw`flex-row`}>
                <TouchableOpacity
                  onPress={() => setPriceType("unit")}
                  style={tw.style(
                    `flex-1 mr-2 p-4 border rounded-xl items-center`,
                    priceType === "unit"
                      ? "border-rachel-purple bg-rachel-purple/5"
                      : "border-gray-200",
                  )}
                >
                  <Icon
                    name="cube-outline"
                    size={24}
                    color={priceType === "unit" ? "#7B61FF" : "#9CA3AF"}
                  />
                  <Text
                    style={tw.style(
                      `mt-2 font-medium`,
                      priceType === "unit"
                        ? "text-rachel-purple"
                        : "text-gray-600",
                    )}
                  >
                    Satuan
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setPriceType("package")}
                  style={tw.style(
                    `flex-1 p-4 border rounded-xl items-center`,
                    priceType === "package"
                      ? "border-rachel-purple bg-rachel-purple/5"
                      : "border-gray-200",
                  )}
                >
                  <Icon
                    name="package-variant"
                    size={24}
                    color={priceType === "package" ? "#7B61FF" : "#9CA3AF"}
                  />
                  <Text
                    style={tw.style(
                      `mt-2 font-medium`,
                      priceType === "package"
                        ? "text-rachel-purple"
                        : "text-gray-600",
                    )}
                  >
                    Paket
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={tw`mb-6`}>
              <View style={tw`flex-row justify-between items-center mb-4`}>
                <Text style={tw`font-medium text-gray-800`}>
                  Metode Perhitungan
                </Text>
                <Switch
                  value={useCostPlus}
                  onValueChange={setUseCostPlus}
                  color="#7B61FF"
                />
              </View>

              {useCostPlus ? (
                <View>
                  <View style={tw`flex-row justify-between mb-2`}>
                    <Text style={tw`text-gray-700`}>Target Margin</Text>
                    <Text style={tw`font-bold text-rachel-purple`}>
                      {targetMargin}%
                    </Text>
                  </View>
                  <Slider
                    value={targetMargin}
                    onValueChange={(value) =>
                      setTargetMargin(Math.round(value[0]))
                    }
                    minimumValue={10}
                    maximumValue={100}
                    step={5}
                    minimumTrackTintColor="#7B61FF"
                    maximumTrackTintColor="#E5E7EB"
                    thumbTintColor="#7B61FF"
                    containerStyle={tw`h-8`}
                  />
                </View>
              ) : (
                <View>
                  <View style={tw`flex-row justify-between mb-2`}>
                    <Text style={tw`text-gray-700`}>Target Markup</Text>
                    <Text style={tw`font-bold text-rachel-purple`}>
                      {targetMarkup}%
                    </Text>
                  </View>
                  <Slider
                    value={targetMarkup}
                    onValueChange={(value) =>
                      setTargetMarkup(Math.round(value[0]))
                    }
                    minimumValue={10}
                    maximumValue={300}
                    step={10}
                    minimumTrackTintColor="#7B61FF"
                    maximumTrackTintColor="#E5E7EB"
                    thumbTintColor="#7B61FF"
                    containerStyle={tw`h-8`}
                  />
                </View>
              )}
            </View>

            {/* Manual Price Input */}
            <View style={tw`mb-6`}>
              <Text style={tw`text-sm font-medium text-gray-700 mb-3`}>
                Harga Manual
              </Text>
              <TextInput
                value={
                  (product.sellingPrice || 0) === 0
                    ? ""
                    : product.sellingPrice?.toString()
                }
                onChangeText={(text) => {
                  const newPrice = parseFloat(text) || 0;
                  const newMargin = businessCalculations.calculateMargin(
                    totalCost,
                    newPrice,
                  );
                  setProduct({
                    ...product,
                    sellingPrice: newPrice,
                    margin: newMargin,
                  });
                }}
                mode="flat"
                keyboardType="numeric"
                placeholder="Masukkan harga jual"
                style={tw`bg-gray-50 rounded-lg`}
                left={<TextInput.Icon icon="currency-usd" color="#9CA3AF" />}
                underlineColor="transparent"
                activeUnderlineColor="#7B61FF"
              />
            </View>
          </Card.Content>
        </Card>

        {/* Price Recommendations */}
        <Text style={tw`text-lg font-semibold text-gray-800 mb-4`}>
          Rekomendasi Harga
        </Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={tw`mb-6`}
        >
          <View style={tw`flex-row`}>
            {priceRecommendations.map((rec, index) => (
              <TouchableOpacity
                key={index}
                onPress={() => {
                  setProduct((prev) => ({
                    ...prev,
                    sellingPrice: rec.price,
                    margin: rec.margin,
                  }));
                  setTargetMargin(Math.round(rec.margin));
                }}
                style={tw.style(
                  `w-48 p-5 border rounded-2xl mr-4`,
                  product.sellingPrice === rec.price
                    ? "border-rachel-purple bg-gradient-to-br from-rachel-purple/5 to-white"
                    : "border-gray-200 bg-white",
                )}
              >
                <View style={tw`mb-4`}>
                  <Text style={tw`font-bold text-gray-800 text-lg mb-1`}>
                    {rec.name}
                  </Text>
                  <Text style={tw`text-gray-500 text-sm`}>
                    {rec.description}
                  </Text>
                </View>
                <Text style={tw`text-2xl font-bold text-rachel-purple mb-3`}>
                  Rp {rec.price.toLocaleString("id-ID")}
                </Text>
                <View style={tw`flex-row justify-between`}>
                  <View style={tw`px-3 py-1 bg-${rec.color}/10 rounded-full`}>
                    <Text style={tw`text-${rec.color} font-medium text-sm`}>
                      {rec.margin}%
                    </Text>
                  </View>
                  <Text style={tw`text-gray-600 text-sm`}>
                    Profit:{" "}
                    <Text style={tw`font-bold text-rachel-green`}>
                      Rp {rec.profit.toLocaleString()}
                    </Text>
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        {/* Price Packages */}
        {priceType === "package" && (
          <Card style={tw`mb-6 border border-gray-100 shadow-sm rounded-2xl`}>
            <Card.Content style={tw`p-5`}>
              <Text style={tw`font-bold text-gray-800 mb-4`}>Harga Paket</Text>
              {pricePackages.map((pkg, index) => (
                <TouchableOpacity
                  key={index}
                  onPress={() => {
                    setProduct((prev) => ({
                      ...prev,
                      sellingPrice: pkg.price,
                      margin: pkg.margin,
                    }));
                  }}
                  style={tw.style(
                    `p-4 border rounded-xl mb-3`,
                    product.sellingPrice === pkg.price
                      ? "border-rachel-purple bg-rachel-purple/5"
                      : "border-gray-200",
                  )}
                >
                  <View style={tw`flex-row justify-between items-center mb-2`}>
                    <View>
                      <Text style={tw`font-bold text-gray-800`}>
                        {pkg.name}
                      </Text>
                      <Text style={tw`text-gray-600 text-sm`}>
                        {pkg.quantity} unit
                      </Text>
                    </View>
                    <Text style={tw`text-xl font-bold text-rachel-purple`}>
                      Rp {pkg.price.toLocaleString("id-ID")}
                    </Text>
                  </View>
                  <View style={tw`flex-row justify-between`}>
                    <Text style={tw`text-gray-600 text-sm`}>
                      Rp {Math.round(pkg.price / pkg.quantity).toLocaleString()}
                      /unit
                    </Text>
                    <View
                      style={tw.style(
                        `px-3 py-1 rounded-full`,
                        pkg.margin >= 40
                          ? "bg-rachel-green/10"
                          : pkg.margin >= 30
                            ? "bg-rachel-yellow/10"
                            : "bg-rachel-pink/10",
                      )}
                    >
                      <Text
                        style={tw.style(
                          `font-bold text-sm`,
                          pkg.margin >= 40
                            ? "text-rachel-green"
                            : pkg.margin >= 30
                              ? "text-rachel-yellow"
                              : "text-rachel-pink",
                        )}
                      >
                        {pkg.margin.toFixed(1)}%
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </Card.Content>
          </Card>
        )}

        {/* Margin Indicator */}
        <Card style={tw`mb-8 border border-gray-100 shadow-sm rounded-2xl`}>
          <Card.Content style={tw`p-5`}>
            <View style={tw`flex-row justify-between items-center mb-4`}>
              <Text style={tw`font-bold text-gray-800`}>Analisis Margin</Text>
              <View style={tw`flex-row items-center`}>
                <View
                  style={tw.style(
                    `w-3 h-3 rounded-full mr-2`,
                    isMarginInRange ? "bg-rachel-green" : "bg-rachel-yellow",
                  )}
                />
                <Text
                  style={tw.style(
                    `font-bold text-sm`,
                    isMarginInRange
                      ? "text-rachel-green"
                      : "text-rachel-yellow",
                  )}
                >
                  {isMarginInRange ? "OPTIMAL" : "PERHATIKAN"}
                </Text>
              </View>
            </View>

            <View style={tw`h-3 bg-gray-100 rounded-full mb-4 overflow-hidden`}>
              <View
                style={[
                  tw.style(
                    `h-full rounded-full`,
                    margin >= 70
                      ? "bg-gradient-to-r from-rachel-green to-rachel-green-dark"
                      : margin >= 50
                        ? "bg-gradient-to-r from-rachel-blue to-rachel-purple"
                        : margin >= 30
                          ? "bg-gradient-to-r from-rachel-yellow to-rachel-orange"
                          : "bg-gradient-to-r from-rachel-pink to-rachel-peach",
                  ),
                  { width: `${Math.min(margin, 100)}%` },
                ]}
              />
            </View>

            <View style={tw`flex-row justify-between`}>
              <Text style={tw`text-xs text-gray-500`}>0%</Text>
              <Text style={tw`text-xs text-gray-500`}>30%</Text>
              <Text style={tw`text-xs text-gray-500`}>50%</Text>
              <Text style={tw`text-xs text-gray-500`}>70%+</Text>
            </View>
          </Card.Content>
        </Card>

        <View style={tw`flex-row`}>
          <TouchableOpacity
            onPress={handlePrevStep}
            style={tw`flex-1 mr-3 py-4 border border-gray-300 rounded-xl items-center`}
          >
            <Text style={tw`text-gray-700 font-medium`}>Kembali</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleNextStep}
            style={tw.style(
              `flex-1 py-4 rounded-xl items-center`,
              (product.sellingPrice || 0) <= 0
                ? "bg-gray-200"
                : "bg-gradient-to-r from-rachel-purple to-rachel-purple-dark shadow-lg",
            )}
            disabled={(product.sellingPrice || 0) <= 0}
          >
            <Text style={tw`text-white font-medium`}>Lanjut ke Target</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    );
  };

  const renderStep4 = () => {
    const profitPerUnit =
      (product.sellingPrice || 0) - (product.costPerUnit || 0);
    const monthlyProfit = profitPerUnit * (product.targetSales || 0);
    const dailyTarget = Math.ceil((product.targetSales || 0) / 30);

    return (
      <Animated.View entering={FadeIn.duration(600)} style={tw`p-6`}>
        <View style={tw`mb-8`}>
          <Text style={tw`text-3xl font-bold text-gray-900 mb-2`}>
            Target & Simulasi
          </Text>
          <Text style={tw`text-gray-500 text-base`}>
            Langkah 4: Tetapkan target penjualan
          </Text>
        </View>

        <Card style={tw`mb-6 border border-gray-100 shadow-sm rounded-2xl`}>
          <Card.Content style={tw`p-5`}>
            <Text style={tw`font-bold text-gray-800 mb-4`}>
              Target Penjualan per Bulan
            </Text>
            <View style={tw`flex-row items-center mb-6`}>
              <View style={tw`flex-1 mr-4`}>
                <TextInput
                  value={(product.targetSales || 0).toString()}
                  onChangeText={(text) =>
                    setProduct({ ...product, targetSales: parseInt(text) || 0 })
                  }
                  mode="flat"
                  keyboardType="numeric"
                  placeholder="Contoh: 100"
                  style={tw`bg-gray-50 rounded-lg`}
                  left={<TextInput.Affix text="Unit" />}
                  underlineColor="transparent"
                  activeUnderlineColor="#7B61FF"
                />
              </View>
              <View style={tw`items-center`}>
                <View
                  style={tw`w-14 h-14 rounded-full bg-rachel-blue/10 items-center justify-center`}
                >
                  <Text style={tw`text-2xl font-bold text-rachel-blue`}>
                    {dailyTarget}
                  </Text>
                </View>
                <Text style={tw`text-gray-600 text-xs mt-1`}>unit/hari</Text>
              </View>
            </View>

            {/* Profit Summary */}
            <View style={tw`space-y-4 mb-6`}>
              <View
                style={tw`flex-row justify-between items-center py-3 border-b border-gray-100`}
              >
                <Text style={tw`text-gray-600`}>Modal per Unit</Text>
                <Text style={tw`font-bold`}>
                  Rp {(product.costPerUnit || 0).toLocaleString("id-ID")}
                </Text>
              </View>
              <View
                style={tw`flex-row justify-between items-center py-3 border-b border-gray-100`}
              >
                <Text style={tw`text-gray-600`}>Harga Jual</Text>
                <Text style={tw`font-bold text-rachel-purple`}>
                  Rp {(product.sellingPrice || 0).toLocaleString("id-ID")}
                </Text>
              </View>
              <View
                style={tw`flex-row justify-between items-center py-3 border-b border-gray-100`}
              >
                <Text style={tw`text-gray-600`}>Profit per Unit</Text>
                <Text style={tw`font-bold text-rachel-green`}>
                  Rp {profitPerUnit.toLocaleString("id-ID")}
                </Text>
              </View>
              <View style={tw`flex-row justify-between items-center py-3`}>
                <Text style={tw`text-gray-600`}>Margin</Text>
                <View style={tw`px-3 py-1 rounded-full bg-rachel-purple/10`}>
                  <Text style={tw`font-bold text-rachel-purple`}>
                    {(product.margin || 0).toFixed(1)}%
                  </Text>
                </View>
              </View>
            </View>

            {/* Monthly Projection */}
            <View
              style={tw`p-4 bg-gradient-to-r from-rachel-purple/5 to-rachel-blue/5 rounded-xl mb-4`}
            >
              <Text style={tw`text-center font-bold text-gray-800 mb-3`}>
                Proyeksi Bulanan
              </Text>
              <View style={tw`flex-row justify-between mb-2`}>
                <Text style={tw`text-gray-600`}>Target Penjualan:</Text>
                <Text style={tw`font-bold`}>{product.targetSales} unit</Text>
              </View>
              <View style={tw`flex-row justify-between mb-2`}>
                <Text style={tw`text-gray-600`}>Revenue Potensial:</Text>
                <Text style={tw`font-bold`}>
                  Rp{" "}
                  {(
                    (product.sellingPrice || 0) * (product.targetSales || 0)
                  ).toLocaleString("id-ID")}
                </Text>
              </View>
              <View style={tw`flex-row justify-between`}>
                <Text style={tw`text-gray-600`}>Profit Potensial:</Text>
                <Text style={tw`font-bold text-rachel-green`}>
                  Rp {monthlyProfit.toLocaleString("id-ID")}
                </Text>
              </View>
            </View>

            {/* Break Even */}
            <View
              style={tw`p-4 bg-gradient-to-r from-rachel-blue/5 to-rachel-green/5 rounded-xl`}
            >
              <Text style={tw`text-center font-bold text-gray-800 mb-2`}>
                Break Even Analysis
              </Text>
              <Text style={tw`text-gray-600 text-sm text-center`}>
                Butuh {Math.ceil((product.targetSales || 0) * 0.3)} unit bulan
                ini untuk balik modal
              </Text>
            </View>
          </Card.Content>
        </Card>

        {/* Advanced Settings */}
        <TouchableOpacity
          onPress={() => setShowAdvanced(!showAdvanced)}
          style={tw`flex-row items-center justify-center mb-4`}
        >
          <Icon
            name={showAdvanced ? "chevron-up" : "chevron-down"}
            size={20}
            color="#7B61FF"
          />
          <Text style={tw`ml-2 text-rachel-purple font-medium`}>
            {showAdvanced ? "Sembunyikan" : "Tampilkan"} pengaturan lanjutan
          </Text>
        </TouchableOpacity>

        {showAdvanced && (
          <Card style={tw`mb-6 border border-gray-100 shadow-sm rounded-2xl`}>
            <Card.Content style={tw`p-5`}>
              <Text style={tw`font-bold text-gray-800 mb-4`}>
                Pengaturan Lanjutan
              </Text>

              <View style={tw`space-y-4`}>
                <View>
                  <Text style={tw`text-gray-700 mb-2`}>
                    Minimum Stock Level
                  </Text>
                  <TextInput
                    mode="flat"
                    placeholder="Contoh: 10"
                    keyboardType="numeric"
                    style={tw`bg-gray-50 rounded-lg`}
                    left={<TextInput.Affix text="Unit" />}
                    underlineColor="transparent"
                    activeUnderlineColor="#7B61FF"
                  />
                </View>

                <View>
                  <Text style={tw`text-gray-700 mb-2`}>Reorder Quantity</Text>
                  <TextInput
                    mode="flat"
                    placeholder="Contoh: 50"
                    keyboardType="numeric"
                    style={tw`bg-gray-50 rounded-lg`}
                    left={<TextInput.Affix text="Unit" />}
                    underlineColor="transparent"
                    activeUnderlineColor="#7B61FF"
                  />
                </View>
              </View>
            </Card.Content>
          </Card>
        )}

        <View style={tw`flex-row`}>
          <TouchableOpacity
            onPress={handlePrevStep}
            style={tw`flex-1 mr-3 py-4 border border-gray-300 rounded-xl items-center`}
          >
            <Text style={tw`text-gray-700 font-medium`}>Kembali</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleSaveProduct}
            style={tw.style(
              `flex-1 py-4 rounded-xl items-center`,
              loading ||
                !product.name ||
                (product.costPerUnit || 0) <= 0 ||
                (product.sellingPrice || 0) <= 0
                ? "bg-gray-200"
                : "bg-gradient-to-r from-rachel-purple to-rachel-purple-dark shadow-lg",
            )}
            disabled={
              loading ||
              !product.name ||
              (product.costPerUnit || 0) <= 0 ||
              (product.sellingPrice || 0) <= 0
            }
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <View style={tw`flex-row items-center`}>
                <Icon
                  name="check-circle"
                  size={20}
                  color="white"
                  style={tw`mr-2`}
                />
                <Text style={tw`text-white font-medium`}>Simpan Produk</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </Animated.View>
    );
  };

  // === MAIN RENDER ===
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={tw`flex-1 bg-white`}
    >
      {/* Progress Header */}
      <View style={tw`px-6 pt-12 pb-6 bg-white border-b border-gray-100`}>
        <View style={tw`mb-6`}>
          <Text style={tw`text-2xl font-bold text-gray-900`}>
            Tambah Produk Baru
          </Text>
          <Text style={tw`text-gray-500 mt-1`}>Step {step} dari 4</Text>
        </View>

        {/* Modern Step Indicator */}
        <View style={tw`flex-row justify-between`}>
          {[1, 2, 3, 4].map((s) => (
            <View key={s} style={tw`items-center flex-1`}>
              <View
                style={tw.style(
                  `w-12 h-12 rounded-full items-center justify-center mb-2`,
                  s <= step
                    ? "bg-gradient-to-r from-rachel-purple to-rachel-purple-dark"
                    : "bg-gray-100",
                )}
              >
                <Icon
                  name={stepIcons[s - 1]}
                  size={20}
                  color={s <= step ? "white" : "#9CA3AF"}
                />
              </View>
              <Text
                style={tw.style(
                  `text-xs font-medium`,
                  s <= step ? "text-rachel-purple" : "text-gray-400",
                )}
              >
                {stepTitles[s - 1]}
              </Text>
              <Text style={tw`text-xs text-gray-400 text-center mt-1`}>
                {stepDescriptions[s - 1]}
              </Text>
            </View>
          ))}
        </View>

        {/* Progress Line */}
        <View style={tw`flex-row mt-4 px-3`}>
          <View style={tw`flex-1 h-1 bg-gray-200 rounded-full overflow-hidden`}>
            <View
              style={[
                tw`h-full rounded-full bg-gradient-to-r from-rachel-purple to-rachel-purple-light`,
                { width: `${(step - 1) * 33.33}%` },
              ]}
            />
          </View>
        </View>
      </View>

      <ScrollView style={tw`flex-1`} showsVerticalScrollIndicator={false}>
        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
        {step === 4 && renderStep4()}
      </ScrollView>

      {/* Snackbar */}
      <Snackbar
        visible={snackbarVisible}
        onDismiss={() => setSnackbarVisible(false)}
        duration={2000}
        style={tw`bg-gray-900 rounded-lg mx-4 mb-4`}
        action={{
          label: "Tutup",
          onPress: () => setSnackbarVisible(false),
        }}
      >
        <Text style={tw`text-white`}>{snackbarMessage}</Text>
      </Snackbar>
    </KeyboardAvoidingView>
  );
}
