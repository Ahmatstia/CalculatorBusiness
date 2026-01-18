import React, { useState, useEffect } from "react";
import {
  View,
  ScrollView,
  Text,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Dimensions,
} from "react-native";
import {
  TextInput,
  Card,
  SegmentedButtons,
  Snackbar,
  Divider,
  Chip,
  Switch,
  Modal,
  Portal,
  List,
  HelperText,
} from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { Slider } from "@miblanchard/react-native-slider";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInUp,
  Layout,
  SlideInRight,
  SlideInLeft,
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

type PriceType = "unit" | "package";

interface PricePackage {
  name: string;
  quantity: number;
  price: number;
  margin: number;
}

// Educational content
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

// Daftar kategori yang sering digunakan + custom option
const categoryOptions = [
  { value: "food", label: "🍔 Makanan" },
  { value: "drink", label: "🥤 Minuman" },
  { value: "dessert", label: "🍰 Dessert" },
  { value: "snack", label: "🍿 Snack" },
  { value: "bread", label: "🥐 Roti & Kue" },
  { value: "coffee", label: "☕ Kopi & Teh" },
  { value: "custom", label: "✏️ Custom" },
];

export default function AddProductScreen({ navigation }: any) {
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

  const [customCategory, setCustomCategory] = useState("");
  const [showCategoryModal, setShowCategoryModal] = useState(false);

  const [costItems, setCostItems] = useState<CostItem[]>([
    { id: generateId(), name: "Bahan Baku", cost: 0 },
    { id: generateId(), name: "Packaging", cost: 0 },
    { id: generateId(), name: "Tenaga Kerja", cost: 0 },
    { id: generateId(), name: "Overhead", cost: 0 },
  ]);

  // Pricing strategies - STATE DIPINDAHKAN KE LEVEL ATAS
  const [priceType, setPriceType] = useState<PriceType>("unit");
  const [useCostPlus, setUseCostPlus] = useState(true);
  const [targetMargin, setTargetMargin] = useState(50);
  const [targetMarkup, setTargetMarkup] = useState(100);
  const [pricePackages, setPricePackages] = useState<PricePackage[]>([
    { name: "Satuan", quantity: 1, price: 0, margin: 0 },
    { name: "Paket 6", quantity: 6, price: 0, margin: 0 },
    { name: "Paket 12", quantity: 12, price: 0, margin: 0 },
  ]);

  // STATE BARU UNTUK KALKULATOR SIMPLE - DIPINDAHKAN KE LEVEL ATAS
  const [calcMode, setCalcMode] = useState<"margin" | "markup" | "manual">(
    "margin",
  );
  const [marginValue, setMarginValue] = useState("50");
  const [markupValue, setMarkupValue] = useState("100");
  const [customPrice, setCustomPrice] = useState("");

  // UI State
  const [loading, setLoading] = useState(false);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState("");
  const [showTipIndex, setShowTipIndex] = useState(0);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // === EFFECTS ===
  useEffect(() => {
    const totalCost = costItems.reduce((sum, item) => sum + item.cost, 0);
    setProduct((prev) => ({ ...prev, costPerUnit: totalCost }));
  }, [costItems]);

  useEffect(() => {
    if (product.costPerUnit && product.costPerUnit > 0) {
      let calculatedPrice = 0;

      if (useCostPlus) {
        calculatedPrice = product.costPerUnit / (1 - targetMargin / 100);
      } else {
        calculatedPrice = product.costPerUnit * (1 + targetMarkup / 100);
      }

      const updatedPrice = Math.round(calculatedPrice / 100) * 100;
      const newMargin = businessCalculations.calculateMargin(
        product.costPerUnit,
        updatedPrice,
      );

      setProduct((prev) => ({
        ...prev,
        sellingPrice: updatedPrice,
        margin: newMargin,
      }));

      updatePackagePrices(product.costPerUnit, updatedPrice);
    }
  }, [product.costPerUnit, targetMargin, targetMarkup, useCostPlus]);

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
    if (quantity >= 12) return 0.85;
    if (quantity >= 6) return 0.9;
    if (quantity >= 3) return 0.95;
    return 1;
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
      price: Math.round(strategy.price / 100) * 100,
      profit: Math.round(strategy.price - cost),
    }));
  };

  const formatCurrency = (value: number) => {
    return value.toLocaleString("id-ID");
  };

  const handleCategorySelect = (value: string) => {
    if (value === "custom") {
      setShowCategoryModal(true);
    } else {
      setProduct({ ...product, category: value });
    }
  };

  const handleCustomCategorySave = () => {
    if (customCategory.trim()) {
      setProduct({ ...product, category: customCategory.trim() });
      setShowCategoryModal(false);
      setCustomCategory("");
    }
  };

  const handleNextStep = () => {
    if (step === 1) {
      if (!product.name?.trim()) {
        showSnackbar("Kasih nama dulu produknya ya!");
        return;
      }
      if (!product.category) {
        showSnackbar("Pilih atau isi kategori produk");
        return;
      }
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
    if (!product.name?.trim()) {
      showSnackbar("Nama produk belum diisi");
      return;
    }

    if (!product.category) {
      showSnackbar("Kategori produk belum diisi");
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
        name: product.name,
        category: product.category,
        costPerUnit: product.costPerUnit || 0,
        sellingPrice: product.sellingPrice || 0,
        margin: product.margin || 0,
        targetSales: product.targetSales || 50,
        createdAt: new Date(),
        notes: product.notes || "",
      };

      await storage.saveProduct(fullProduct);

      showSnackbar(`✅ "${product.name}" berhasil disimpan!`);

      setTimeout(() => {
        resetForm();
        setLoading(false);
        navigation.goBack();
      }, 1500);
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
    // Reset state kalkulator simple juga
    setCalcMode("margin");
    setMarginValue("50");
    setMarkupValue("100");
    setCustomPrice("");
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

  const getCategoryMarginRange = () => {
    const cat = product.category?.toLowerCase() || "";
    if (cat.includes("makanan") || cat === "food") return { min: 50, max: 70 };
    if (cat.includes("minuman") || cat === "drink") return { min: 60, max: 80 };
    if (cat.includes("dessert")) return { min: 60, max: 100 };
    if (cat.includes("snack")) return { min: 40, max: 60 };
    if (cat.includes("kopi") || cat.includes("coffee"))
      return { min: 70, max: 90 };
    if (cat.includes("roti") || cat.includes("bread"))
      return { min: 50, max: 70 };
    return { min: 50, max: 70 };
  };

  // Step data
  const stepIcons = ["tag-plus", "calculator", "currency-usd", "target"];
  const stepTitles = ["Identitas", "Biaya", "Harga", "Target"];
  const stepDescriptions = [
    "Isi detail produk",
    "Hitung modal per unit",
    "Tentukan harga jual",
    "Set target penjualan",
  ];

  // Helper function untuk warna
  const getColorStyle = (color: string, opacity: number = 1) => {
    const colors: Record<string, string> = {
      "rachel-purple": "#7B61FF",
      "rachel-purple-light": "#9D8AFF",
      "rachel-purple-dark": "#5A42CC",
      "rachel-blue": "#5AC8FA",
      "rachel-green": "#4CD964",
      "rachel-orange": "#FF9500",
      "rachel-yellow": "#FFCC00",
      "rachel-pink": "#FF2D55",
      "rachel-peach": "#FF9E7D",
    };

    const hex = colors[color] || colors["rachel-purple"];
    if (opacity === 1) return hex;

    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${opacity})`;
  };

  // === RENDER FUNCTIONS ===
  const renderEducationalTip = () => {
    const tip = relevantTips[showTipIndex];

    return (
      <Animated.View
        entering={FadeInDown.duration(500)}
        layout={Layout.springify()}
        style={tw`mb-6 p-4 rounded-2xl bg-rachel-purple/5 border border-rachel-purple/10`}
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
            style={tw`bg-white border border-gray-200`}
          >
            {tip.category}
          </Chip>
          <View style={tw`flex-row`}>
            {relevantTips.map((_, idx) => (
              <View
                key={idx}
                style={tw`w-2 h-2 rounded-full mx-1 ${idx === showTipIndex ? "bg-rachel-purple" : "bg-gray-200"}`}
              />
            ))}
          </View>
        </View>
      </Animated.View>
    );
  };

  const renderStep1 = () => (
    <Animated.View entering={SlideInRight.duration(400)} style={tw`p-6`}>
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
              mode="outlined"
              placeholder="Contoh: Brownies Coklat Keju"
              style={tw`bg-white`}
              outlineColor="#E5E7EB"
              activeOutlineColor="#7B61FF"
              left={<TextInput.Icon icon="tag" color="#9CA3AF" />}
              theme={{ roundness: 10 }}
            />
          </View>

          <View style={tw`mb-5`}>
            <Text style={tw`text-sm font-medium text-gray-700 mb-3`}>
              Kategori
            </Text>
            <View style={tw`flex-row flex-wrap gap-2`}>
              {categoryOptions.map((cat) => (
                <TouchableOpacity
                  key={cat.value}
                  onPress={() => handleCategorySelect(cat.value)}
                  style={tw`px-4 py-3 rounded-lg border ${
                    product.category === cat.value ||
                    (cat.value === "custom" &&
                      !categoryOptions.some(
                        (c) => c.value === product.category,
                      ))
                      ? "border-rachel-purple bg-rachel-purple/10"
                      : "border-gray-200 bg-white"
                  }`}
                >
                  <Text
                    style={tw`${product.category === cat.value || (cat.value === "custom" && !categoryOptions.some((c) => c.value === product.category)) ? "text-rachel-purple font-semibold" : "text-gray-700"}`}
                  >
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            {product.category &&
              !categoryOptions.some((c) => c.value === product.category) && (
                <View
                  style={tw`mt-4 p-3 bg-rachel-green/10 rounded-lg border border-rachel-green/20`}
                >
                  <Text style={tw`text-rachel-green font-medium`}>
                    Kategori: {product.category}
                  </Text>
                </View>
              )}
          </View>

          <View>
            <Text style={tw`text-sm font-medium text-gray-700 mb-2`}>
              Catatan (Opsional)
            </Text>
            <TextInput
              value={product.notes || ""}
              onChangeText={(text) => setProduct({ ...product, notes: text })}
              mode="outlined"
              placeholder="Deskripsi atau catatan khusus..."
              style={tw`bg-white`}
              multiline
              numberOfLines={3}
              outlineColor="#E5E7EB"
              activeOutlineColor="#7B61FF"
              left={<TextInput.Icon icon="note-text" color="#9CA3AF" />}
              theme={{ roundness: 10 }}
            />
          </View>
        </Card.Content>
      </Card>

      <TouchableOpacity
        onPress={handleNextStep}
        style={tw`py-4 rounded-xl shadow-lg ${product.name ? "bg-rachel-purple" : "bg-gray-200"}`}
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
      <Animated.View entering={SlideInRight.duration(400)} style={tw`p-6`}>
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
            <Text style={tw`font-bold text-gray-800 mb-4`}>
              Rincian Biaya per Unit
            </Text>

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
                    mode="outlined"
                    placeholder="Jenis biaya"
                    outlineColor="#E5E7EB"
                    activeOutlineColor="#7B61FF"
                    theme={{ roundness: 8 }}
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
                    style={tw`w-32 bg-gray-50 rounded-lg`}
                    mode="outlined"
                    placeholder="0"
                    keyboardType="numeric"
                    outlineColor="#E5E7EB"
                    activeOutlineColor="#7B61FF"
                    theme={{ roundness: 8 }}
                    left={<TextInput.Affix text="Rp" />}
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
            <View style={tw`p-4 rounded-xl bg-rachel-purple/5`}>
              <View style={tw`flex-row justify-between items-center`}>
                <View>
                  <Text style={tw`text-gray-600 text-sm`}>
                    Total Modal per Unit
                  </Text>
                  <Text style={tw`text-2xl font-bold text-rachel-purple`}>
                    Rp {formatCurrency(totalCost)}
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
            style={tw`flex-1 py-4 rounded-xl items-center ${totalCost > 0 ? "bg-rachel-purple" : "bg-gray-200"}`}
            disabled={totalCost <= 0}
          >
            <Text
              style={tw`font-medium ${totalCost > 0 ? "text-white" : "text-gray-500"}`}
            >
              Lanjut ke Harga
            </Text>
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

    // HAPUS SEMUA useState DI SINI - SUDAH DIPINDAHKAN KE LEVEL ATAS

    // Hitung harga berdasarkan margin
    const calculatePriceFromMargin = () => {
      const cost = totalCost;
      const margin = parseFloat(marginValue) / 100;

      if (cost <= 0 || margin >= 1) {
        showSnackbar("Modal harus > 0 dan margin < 100%");
        return 0;
      }

      const price = cost / (1 - margin);
      return Math.round(price / 100) * 100; // Bulatkan ke 100
    };

    // Hitung harga berdasarkan markup
    const calculatePriceFromMarkup = () => {
      const cost = totalCost;
      const markup = parseFloat(markupValue) / 100;

      if (cost <= 0) {
        showSnackbar("Modal harus > 0");
        return 0;
      }

      const price = cost * (1 + markup);
      return Math.round(price / 100) * 100; // Bulatkan ke 100
    };

    // Fungsi untuk apply harga
    const applyPrice = (price: number) => {
      const newMargin = businessCalculations.calculateMargin(totalCost, price);
      setProduct({
        ...product,
        sellingPrice: price,
        margin: newMargin,
      });
    };

    // Fungsi untuk handle change mode
    const handleCalcModeChange = (value: string) => {
      setCalcMode(value as any);
      // Reset custom price saat ganti mode
      if (value !== "manual") {
        setCustomPrice("");
      }
    };

    // Fungsi untuk handle custom price change
    const handleCustomPriceChange = (text: string) => {
      // Hanya angka
      const cleaned = text.replace(/[^0-9]/g, "");
      setCustomPrice(cleaned);
      if (cleaned) {
        const price = parseInt(cleaned);
        const newMargin = businessCalculations.calculateMargin(
          totalCost,
          price,
        );
        setProduct({
          ...product,
          sellingPrice: price,
          margin: newMargin,
        });
      }
    };

    return (
      <Animated.View entering={FadeIn.duration(600)} style={tw`p-6`}>
        <View style={tw`mb-8`}>
          <Text style={tw`text-3xl font-bold text-gray-900 mb-2`}>
            Atur Harga Jual
          </Text>
          <Text style={tw`text-gray-500 text-base`}>
            Langkah 3: Tentukan harga jual yang optimal
          </Text>
        </View>

        {/* Ringkasan Modal */}
        <Card style={tw`mb-6 border border-gray-100 shadow-sm rounded-2xl`}>
          <Card.Content style={tw`p-5`}>
            <View style={tw`flex-row justify-between items-center mb-4`}>
              <View>
                <Text style={tw`text-sm text-gray-600`}>
                  Total Modal per Unit
                </Text>
                <Text style={tw`text-2xl font-bold text-gray-900`}>
                  Rp {formatCurrency(totalCost)}
                </Text>
              </View>
              <View
                style={tw`w-10 h-10 rounded-full bg-rachel-purple/10 items-center justify-center`}
              >
                <Icon name="calculator" size={20} color="#7B61FF" />
              </View>
            </View>
            <View style={tw`p-3 bg-gray-50 rounded-lg`}>
              <Text style={tw`text-sm text-gray-600 text-center`}>
                💡 <Text style={tw`font-medium`}>Tips:</Text> Margin ideal untuk{" "}
                {product.category === "food"
                  ? "makanan"
                  : product.category === "drink"
                    ? "minuman"
                    : product.category === "dessert"
                      ? "dessert"
                      : product.category === "snack"
                        ? "snack"
                        : "produk ini"}{" "}
                adalah {marginRange.min}% - {marginRange.max}%
              </Text>
            </View>
          </Card.Content>
        </Card>

        {/* Mode Kalkulator */}
        <Card style={tw`mb-6 border border-gray-100 shadow-sm rounded-2xl`}>
          <Card.Content style={tw`p-5`}>
            <Text style={tw`text-lg font-semibold text-gray-800 mb-4`}>
              Cara Hitung Harga
            </Text>

            <View style={tw`mb-6`}>
              <SegmentedButtons
                value={calcMode}
                onValueChange={handleCalcModeChange}
                buttons={[
                  { value: "margin", label: "Dari Margin", icon: "percent" },
                  {
                    value: "markup",
                    label: "Dari Markup",
                    icon: "trending-up",
                  },
                  { value: "manual", label: "Manual", icon: "pencil" },
                ]}
                style={tw`mb-4`}
                theme={{ colors: { secondary: "#7B61FF" } }}
              />
            </View>

            {/* MODE MARGIN */}
            {calcMode === "margin" && (
              <View style={tw`space-y-4`}>
                <View>
                  <View style={tw`flex-row justify-between mb-2`}>
                    <Text style={tw`text-sm font-medium text-gray-700`}>
                      Target Margin Profit
                    </Text>
                    <Text style={tw`font-bold text-rachel-purple`}>
                      {marginValue}%
                    </Text>
                  </View>
                  <Slider
                    value={parseFloat(marginValue)}
                    onValueChange={(value) =>
                      setMarginValue(Math.round(value[0]).toString())
                    }
                    minimumValue={10}
                    maximumValue={90}
                    step={5}
                    minimumTrackTintColor="#7B61FF"
                    maximumTrackTintColor="#E5E7EB"
                    thumbTintColor="#7B61FF"
                    containerStyle={tw`h-8`}
                  />
                  <View style={tw`flex-row justify-between mt-1 px-1`}>
                    <Text style={tw`text-xs text-gray-500`}>10%</Text>
                    <Text style={tw`text-xs text-gray-500`}>50%</Text>
                    <Text style={tw`text-xs text-gray-500`}>90%</Text>
                  </View>
                  <HelperText type="info" style={tw`mt-2`}>
                    Margin = Profit ÷ Harga Jual
                  </HelperText>
                </View>

                <View
                  style={tw`mt-4 p-4 bg-rachel-purple/5 rounded-xl border border-rachel-purple/20`}
                >
                  <Text style={tw`text-center text-gray-600 mb-2`}>
                    Harga Jual yang Disarankan
                  </Text>
                  <Text
                    style={tw`text-center text-2xl font-bold text-rachel-purple mb-3`}
                  >
                    Rp {formatCurrency(calculatePriceFromMargin())}
                  </Text>
                  <TouchableOpacity
                    onPress={() => applyPrice(calculatePriceFromMargin())}
                    style={tw`py-2 bg-rachel-purple rounded-lg`}
                  >
                    <Text style={tw`text-white text-center font-medium`}>
                      Gunakan Harga Ini
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* MODE MARKUP */}
            {calcMode === "markup" && (
              <View style={tw`space-y-4`}>
                <View>
                  <View style={tw`flex-row justify-between mb-2`}>
                    <Text style={tw`text-sm font-medium text-gray-700`}>
                      Target Markup Profit
                    </Text>
                    <Text style={tw`font-bold text-rachel-purple`}>
                      {markupValue}%
                    </Text>
                  </View>
                  <Slider
                    value={parseFloat(markupValue)}
                    onValueChange={(value) =>
                      setMarkupValue(Math.round(value[0]).toString())
                    }
                    minimumValue={10}
                    maximumValue={200}
                    step={10}
                    minimumTrackTintColor="#7B61FF"
                    maximumTrackTintColor="#E5E7EB"
                    thumbTintColor="#7B61FF"
                    containerStyle={tw`h-8`}
                  />
                  <View style={tw`flex-row justify-between mt-1 px-1`}>
                    <Text style={tw`text-xs text-gray-500`}>10%</Text>
                    <Text style={tw`text-xs text-gray-500`}>100%</Text>
                    <Text style={tw`text-xs text-gray-500`}>200%</Text>
                  </View>
                  <HelperText type="info" style={tw`mt-2`}>
                    Markup = Profit ÷ Modal
                  </HelperText>
                </View>

                <View
                  style={tw`mt-4 p-4 bg-rachel-purple/5 rounded-xl border border-rachel-purple/20`}
                >
                  <Text style={tw`text-center text-gray-600 mb-2`}>
                    Harga Jual yang Disarankan
                  </Text>
                  <Text
                    style={tw`text-center text-2xl font-bold text-rachel-purple mb-3`}
                  >
                    Rp {formatCurrency(calculatePriceFromMarkup())}
                  </Text>
                  <TouchableOpacity
                    onPress={() => applyPrice(calculatePriceFromMarkup())}
                    style={tw`py-2 bg-rachel-purple rounded-lg`}
                  >
                    <Text style={tw`text-white text-center font-medium`}>
                      Gunakan Harga Ini
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* MODE MANUAL */}
            {calcMode === "manual" && (
              <View style={tw`space-y-4`}>
                <View>
                  <Text style={tw`text-sm font-medium text-gray-700 mb-2`}>
                    Masukkan Harga Manual
                  </Text>
                  <TextInput
                    value={customPrice}
                    onChangeText={handleCustomPriceChange}
                    mode="outlined"
                    keyboardType="numeric"
                    placeholder="Contoh: 15000"
                    style={tw`bg-white`}
                    outlineColor="#E5E7EB"
                    activeOutlineColor="#7B61FF"
                    left={<TextInput.Affix text="Rp" />}
                    theme={{ roundness: 10 }}
                  />
                  <HelperText type="info" style={tw`mt-1`}>
                    Langsung ketik harga jual yang Anda inginkan
                  </HelperText>
                </View>

                {customPrice && (
                  <View style={tw`p-4 bg-gray-50 rounded-xl`}>
                    <Text
                      style={tw`text-center font-medium text-gray-700 mb-2`}
                    >
                      Analisis Harga Anda
                    </Text>
                    <View style={tw`flex-row justify-between mb-1`}>
                      <Text style={tw`text-gray-600`}>Modal:</Text>
                      <Text style={tw`font-medium`}>
                        Rp {formatCurrency(totalCost)}
                      </Text>
                    </View>
                    <View style={tw`flex-row justify-between mb-1`}>
                      <Text style={tw`text-gray-600`}>Harga Jual:</Text>
                      <Text style={tw`font-medium text-rachel-purple`}>
                        Rp {parseInt(customPrice).toLocaleString("id-ID")}
                      </Text>
                    </View>
                    <View style={tw`flex-row justify-between mb-1`}>
                      <Text style={tw`text-gray-600`}>Profit per Unit:</Text>
                      <Text
                        style={tw`font-medium ${parseInt(customPrice) - totalCost >= 0 ? "text-rachel-green" : "text-rachel-pink"}`}
                      >
                        Rp {formatCurrency(parseInt(customPrice) - totalCost)}
                      </Text>
                    </View>
                    <View style={tw`flex-row justify-between`}>
                      <Text style={tw`text-gray-600`}>Margin:</Text>
                      <View
                        style={tw`px-3 py-1 rounded-full ${margin >= marginRange.min && margin <= marginRange.max ? "bg-rachel-green/10" : "bg-rachel-yellow/10"}`}
                      >
                        <Text
                          style={tw`font-medium ${margin >= marginRange.min && margin <= marginRange.max ? "text-rachel-green" : "text-rachel-yellow"}`}
                        >
                          {margin.toFixed(1)}%
                        </Text>
                      </View>
                    </View>
                  </View>
                )}
              </View>
            )}
          </Card.Content>
        </Card>

        {/* Rekomendasi Harga Cepat */}
        <Text style={tw`text-lg font-semibold text-gray-800 mb-4`}>
          Rekomendasi Harga Cepat
        </Text>

        <View style={tw`flex-row flex-wrap gap-3 mb-6`}>
          {[
            { label: "Harga Murah", margin: 30, color: "rachel-blue" },
            { label: "Standar", margin: 50, color: "rachel-purple" },
            { label: "Premium", margin: 60, color: "rachel-green" },
            { label: "Lumayan", margin: 40, color: "rachel-peach" },
            { label: "Tinggi", margin: 70, color: "rachel-orange" },
          ].map((rec) => {
            const price = totalCost / (1 - rec.margin / 100);
            const roundedPrice = Math.round(price / 100) * 100;

            return (
              <TouchableOpacity
                key={rec.label}
                onPress={() => {
                  setMarginValue(rec.margin.toString());
                  setCalcMode("margin");
                  applyPrice(roundedPrice);
                }}
                style={tw`flex-1 min-w-[45%] p-4 border rounded-xl ${product.sellingPrice === roundedPrice ? "border-rachel-purple bg-rachel-purple/5" : "border-gray-200 bg-white"}`}
              >
                <Text style={tw`font-bold text-gray-800 mb-1`}>
                  {rec.label}
                </Text>
                <Text style={tw`text-lg font-bold text-${rec.color} mb-2`}>
                  Rp {formatCurrency(roundedPrice)}
                </Text>
                <View style={tw`px-2 py-1 bg-gray-100 rounded-full self-start`}>
                  <Text style={tw`text-xs font-medium text-gray-600`}>
                    {rec.margin}% margin
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Paket Harga (Opsional) */}
        <TouchableOpacity
          onPress={() =>
            setPriceType(priceType === "unit" ? "package" : "unit")
          }
          style={tw`flex-row items-center justify-center mb-4`}
        >
          <Icon
            name={priceType === "package" ? "package-variant" : "cube-outline"}
            size={20}
            color="#7B61FF"
          />
          <Text style={tw`ml-2 text-rachel-purple font-medium`}>
            {priceType === "unit" ? "Tampilkan" : "Sembunyikan"} harga paket
          </Text>
        </TouchableOpacity>

        {priceType === "package" && (
          <Card style={tw`mb-6 border border-gray-100 shadow-sm rounded-2xl`}>
            <Card.Content style={tw`p-5`}>
              <Text style={tw`font-bold text-gray-800 mb-4`}>Harga Paket</Text>
              {pricePackages.map((pkg, index) => (
                <TouchableOpacity
                  key={index}
                  onPress={() => applyPrice(pkg.price)}
                  style={tw`p-4 border rounded-xl mb-3 ${product.sellingPrice === pkg.price ? "border-rachel-purple bg-rachel-purple/5" : "border-gray-200"}`}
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
                      Rp {formatCurrency(pkg.price)}
                    </Text>
                  </View>
                  <View style={tw`flex-row justify-between`}>
                    <Text style={tw`text-gray-600 text-sm`}>
                      Rp {formatCurrency(Math.round(pkg.price / pkg.quantity))}
                      /unit
                    </Text>
                    <View
                      style={tw`px-3 py-1 rounded-full ${pkg.margin >= 40 ? "bg-rachel-green/10" : pkg.margin >= 30 ? "bg-rachel-yellow/10" : "bg-rachel-pink/10"}`}
                    >
                      <Text
                        style={tw`font-bold text-sm ${pkg.margin >= 40 ? "text-rachel-green" : pkg.margin >= 30 ? "text-rachel-yellow" : "text-rachel-pink"}`}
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
              <Text style={tw`font-bold text-gray-800`}>
                Status Margin Anda
              </Text>
              <View style={tw`flex-row items-center`}>
                <View
                  style={tw`w-3 h-3 rounded-full mr-2 ${isMarginInRange ? "bg-rachel-green" : "bg-rachel-yellow"}`}
                />
                <Text
                  style={tw`font-bold text-sm ${isMarginInRange ? "text-rachel-green" : "text-rachel-yellow"}`}
                >
                  {isMarginInRange ? "OPTIMAL" : "PERHATIKAN"}
                </Text>
              </View>
            </View>

            <View style={tw`h-3 bg-gray-100 rounded-full mb-4 overflow-hidden`}>
              <View
                style={[
                  tw`h-full rounded-full`,
                  {
                    width: `${Math.min(margin, 100)}%`,
                    backgroundColor:
                      margin >= 70
                        ? getColorStyle("rachel-green")
                        : margin >= 50
                          ? getColorStyle("rachel-blue")
                          : margin >= 30
                            ? getColorStyle("rachel-yellow")
                            : getColorStyle("rachel-pink"),
                  },
                ]}
              />
            </View>

            <View style={tw`flex-row justify-between`}>
              <Text style={tw`text-xs text-gray-500`}>0% (Rugi)</Text>
              <Text style={tw`text-xs text-gray-500`}>30% (Minimal)</Text>
              <Text style={tw`text-xs text-gray-500`}>50% (Ideal)</Text>
              <Text style={tw`text-xs text-gray-500`}>70%+ (Premium)</Text>
            </View>
          </Card.Content>
        </Card>

        {/* Tombol Navigasi */}
        <View style={tw`flex-row`}>
          <TouchableOpacity
            onPress={handlePrevStep}
            style={tw`flex-1 mr-3 py-4 border border-gray-300 rounded-xl items-center`}
          >
            <Text style={tw`text-gray-700 font-medium`}>Kembali</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleNextStep}
            style={tw`flex-1 py-4 rounded-xl items-center ${(product.sellingPrice || 0) > 0 ? "bg-rachel-purple" : "bg-gray-200"}`}
            disabled={(product.sellingPrice || 0) <= 0}
          >
            <Text
              style={tw`font-medium ${(product.sellingPrice || 0) > 0 ? "text-white" : "text-gray-500"}`}
            >
              Lanjut ke Target
            </Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    );
  };

  const renderStep4 = () => {
    const profitPerUnit =
      (product.sellingPrice || 0) - (product.costPerUnit || 0);
    const monthlyProfit = profitPerUnit * (product.targetSales || 0);
    const daysInMonth = new Date(
      new Date().getFullYear(),
      new Date().getMonth() + 1,
      0,
    ).getDate();
    const dailyTarget = Math.ceil((product.targetSales || 0) / daysInMonth);

    return (
      <Animated.View entering={SlideInRight.duration(400)} style={tw`p-6`}>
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
                  mode="outlined"
                  keyboardType="numeric"
                  placeholder="Contoh: 100"
                  style={tw`bg-white`}
                  outlineColor="#E5E7EB"
                  activeOutlineColor="#7B61FF"
                  left={<TextInput.Affix text="Unit" />}
                  theme={{ roundness: 10 }}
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
                  Rp {formatCurrency(product.costPerUnit || 0)}
                </Text>
              </View>
              <View
                style={tw`flex-row justify-between items-center py-3 border-b border-gray-100`}
              >
                <Text style={tw`text-gray-600`}>Harga Jual</Text>
                <Text style={tw`font-bold text-rachel-purple`}>
                  Rp {formatCurrency(product.sellingPrice || 0)}
                </Text>
              </View>
              <View
                style={tw`flex-row justify-between items-center py-3 border-b border-gray-100`}
              >
                <Text style={tw`text-gray-600`}>Profit per Unit</Text>
                <Text style={tw`font-bold text-rachel-green`}>
                  Rp {formatCurrency(profitPerUnit)}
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
            <View style={tw`p-4 rounded-xl mb-4 bg-rachel-purple/5`}>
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
                  {formatCurrency(
                    (product.sellingPrice || 0) * (product.targetSales || 0),
                  )}
                </Text>
              </View>
              <View style={tw`flex-row justify-between`}>
                <Text style={tw`text-gray-600`}>Profit Potensial:</Text>
                <Text style={tw`font-bold text-rachel-green`}>
                  Rp {formatCurrency(monthlyProfit)}
                </Text>
              </View>
            </View>

            {/* Break Even */}
            <View style={tw`p-4 rounded-xl bg-rachel-blue/5`}>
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
          <Animated.View entering={FadeIn.duration(300)}>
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
                      mode="outlined"
                      placeholder="Contoh: 10"
                      keyboardType="numeric"
                      style={tw`bg-white`}
                      outlineColor="#E5E7EB"
                      activeOutlineColor="#7B61FF"
                      left={<TextInput.Affix text="Unit" />}
                      theme={{ roundness: 10 }}
                    />
                  </View>
                  <View>
                    <Text style={tw`text-gray-700 mb-2`}>Reorder Quantity</Text>
                    <TextInput
                      mode="outlined"
                      placeholder="Contoh: 50"
                      keyboardType="numeric"
                      style={tw`bg-white`}
                      outlineColor="#E5E7EB"
                      activeOutlineColor="#7B61FF"
                      left={<TextInput.Affix text="Unit" />}
                      theme={{ roundness: 10 }}
                    />
                  </View>
                </View>
              </Card.Content>
            </Card>
          </Animated.View>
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
            style={tw`flex-1 py-4 rounded-xl items-center ${
              loading ||
              !product.name ||
              (product.costPerUnit || 0) <= 0 ||
              (product.sellingPrice || 0) <= 0
                ? "bg-gray-200"
                : "bg-rachel-purple"
            }`}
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

  // === MODAL CUSTOM CATEGORY ===
  const renderCategoryModal = () => (
    <Portal>
      <Modal
        visible={showCategoryModal}
        onDismiss={() => setShowCategoryModal(false)}
        contentContainerStyle={tw`bg-white m-6 p-6 rounded-2xl`}
      >
        <Text style={tw`text-xl font-bold text-gray-900 mb-4`}>
          Tambah Kategori Baru
        </Text>
        <TextInput
          value={customCategory}
          onChangeText={setCustomCategory}
          mode="outlined"
          placeholder="Contoh: Kue Tradisional, Minuman Herbal, dll"
          style={tw`mb-4`}
          outlineColor="#E5E7EB"
          activeOutlineColor="#7B61FF"
          theme={{ roundness: 10 }}
        />
        <View style={tw`flex-row justify-end`}>
          <TouchableOpacity
            onPress={() => setShowCategoryModal(false)}
            style={tw`px-4 py-2 mr-2`}
          >
            <Text style={tw`text-gray-600`}>Batal</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleCustomCategorySave}
            style={tw`px-4 py-2 bg-rachel-purple rounded-lg`}
          >
            <Text style={tw`text-white font-medium`}>Simpan</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </Portal>
  );

  // === MAIN RENDER ===
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={tw`flex-1 bg-white`}
    >
      {/* Progress Header */}
      <View style={tw`px-6 pt-12 pb-6 bg-white border-b border-gray-100`}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={tw`absolute top-12 left-6 z-10`}
        >
          <Icon name="arrow-left" size={24} color="#374151" />
        </TouchableOpacity>

        <View style={tw`mb-6 items-center`}>
          <Text style={tw`text-2xl font-bold text-gray-900`}>
            Tambah Produk Baru
          </Text>
          <Text style={tw`text-gray-500 mt-1`}>Step {step} dari 4</Text>
        </View>

        {/* Modern Step Indicator */}
        <View style={tw`flex-row justify-between`}>
          {[1, 2, 3, 4].map((s) => (
            <View key={s} style={tw`items-center flex-1`}>
              <TouchableOpacity
                onPress={() => s < step && setStep(s as any)}
                disabled={s > step}
                style={tw`w-12 h-12 rounded-full items-center justify-center mb-2 ${s <= step ? "bg-rachel-purple" : "bg-gray-100"}`}
              >
                <Icon
                  name={stepIcons[s - 1]}
                  size={20}
                  color={s <= step ? "white" : "#9CA3AF"}
                />
              </TouchableOpacity>
              <Text
                style={tw`text-xs font-medium ${s <= step ? "text-rachel-purple" : "text-gray-400"}`}
              >
                {stepTitles[s - 1]}
              </Text>
            </View>
          ))}
        </View>

        {/* Progress Line */}
        <View style={tw`flex-row mt-4 px-3`}>
          <View style={tw`flex-1 h-1 bg-gray-200 rounded-full overflow-hidden`}>
            <View
              style={[
                tw`h-full rounded-full bg-rachel-purple`,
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

      {renderCategoryModal()}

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
