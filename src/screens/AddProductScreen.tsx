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
  TextInput as RNTextInput,
} from "react-native";
import { Snackbar, Modal, Portal } from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { Slider } from "@miblanchard/react-native-slider";
import Animated, { FadeIn, SlideInRight } from "react-native-reanimated";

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

// Daftar kategori
const categoryOptions = [
  { value: "food", label: "Makanan", icon: "food" },
  { value: "drink", label: "Minuman", icon: "cup" },
  { value: "dessert", label: "Dessert", icon: "cake" },
  { value: "snack", label: "Snack", icon: "popcorn" },
  { value: "bread", label: "Roti & Kue", icon: "bread-slice" },
  { value: "coffee", label: "Kopi & Teh", icon: "coffee" },
  { value: "custom", label: "Lainnya", icon: "dots-horizontal" },
];

export default function AddProductScreen({ navigation }: any) {
  // === STATE UTAMA ===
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

  const [calculationType, setCalculationType] = useState<"markup" | "margin">(
    "markup",
  );
  const [targetPercent, setTargetPercent] = useState<string>("50");

  const [useManualPrice, setUseManualPrice] = useState(false);
  const [manualPrice, setManualPrice] = useState("");

  const [loading, setLoading] = useState(false);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState("");

  // === EFFECTS ===
  useEffect(() => {
    const totalCost = costItems.reduce((sum, item) => sum + item.cost, 0);
    setProduct((prev) => ({ ...prev, costPerUnit: totalCost }));
  }, [costItems]);

  useEffect(() => {
    const cost = product.costPerUnit || 0;

    if (cost <= 0 || useManualPrice) return;

    let calculatedPrice = 0;
    const percent = parseFloat(targetPercent) || 50;

    if (calculationType === "markup") {
      calculatedPrice = cost * (1 + percent / 100);
    } else {
      if (percent >= 100) {
        showSnackbar("Margin tidak boleh 100% atau lebih");
        return;
      }
      calculatedPrice = cost / (1 - percent / 100);
    }

    const roundedPrice = Math.round(calculatedPrice / 100) * 100;
    const newMargin = businessCalculations.calculateMargin(cost, roundedPrice);

    setProduct((prev) => ({
      ...prev,
      sellingPrice: roundedPrice,
      margin: newMargin,
    }));
  }, [product.costPerUnit, targetPercent, calculationType, useManualPrice]);

  useEffect(() => {
    if (!useManualPrice || !manualPrice) return;

    const cost = product.costPerUnit || 0;
    const price = parseInt(manualPrice) || 0;

    if (price > 0) {
      const newMargin = businessCalculations.calculateMargin(cost, price);
      setProduct((prev) => ({
        ...prev,
        sellingPrice: price,
        margin: newMargin,
      }));
    }
  }, [manualPrice, useManualPrice]);

  // === FUNCTIONS ===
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

  const applyQuickPrice = (percent: number, type: "markup" | "margin") => {
    const cost = product.costPerUnit || 0;
    let price = 0;

    if (type === "markup") {
      price = cost * (1 + percent / 100);
    } else {
      if (percent >= 100) {
        showSnackbar("Margin tidak boleh 100% atau lebih");
        return;
      }
      price = cost / (1 - percent / 100);
    }

    const roundedPrice = Math.round(price / 100) * 100;
    const newMargin = businessCalculations.calculateMargin(cost, roundedPrice);

    setProduct((prev) => ({
      ...prev,
      sellingPrice: roundedPrice,
      margin: newMargin,
    }));

    setCalculationType(type);
    setTargetPercent(percent.toString());
    setUseManualPrice(false);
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
    setCalculationType("markup");
    setTargetPercent("50");
    setUseManualPrice(false);
    setManualPrice("");
  };

  const showSnackbar = (message: string) => {
    setSnackbarMessage(message);
    setSnackbarVisible(true);
  };

  // === RENDER FUNCTIONS ===
  const renderStep1 = () => (
    <Animated.View entering={SlideInRight.duration(400)} style={tw`px-5`}>
      {/* Title */}
      <View style={tw`mb-10`}>
        <Text style={tw`text-2xl font-bold text-dark-charcoal mb-1`}>
          Detail Produk
        </Text>
        <Text style={tw`text-gray-medium`}>Informasi dasar produk baru</Text>
      </View>

      {/* Product Name */}
      <View style={tw`mb-8`}>
        <View style={tw`flex-row items-center mb-3`}>
          <View
            style={tw`w-6 h-6 rounded-full bg-rachel-purple/10 items-center justify-center mr-2`}
          >
            <Text style={tw`text-rachel-purple font-bold text-sm`}>1</Text>
          </View>
          <Text style={tw`text-dark-charcoal font-medium`}>Nama Produk</Text>
        </View>
        <View
          style={tw`h-14 border border-gray-light rounded-2xl px-4 flex-row items-center`}
        >
          <Icon name="tag-outline" size={20} color="#9CA3AF" style={tw`mr-3`} />
          <RNTextInput
            value={product.name || ""}
            onChangeText={(text) => setProduct({ ...product, name: text })}
            placeholder="Contoh: Brownies Coklat Keju"
            placeholderTextColor="#9CA3AF"
            style={tw`flex-1 text-dark-charcoal text-base`}
          />
        </View>
      </View>

      {/* Category */}
      <View style={tw`mb-8`}>
        <View style={tw`flex-row items-center mb-3`}>
          <View
            style={tw`w-6 h-6 rounded-full bg-rachel-purple/10 items-center justify-center mr-2`}
          >
            <Text style={tw`text-rachel-purple font-bold text-sm`}>2</Text>
          </View>
          <Text style={tw`text-dark-charcoal font-medium`}>Kategori</Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={tw`mb-4`}
        >
          <View style={tw`flex-row gap-2`}>
            {categoryOptions.map((cat) => (
              <TouchableOpacity
                key={cat.value}
                onPress={() => handleCategorySelect(cat.value)}
                style={tw`items-center px-4 py-3 rounded-xl ${
                  product.category === cat.value ||
                  (cat.value === "custom" &&
                    !categoryOptions.some((c) => c.value === product.category))
                    ? "bg-rachel-purple"
                    : "bg-gray-light"
                }`}
              >
                <Icon
                  name={cat.icon}
                  size={20}
                  color={
                    product.category === cat.value ||
                    (cat.value === "custom" &&
                      !categoryOptions.some(
                        (c) => c.value === product.category,
                      ))
                      ? "white"
                      : "#6B7280"
                  }
                  style={tw`mb-2`}
                />
                <Text
                  style={tw`text-xs font-medium ${
                    product.category === cat.value ||
                    (cat.value === "custom" &&
                      !categoryOptions.some(
                        (c) => c.value === product.category,
                      ))
                      ? "text-white"
                      : "text-dark-gray"
                  }`}
                >
                  {cat.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
        {product.category &&
          !categoryOptions.some((c) => c.value === product.category) && (
            <View
              style={tw`h-14 border border-rachel-green rounded-2xl px-4 flex-row items-center`}
            >
              <Icon
                name="check-circle"
                size={20}
                color="#4CD964"
                style={tw`mr-3`}
              />
              <Text style={tw`text-rachel-green font-medium`}>
                {product.category}
              </Text>
            </View>
          )}
      </View>

      {/* Notes */}
      <View style={tw`mb-8`}>
        <View style={tw`flex-row items-center mb-3`}>
          <View
            style={tw`w-6 h-6 rounded-full bg-rachel-purple/10 items-center justify-center mr-2`}
          >
            <Text style={tw`text-rachel-purple font-bold text-sm`}>3</Text>
          </View>
          <Text style={tw`text-dark-charcoal font-medium`}>
            Catatan (Opsional)
          </Text>
        </View>
        <View style={tw`h-32 border border-gray-light rounded-2xl px-4 py-3`}>
          <RNTextInput
            value={product.notes || ""}
            onChangeText={(text) => setProduct({ ...product, notes: text })}
            placeholder="Deskripsi atau catatan khusus..."
            placeholderTextColor="#9CA3AF"
            style={tw`text-dark-charcoal text-base`}
            multiline
            textAlignVertical="top"
          />
        </View>
      </View>
    </Animated.View>
  );

  const renderStep2 = () => {
    const totalCost = costItems.reduce((sum, item) => sum + item.cost, 0);

    return (
      <Animated.View entering={SlideInRight.duration(400)} style={tw`px-5`}>
        {/* Title */}
        <View style={tw`mb-10`}>
          <Text style={tw`text-2xl font-bold text-dark-charcoal mb-1`}>
            Biaya Produksi
          </Text>
          <Text style={tw`text-gray-medium`}>Hitung semua biaya per unit</Text>
        </View>

        {/* Cost Items */}
        <View style={tw`mb-8`}>
          <View style={tw`flex-row items-center justify-between mb-4`}>
            <Text style={tw`text-dark-charcoal font-medium`}>
              Rincian Biaya
            </Text>
            <Text style={tw`text-gray-medium text-sm`}>Isi semua biaya</Text>
          </View>

          <View style={tw`gap-3`}>
            {costItems.map((item, index) => (
              <View key={item.id} style={tw`flex-row items-center gap-3`}>
                <View
                  style={tw`w-8 h-8 rounded-full bg-gray-light items-center justify-center`}
                >
                  <Text style={tw`font-bold text-dark-charcoal`}>
                    {index + 1}
                  </Text>
                </View>
                <RNTextInput
                  value={item.name}
                  onChangeText={(text) =>
                    setCostItems(
                      costItems.map((i) =>
                        i.id === item.id ? { ...i, name: text } : i,
                      ),
                    )
                  }
                  placeholder="Jenis biaya"
                  placeholderTextColor="#9CA3AF"
                  style={tw`flex-1 h-12 border border-gray-light rounded-xl px-4 text-dark-charcoal`}
                />
                <View
                  style={tw`w-28 h-12 border border-gray-light rounded-xl px-4 flex-row items-center`}
                >
                  <Text style={tw`text-gray-medium mr-1`}>Rp</Text>
                  <RNTextInput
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
                    placeholder="0"
                    placeholderTextColor="#9CA3AF"
                    keyboardType="numeric"
                    style={tw`flex-1 text-dark-charcoal text-right`}
                  />
                </View>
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
            style={tw`mt-4 h-12 border border-dashed border-rachel-purple rounded-xl flex-row items-center justify-center`}
          >
            <Icon name="plus" size={20} color="#7B61FF" />
            <Text style={tw`ml-2 text-rachel-purple font-medium`}>
              Tambah Biaya Lain
            </Text>
          </TouchableOpacity>
        </View>

        {/* Total Cost Summary */}
        <View style={tw`mt-8`}>
          <View style={tw`flex-row items-center justify-between mb-2`}>
            <Text style={tw`text-gray-medium`}>Total Modal per Unit</Text>
            <Icon name="calculator" size={24} color="#7B61FF" />
          </View>
          <Text style={tw`text-3xl font-bold text-rachel-purple`}>
            Rp {formatCurrency(totalCost)}
          </Text>
          <View style={tw`h-1 bg-rachel-purple/20 rounded-full mt-3`} />
        </View>
      </Animated.View>
    );
  };

  const renderStep3 = () => {
    const totalCost = product.costPerUnit || 0;
    const margin = product.margin || 0;

    return (
      <Animated.View entering={SlideInRight.duration(400)} style={tw`px-5`}>
        {/* Title */}
        <View style={tw`mb-10`}>
          <Text style={tw`text-2xl font-bold text-dark-charcoal mb-1`}>
            Harga Jual
          </Text>
          <Text style={tw`text-gray-medium`}>Tentukan harga yang optimal</Text>
        </View>

        {/* Modal Summary */}
        <View style={tw`mb-8`}>
          <Text style={tw`text-gray-medium mb-2`}>Modal per Unit</Text>
          <Text style={tw`text-2xl font-bold text-dark-charcoal`}>
            Rp {formatCurrency(totalCost)}
          </Text>
          <View style={tw`h-1 bg-gray-light rounded-full mt-3`} />
        </View>

        {/* Calculation Mode */}
        <View style={tw`mb-8`}>
          <Text style={tw`text-dark-charcoal font-medium mb-4`}>
            Cara Hitung
          </Text>

          <View style={tw`flex-row gap-3 mb-6`}>
            <TouchableOpacity
              onPress={() => {
                setCalculationType("markup");
                setUseManualPrice(false);
              }}
              style={tw`flex-1 items-center py-4 rounded-2xl ${
                calculationType === "markup" && !useManualPrice
                  ? "bg-rachel-purple"
                  : "bg-gray-light"
              }`}
            >
              <Icon
                name="cash"
                size={24}
                color={
                  calculationType === "markup" && !useManualPrice
                    ? "white"
                    : "#6B7280"
                }
              />
              <Text
                style={tw`mt-2 font-medium ${
                  calculationType === "markup" && !useManualPrice
                    ? "text-white"
                    : "text-dark-gray"
                }`}
              >
                Dari Modal
              </Text>
              <Text
                style={tw`text-xs mt-1 ${
                  calculationType === "markup" && !useManualPrice
                    ? "text-white/80"
                    : "text-gray-medium"
                }`}
              >
                Untung X% dari modal
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setCalculationType("margin");
                setUseManualPrice(false);
              }}
              style={tw`flex-1 items-center py-4 rounded-2xl ${
                calculationType === "margin" && !useManualPrice
                  ? "bg-rachel-purple"
                  : "bg-gray-light"
              }`}
            >
              <Icon
                name="tag"
                size={24}
                color={
                  calculationType === "margin" && !useManualPrice
                    ? "white"
                    : "#6B7280"
                }
              />
              <Text
                style={tw`mt-2 font-medium ${
                  calculationType === "margin" && !useManualPrice
                    ? "text-white"
                    : "text-dark-gray"
                }`}
              >
                Dari Harga
              </Text>
              <Text
                style={tw`text-xs mt-1 ${
                  calculationType === "margin" && !useManualPrice
                    ? "text-white/80"
                    : "text-gray-medium"
                }`}
              >
                Untung X% dari harga
              </Text>
            </TouchableOpacity>
          </View>

          {/* Manual Price Toggle */}
          <TouchableOpacity
            onPress={() => setUseManualPrice(!useManualPrice)}
            style={tw`h-12 border border-gray-light rounded-xl flex-row items-center justify-center mb-6`}
          >
            <Icon
              name={useManualPrice ? "check-circle" : "circle-outline"}
              size={20}
              color={useManualPrice ? "#7B61FF" : "#9CA3AF"}
            />
            <Text style={tw`ml-2 text-dark-charcoal font-medium`}>
              Input harga manual
            </Text>
          </TouchableOpacity>

          {/* Manual Price Input */}
          {useManualPrice && (
            <View style={tw`mb-6`}>
              <Text style={tw`text-dark-charcoal font-medium mb-3`}>
                Harga Manual
              </Text>
              <View
                style={tw`h-14 border border-gray-light rounded-2xl px-4 flex-row items-center`}
              >
                <Text style={tw`text-gray-medium mr-2`}>Rp</Text>
                <RNTextInput
                  value={manualPrice}
                  onChangeText={(text) => {
                    const cleaned = text.replace(/[^0-9]/g, "");
                    setManualPrice(cleaned);
                  }}
                  keyboardType="numeric"
                  placeholder="15000"
                  placeholderTextColor="#9CA3AF"
                  style={tw`flex-1 text-dark-charcoal text-lg`}
                />
              </View>
            </View>
          )}

          {/* Slider for Auto Calculation */}
          {!useManualPrice && (
            <View style={tw`mb-6`}>
              <View style={tw`flex-row justify-between items-center mb-4`}>
                <Text style={tw`text-dark-charcoal font-medium`}>
                  Target {calculationType === "markup" ? "Markup" : "Margin"}
                </Text>
                <Text style={tw`text-rachel-purple font-bold text-lg`}>
                  {targetPercent}%
                </Text>
              </View>
              <Slider
                value={parseFloat(targetPercent)}
                onValueChange={(value) =>
                  setTargetPercent(Math.round(value[0]).toString())
                }
                minimumValue={10}
                maximumValue={calculationType === "margin" ? 90 : 200}
                step={5}
                minimumTrackTintColor="#7B61FF"
                maximumTrackTintColor="#E5E7EB"
                thumbTintColor="#7B61FF"
                containerStyle={tw`h-10`}
              />
            </View>
          )}
        </View>

        {/* Calculated Price */}
        <View style={tw`mb-8`}>
          <Text style={tw`text-gray-medium mb-2`}>Harga Jual</Text>
          <Text style={tw`text-4xl font-bold text-rachel-purple`}>
            Rp {formatCurrency(product.sellingPrice || 0)}
          </Text>
          <View style={tw`h-1 bg-rachel-purple/20 rounded-full mt-3`} />
        </View>

        {/* Margin Indicator */}
        <View style={tw`mb-8`}>
          <View style={tw`flex-row justify-between items-center mb-4`}>
            <Text style={tw`text-dark-charcoal font-medium`}>Margin</Text>
            <Text
              style={tw`text-lg font-bold ${
                margin >= 50 ? "text-rachel-green" : "text-rachel-pink"
              }`}
            >
              {margin.toFixed(1)}%
            </Text>
          </View>

          <View style={tw`h-3 bg-gray-light rounded-full overflow-hidden`}>
            <View
              style={[
                tw`h-full rounded-full`,
                {
                  width: `${Math.min(margin, 100)}%`,
                  backgroundColor:
                    margin >= 70
                      ? "#4CD964"
                      : margin >= 50
                        ? "#7B61FF"
                        : "#FF2D55",
                },
              ]}
            />
          </View>

          <View style={tw`flex-row justify-between mt-2`}>
            <Text style={tw`text-xs text-gray-medium`}>0%</Text>
            <Text style={tw`text-xs text-gray-medium`}>50%</Text>
            <Text style={tw`text-xs text-gray-medium`}>100%</Text>
          </View>
        </View>

        {/* Quick Recommendations */}
        <View style={tw`mb-8`}>
          <Text style={tw`text-dark-charcoal font-medium mb-4`}>
            Rekomendasi Cepat
          </Text>
          <View style={tw`flex-row flex-wrap gap-3`}>
            {[
              { label: "Murah", percent: 30, color: "#5AC8FA" },
              { label: "Standar", percent: 50, color: "#7B61FF" },
              { label: "Premium", percent: 70, color: "#4CD964" },
              { label: "Tinggi", percent: 100, color: "#FF9500" },
            ].map((rec) => (
              <TouchableOpacity
                key={rec.label}
                onPress={() => applyQuickPrice(rec.percent, "margin")}
                style={tw`flex-1 min-w-[48%] h-24 bg-white border border-gray-light rounded-2xl p-4`}
              >
                <Text style={tw`font-bold text-dark-charcoal mb-2`}>
                  {rec.label}
                </Text>
                <Text style={[tw`text-xl font-bold`, { color: rec.color }]}>
                  Rp{" "}
                  {formatCurrency(
                    Math.round(totalCost / (1 - rec.percent / 100) / 100) * 100,
                  )}
                </Text>
                <Text style={tw`text-xs text-gray-medium mt-2`}>
                  {rec.percent}% margin
                </Text>
              </TouchableOpacity>
            ))}
          </View>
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
      <Animated.View entering={SlideInRight.duration(400)} style={tw`px-5`}>
        {/* Title */}
        <View style={tw`mb-10`}>
          <Text style={tw`text-2xl font-bold text-dark-charcoal mb-1`}>
            Target Penjualan
          </Text>
          <Text style={tw`text-gray-medium`}>Tetapkan target bulanan</Text>
        </View>

        {/* Target Input */}
        <View style={tw`mb-8`}>
          <Text style={tw`text-dark-charcoal font-medium mb-3`}>
            Target per Bulan
          </Text>
          <View style={tw`flex-row items-center gap-4`}>
            <View
              style={tw`flex-1 h-14 border border-gray-light rounded-2xl px-4 flex-row items-center`}
            >
              <RNTextInput
                value={(product.targetSales || 0).toString()}
                onChangeText={(text) =>
                  setProduct({ ...product, targetSales: parseInt(text) || 0 })
                }
                keyboardType="numeric"
                placeholder="100"
                placeholderTextColor="#9CA3AF"
                style={tw`flex-1 text-dark-charcoal text-lg`}
              />
              <Text style={tw`text-gray-medium`}>unit</Text>
            </View>
            <View style={tw`items-center`}>
              <View
                style={tw`w-14 h-14 rounded-full bg-rachel-blue/10 items-center justify-center`}
              >
                <Text style={tw`text-xl font-bold text-rachel-blue`}>
                  {dailyTarget}
                </Text>
              </View>
              <Text style={tw`text-gray-medium text-xs mt-1`}>per hari</Text>
            </View>
          </View>
        </View>

        {/* Profit Summary */}
        <View style={tw`mb-8`}>
          <Text style={tw`text-dark-charcoal font-medium mb-4`}>
            Ringkasan Profit
          </Text>

          <View style={tw`gap-4`}>
            <View
              style={tw`flex-row justify-between items-center py-3 border-b border-gray-light`}
            >
              <Text style={tw`text-gray-medium`}>Modal per Unit</Text>
              <Text style={tw`font-bold text-dark-charcoal`}>
                Rp {formatCurrency(product.costPerUnit || 0)}
              </Text>
            </View>

            <View
              style={tw`flex-row justify-between items-center py-3 border-b border-gray-light`}
            >
              <Text style={tw`text-gray-medium`}>Harga Jual</Text>
              <Text style={tw`font-bold text-rachel-purple`}>
                Rp {formatCurrency(product.sellingPrice || 0)}
              </Text>
            </View>

            <View
              style={tw`flex-row justify-between items-center py-3 border-b border-gray-light`}
            >
              <Text style={tw`text-gray-medium`}>Untung per Unit</Text>
              <Text style={tw`font-bold text-rachel-green`}>
                Rp {formatCurrency(profitPerUnit)}
              </Text>
            </View>

            <View style={tw`flex-row justify-between items-center py-3`}>
              <Text style={tw`text-gray-medium`}>Margin</Text>
              <View style={tw`px-4 py-1 rounded-full bg-rachel-purple/10`}>
                <Text style={tw`font-bold text-rachel-purple`}>
                  {(product.margin || 0).toFixed(1)}%
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Monthly Projection */}
        <View style={tw`mb-8`}>
          <Text style={tw`text-dark-charcoal font-medium mb-4`}>
            Proyeksi Bulanan
          </Text>

          <View style={tw`gap-3`}>
            <View style={tw`bg-rachel-purple/5 rounded-2xl p-5`}>
              <View style={tw`flex-row justify-between mb-2`}>
                <Text style={tw`text-gray-medium`}>Target Penjualan</Text>
                <Text style={tw`font-bold text-dark-charcoal`}>
                  {product.targetSales} unit
                </Text>
              </View>
              <View style={tw`flex-row justify-between mb-2`}>
                <Text style={tw`text-gray-medium`}>Pendapatan</Text>
                <Text style={tw`font-bold text-dark-charcoal`}>
                  Rp{" "}
                  {formatCurrency(
                    (product.sellingPrice || 0) * (product.targetSales || 0),
                  )}
                </Text>
              </View>
              <View style={tw`flex-row justify-between`}>
                <Text style={tw`text-gray-medium`}>Profit</Text>
                <Text style={tw`font-bold text-rachel-green`}>
                  Rp {formatCurrency(monthlyProfit)}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Break Even Info */}
        <View style={tw`mb-8`}>
          <View style={tw`bg-rachel-blue/5 rounded-2xl p-5`}>
            <View style={tw`flex-row items-center mb-2`}>
              <Icon
                name="chart-line"
                size={20}
                color="#5AC8FA"
                style={tw`mr-3`}
              />
              <Text style={tw`font-bold text-dark-charcoal`}>
                Break Even Point
              </Text>
            </View>
            <Text style={tw`text-gray-medium`}>
              Butuh jual {Math.ceil((product.targetSales || 0) * 0.3)} unit
              untuk balik modal
            </Text>
          </View>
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
        contentContainerStyle={tw`bg-white mx-5 p-6 rounded-2xl`}
      >
        <Text style={tw`text-xl font-bold text-dark-charcoal mb-4`}>
          Tambah Kategori Baru
        </Text>
        <View
          style={tw`h-14 border border-gray-light rounded-xl px-4 flex-row items-center mb-4`}
        >
          <RNTextInput
            value={customCategory}
            onChangeText={setCustomCategory}
            placeholder="Contoh: Kue Tradisional"
            placeholderTextColor="#9CA3AF"
            style={tw`flex-1 text-dark-charcoal`}
          />
        </View>
        <View style={tw`flex-row gap-3`}>
          <TouchableOpacity
            onPress={() => setShowCategoryModal(false)}
            style={tw`flex-1 h-12 border border-gray-light rounded-xl items-center justify-center`}
          >
            <Text style={tw`text-dark-charcoal`}>Batal</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleCustomCategorySave}
            style={tw`flex-1 h-12 bg-rachel-purple rounded-xl items-center justify-center`}
          >
            <Text style={tw`text-white font-medium`}>Simpan</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </Portal>
  );

  // === STEP TITLES ===
  const getStepTitle = () => {
    switch (step) {
      case 1:
        return "Detail Produk";
      case 2:
        return "Biaya Produksi";
      case 3:
        return "Harga Jual";
      case 4:
        return "Target Penjualan";
      default:
        return "Tambah Produk";
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={tw`flex-1 bg-white`}
    >
      {/* Header */}
      <View style={tw`pt-12 pb-6 px-5 bg-white border-b border-gray-light`}>
        <View style={tw`flex-row items-center justify-between mb-6`}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={tw`w-10 h-10 rounded-full bg-gray-light items-center justify-center`}
          >
            <Icon name="chevron-left" size={24} color="#374151" />
          </TouchableOpacity>

          <View style={tw`items-center`}>
            <Text style={tw`text-lg font-bold text-dark-charcoal`}>
              {getStepTitle()}
            </Text>
            <Text style={tw`text-gray-medium text-sm mt-1`}>
              Langkah {step} dari 4
            </Text>
          </View>

          <View style={tw`w-10`} />
        </View>

        {/* Step Indicator */}
        <View style={tw`flex-row gap-1`}>
          {[1, 2, 3, 4].map((s) => (
            <View
              key={s}
              style={tw`flex-1 h-1 rounded-full ${
                s <= step ? "bg-rachel-purple" : "bg-gray-light"
              }`}
            />
          ))}
        </View>
      </View>

      {/* Content */}
      <ScrollView
        style={tw`flex-1`}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={tw`pb-32`}
      >
        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
        {step === 4 && renderStep4()}
      </ScrollView>

      {/* Fixed Bottom Navigation */}
      <View
        style={tw`absolute bottom-0 left-0 right-0 bg-white border-t border-gray-light px-5 py-5`}
      >
        <View style={tw`flex-row gap-3`}>
          {step > 1 && (
            <TouchableOpacity
              onPress={handlePrevStep}
              style={tw`flex-1 h-12 border border-gray-light rounded-xl items-center justify-center`}
            >
              <Text style={tw`text-dark-charcoal font-medium`}>Kembali</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            onPress={step < 4 ? handleNextStep : handleSaveProduct}
            style={tw`flex-1 h-12 rounded-xl items-center justify-center ${
              loading ||
              (step === 1 && !product.name) ||
              (step === 2 && (product.costPerUnit || 0) <= 0) ||
              (step === 3 && (product.sellingPrice || 0) <= 0)
                ? "bg-gray-light"
                : "bg-rachel-purple"
            }`}
            disabled={
              loading ||
              (step === 1 && !product.name) ||
              (step === 2 && (product.costPerUnit || 0) <= 0) ||
              (step === 3 && (product.sellingPrice || 0) <= 0)
            }
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <View style={tw`flex-row items-center`}>
                <Text style={tw`text-white font-medium mr-2`}>
                  {step < 4 ? "Lanjut" : "Simpan Produk"}
                </Text>
                <Icon
                  name={step < 4 ? "arrow-right" : "check-circle"}
                  size={20}
                  color="white"
                />
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {renderCategoryModal()}

      {/* Snackbar */}
      <Snackbar
        visible={snackbarVisible}
        onDismiss={() => setSnackbarVisible(false)}
        duration={2000}
        style={tw`bg-dark-gray rounded-xl mx-5 mb-20`}
      >
        <Text style={tw`text-white`}>{snackbarMessage}</Text>
      </Snackbar>
    </KeyboardAvoidingView>
  );
}
