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

  // === STATE BARU UNTUK TOTAL MODAL ===
  const [totalUnit, setTotalUnit] = useState<string>("1"); // Jumlah unit yang akan diproduksi
  const [showTotalModal, setShowTotalModal] = useState(false); // Tampilkan perhitungan total modal
  const [batchSize, setBatchSize] = useState<string>(""); // Ukuran batch (optional)

  // === VARIABEL BANTU ===
  const [lastCalculatedPercent, setLastCalculatedPercent] =
    useState<string>("50");

  // === CALCULATED VALUES ===
  const totalCostPerUnit = costItems.reduce((sum, item) => sum + item.cost, 0);
  const totalModalKeseluruhan = totalCostPerUnit * (parseInt(totalUnit) || 1);
  const profitPerUnit = (product.sellingPrice || 0) - totalCostPerUnit;
  const totalProfit = profitPerUnit * (parseInt(totalUnit) || 1);
  const currentMargin = product.margin || 0;

  // === EFFECTS ===
  useEffect(() => {
    setProduct((prev) => ({ ...prev, costPerUnit: totalCostPerUnit }));
  }, [costItems]);

  useEffect(() => {
    const cost = totalCostPerUnit;

    if (cost <= 0 || useManualPrice) return;

    let calculatedPrice = 0;
    const percent = parseFloat(targetPercent) || 50;

    if (calculationType === "markup") {
      calculatedPrice = businessCalculations.calculateSellingPriceFromMarkup(
        cost,
        percent,
      );
    } else {
      if (percent >= 100) {
        showSnackbar("Margin tidak boleh 100% atau lebih");
        setTargetPercent("99");
        return;
      }
      calculatedPrice = businessCalculations.calculateSellingPriceFromMargin(
        cost,
        percent,
      );
    }

    if (
      !calculatedPrice ||
      calculatedPrice <= 0 ||
      !isFinite(calculatedPrice)
    ) {
      showSnackbar("Harga tidak valid dengan persentase ini");
      return;
    }

    const roundedPrice = Math.round(calculatedPrice / 100) * 100;
    const newMargin = businessCalculations.calculateMargin(cost, roundedPrice);

    setProduct((prev) => ({
      ...prev,
      sellingPrice: roundedPrice,
      margin: newMargin,
    }));

    setLastCalculatedPercent(targetPercent);
  }, [totalCostPerUnit, targetPercent, calculationType, useManualPrice]);

  useEffect(() => {
    if (!useManualPrice || !manualPrice) return;

    const cost = totalCostPerUnit;
    const price = parseInt(manualPrice.replace(/\./g, "")) || 0;

    if (price > 0) {
      const newMargin = businessCalculations.calculateMargin(cost, price);

      let calculatedPercent = 0;
      if (calculationType === "markup") {
        calculatedPercent = businessCalculations.calculateMarkup(cost, price);
      } else {
        calculatedPercent = newMargin;
      }

      setProduct((prev) => ({
        ...prev,
        sellingPrice: price,
        margin: newMargin,
      }));

      setTargetPercent(calculatedPercent.toFixed(0));
    }
  }, [manualPrice, useManualPrice, totalCostPerUnit]);

  // === FUNCTIONS ===
  const formatCurrency = (value: number) => {
    if (!value || isNaN(value) || !isFinite(value)) return "0";
    return Math.round(value).toLocaleString("id-ID");
  };

  const formatInputCurrency = (text: string): string => {
    const numeric = text.replace(/[^0-9]/g, "");
    if (!numeric) return "";
    return parseInt(numeric).toLocaleString("id-ID");
  };

  const parseCurrency = (text: string): number => {
    if (!text) return 0;
    const clean = text.replace(/\./g, "");
    return parseFloat(clean) || 0;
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
    const cost = totalCostPerUnit;

    if (cost <= 0) {
      showSnackbar("Isi biaya produksi dulu");
      return;
    }

    let price = 0;

    if (type === "markup") {
      price = businessCalculations.calculateSellingPriceFromMarkup(
        cost,
        percent,
      );
    } else {
      if (percent >= 100) {
        showSnackbar("Margin tidak boleh 100% atau lebih");
        return;
      }
      price = businessCalculations.calculateSellingPriceFromMargin(
        cost,
        percent,
      );
    }

    if (!price || price <= 0 || !isFinite(price)) {
      showSnackbar(`Harga tidak valid dengan ${percent}% ${type}`);
      return;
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
      if (product.name.trim().length < 2) {
        showSnackbar("Nama produk minimal 2 karakter");
        return;
      }
      if (!product.category) {
        showSnackbar("Pilih atau isi kategori produk");
        return;
      }
    }

    if (step === 2) {
      if (totalCostPerUnit <= 0) {
        showSnackbar("Isi biaya produksi dulu");
        return;
      }
      if (totalCostPerUnit < 100) {
        showSnackbar("Biaya produksi minimal Rp 100");
        return;
      }
    }

    if (step === 3) {
      const price = product.sellingPrice || 0;
      const cost = totalCostPerUnit;

      if (price <= 0) {
        showSnackbar("Tentukan harga jual dulu");
        return;
      }
      if (price <= cost) {
        showSnackbar("Harga jual harus lebih besar dari modal");
        return;
      }
      if (price > cost * 100) {
        showSnackbar("Harga jual terlalu tinggi (>100x modal)");
        return;
      }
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

    const cost = totalCostPerUnit;
    if (cost <= 0) {
      showSnackbar("Biaya produksi harus lebih dari 0");
      return;
    }

    const price = product.sellingPrice || 0;
    if (price <= 0) {
      showSnackbar("Tentukan harga jual dulu");
      return;
    }

    if (price <= cost) {
      showSnackbar("Harga jual harus lebih besar dari modal");
      return;
    }

    if (currentMargin < 1) {
      showSnackbar("Margin terlalu kecil (<1%), cek harga jual");
      return;
    }

    setLoading(true);

    try {
      const fullProduct: Product = {
        id: product.id || generateId(),
        name: product.name.trim(),
        category: product.category,
        costPerUnit: cost,
        sellingPrice: price,
        margin: currentMargin,
        targetSales: product.targetSales || 50,
        createdAt: new Date(),
        notes: product.notes?.trim() || "",
      };

      await storage.saveProduct(fullProduct);

      showSnackbar(`✅ "${product.name}" berhasil disimpan!`);

      setTimeout(() => {
        resetForm();
        setLoading(false);
        navigation.goBack();
      }, 1500);
    } catch (error) {
      console.error("Error saving product:", error);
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
    setTotalUnit("1");
    setBatchSize("");
  };

  const showSnackbar = (message: string) => {
    setSnackbarMessage(message);
    setSnackbarVisible(true);
  };

  const calculateBreakEven = (): number => {
    const cost = totalCostPerUnit;
    const price = product.sellingPrice || 0;
    const profitPerUnitCalc = price - cost;

    if (profitPerUnitCalc <= 0) return Infinity;

    const monthlyFixedCost = cost * (product.targetSales || 50) * 0.3;
    return Math.ceil(monthlyFixedCost / profitPerUnitCalc);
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
            maxLength={100}
          />
        </View>
        <Text style={tw`text-xs text-gray-medium mt-2`}>
          {product.name?.length || 0}/100 karakter
        </Text>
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
            maxLength={500}
          />
        </View>
        <Text style={tw`text-xs text-gray-medium mt-2`}>
          {product.notes?.length || 0}/500 karakter
        </Text>
      </View>
    </Animated.View>
  );

  const renderStep2 = () => {
    const jumlahUnit = parseInt(totalUnit) || 1;

    return (
      <Animated.View entering={SlideInRight.duration(400)} style={tw`px-5`}>
        {/* Title */}
        <View style={tw`mb-10`}>
          <Text style={tw`text-2xl font-bold text-dark-charcoal mb-1`}>
            Biaya Produksi
          </Text>
          <Text style={tw`text-gray-medium`}>Hitung semua biaya per unit</Text>
        </View>

        {/* Jumlah Unit yang akan Diproduksi */}
        <View style={tw`mb-6`}>
          <View style={tw`flex-row items-center mb-3`}>
            <View
              style={tw`w-6 h-6 rounded-full bg-blue-500/10 items-center justify-center mr-2`}
            >
              <Icon name="cube-outline" size={16} color="#3B82F6" />
            </View>
            <Text style={tw`text-dark-charcoal font-medium`}>
              Jumlah Unit yang Akan Diproduksi
            </Text>
          </View>

          <View style={tw`flex-row gap-3 mb-4`}>
            {[1, 10, 50, 100].map((unit) => (
              <TouchableOpacity
                key={unit}
                onPress={() => setTotalUnit(unit.toString())}
                style={tw`flex-1 py-3 rounded-xl items-center ${
                  totalUnit === unit.toString()
                    ? "bg-blue-500"
                    : "bg-gray-light"
                }`}
              >
                <Text
                  style={tw`font-medium ${
                    totalUnit === unit.toString()
                      ? "text-white"
                      : "text-dark-charcoal"
                  }`}
                >
                  {unit} unit
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View
            style={tw`h-12 border border-gray-light rounded-xl px-4 flex-row items-center`}
          >
            <Icon
              name="calculator"
              size={20}
              color="#9CA3AF"
              style={tw`mr-3`}
            />
            <RNTextInput
              value={totalUnit}
              onChangeText={(text) => {
                const cleaned = text.replace(/[^0-9]/g, "");
                setTotalUnit(cleaned || "1");
              }}
              placeholder="Jumlah unit"
              placeholderTextColor="#9CA3AF"
              keyboardType="numeric"
              style={tw`flex-1 text-dark-charcoal text-base`}
            />
            <Text style={tw`text-gray-medium ml-2`}>unit</Text>
          </View>
        </View>

        {/* Batch Size (Optional) */}
        <View style={tw`mb-6`}>
          <Text style={tw`text-dark-charcoal font-medium mb-2`}>
            Ukuran Batch (Opsional)
          </Text>
          <View
            style={tw`h-12 border border-gray-light rounded-xl px-4 flex-row items-center`}
          >
            <Icon
              name="package-variant"
              size={20}
              color="#9CA3AF"
              style={tw`mr-3`}
            />
            <RNTextInput
              value={batchSize}
              onChangeText={setBatchSize}
              placeholder="Contoh: 1 batch = 12 unit"
              placeholderTextColor="#9CA3AF"
              style={tw`flex-1 text-dark-charcoal text-base`}
            />
          </View>
        </View>

        {/* Cost Items */}
        <View style={tw`mb-8`}>
          <View style={tw`flex-row items-center justify-between mb-4`}>
            <Text style={tw`text-dark-charcoal font-medium`}>
              Rincian Biaya per Unit
            </Text>
            <TouchableOpacity onPress={() => setShowTotalModal(true)}>
              <Text style={tw`text-blue-500 text-sm font-medium`}>
                Lihat Total Modal
              </Text>
            </TouchableOpacity>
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
                  maxLength={50}
                />
                <View
                  style={tw`w-32 h-12 border border-gray-light rounded-xl px-4 flex-row items-center`}
                >
                  <Text style={tw`text-gray-medium mr-1`}>Rp</Text>
                  <RNTextInput
                    value={item.cost === 0 ? "" : formatCurrency(item.cost)}
                    onChangeText={(text) => {
                      const cleaned = text.replace(/[^0-9]/g, "");
                      const cost = parseFloat(cleaned) || 0;
                      setCostItems(
                        costItems.map((i) =>
                          i.id === item.id ? { ...i, cost } : i,
                        ),
                      );
                    }}
                    placeholder="0"
                    placeholderTextColor="#9CA3AF"
                    keyboardType="numeric"
                    style={tw`flex-1 text-dark-charcoal text-right`}
                  />
                </View>

                {costItems.length > 1 && (
                  <TouchableOpacity
                    onPress={() =>
                      setCostItems(costItems.filter((i) => i.id !== item.id))
                    }
                    style={tw`w-8 h-8 rounded-full bg-red-500/10 items-center justify-center`}
                  >
                    <Icon name="close" size={16} color="#EF4444" />
                  </TouchableOpacity>
                )}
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

        {/* PERHITUNGAN MODAL */}
        <View style={tw`mt-8`}>
          {/* Modal per Unit */}
          <View style={tw`mb-6`}>
            <View style={tw`flex-row items-center justify-between mb-2`}>
              <Text style={tw`text-gray-medium`}>Modal per Unit</Text>
              <Icon name="cube-outline" size={20} color="#7B61FF" />
            </View>
            <Text style={tw`text-2xl font-bold text-rachel-purple`}>
              Rp {formatCurrency(totalCostPerUnit)}
            </Text>
            <Text style={tw`text-sm text-gray-medium mt-1`}>
              Rata-rata: Rp{" "}
              {formatCurrency(totalCostPerUnit / Math.max(1, costItems.length))}{" "}
              per item biaya
            </Text>
          </View>

          {/* Total Modal untuk Semua Unit */}
          <View style={tw`mb-6`}>
            <View style={tw`flex-row items-center justify-between mb-2`}>
              <Text style={tw`text-gray-medium`}>
                Total Modal ({jumlahUnit} unit)
              </Text>
              <Icon name="calculator" size={20} color="#3B82F6" />
            </View>
            <Text style={tw`text-3xl font-bold text-blue-600`}>
              Rp {formatCurrency(totalModalKeseluruhan)}
            </Text>
            <View style={tw`h-1 bg-blue-500/20 rounded-full mt-3`} />

            {/* Rincian perhitungan */}
            <View style={tw`mt-4 bg-blue-50 rounded-xl p-4`}>
              <View style={tw`flex-row justify-between mb-2`}>
                <Text style={tw`text-sm text-gray-700`}>Modal per unit:</Text>
                <Text style={tw`text-sm font-medium`}>
                  Rp {formatCurrency(totalCostPerUnit)}
                </Text>
              </View>
              <View style={tw`flex-row justify-between mb-2`}>
                <Text style={tw`text-sm text-gray-700`}>Jumlah unit:</Text>
                <Text style={tw`text-sm font-medium`}>{jumlahUnit} unit</Text>
              </View>
              <View style={tw`flex-row justify-between`}>
                <Text style={tw`text-sm text-gray-700`}>Total modal:</Text>
                <Text style={tw`text-sm font-bold text-blue-600`}>
                  Rp {formatCurrency(totalModalKeseluruhan)}
                </Text>
              </View>
            </View>
          </View>

          {/* Batch Calculation (if batchSize exists) */}
          {batchSize && (
            <View style={tw`mb-6 bg-green-50 rounded-xl p-4`}>
              <View style={tw`flex-row items-center mb-2`}>
                <Icon name="package-variant" size={18} color="#10B981" />
                <Text style={tw`ml-2 font-medium text-green-800`}>
                  Perhitungan per Batch
                </Text>
              </View>
              <Text style={tw`text-sm text-gray-700`}>
                {batchSize} × Rp {formatCurrency(totalCostPerUnit)} = Rp{" "}
                {formatCurrency(totalModalKeseluruhan)}
              </Text>
            </View>
          )}
        </View>
      </Animated.View>
    );
  };

  const renderStep3 = () => {
    const sellingPrice = product.sellingPrice || 0;
    const jumlahUnit = parseInt(totalUnit) || 1;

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
            Rp {formatCurrency(totalCostPerUnit)}
          </Text>
          <Text style={tw`text-sm text-gray-medium mt-1`}>
            Total untuk {jumlahUnit} unit: Rp{" "}
            {formatCurrency(totalModalKeseluruhan)}
          </Text>
          <View style={tw`h-1 bg-gray-light rounded-full mt-3`} />
        </View>

        {/* Calculation Mode */}
        <View style={tw`mb-8`}>
          <Text style={tw`text-dark-charcoal font-medium mb-4`}>
            Cara Hitung Untung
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
            onPress={() => {
              setUseManualPrice(!useManualPrice);
              if (!useManualPrice) {
                setManualPrice(sellingPrice.toString());
              }
            }}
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

              {manualPrice && totalCostPerUnit > 0 && (
                <View style={tw`mt-4 bg-blue-50 rounded-xl p-3`}>
                  <View style={tw`flex-row justify-between`}>
                    <Text style={tw`text-sm text-gray-medium`}>Markup:</Text>
                    <Text style={tw`text-sm font-medium text-blue-600`}>
                      {businessCalculations
                        .calculateMarkup(
                          totalCostPerUnit,
                          parseCurrency(manualPrice),
                        )
                        .toFixed(1)}
                      %
                    </Text>
                  </View>
                  <View style={tw`flex-row justify-between mt-1`}>
                    <Text style={tw`text-sm text-gray-medium`}>Margin:</Text>
                    <Text style={tw`text-sm font-medium text-blue-600`}>
                      {businessCalculations
                        .calculateMargin(
                          totalCostPerUnit,
                          parseCurrency(manualPrice),
                        )
                        .toFixed(1)}
                      %
                    </Text>
                  </View>
                </View>
              )}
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
                onValueChange={(value) => {
                  const percent = Math.round(value[0]);
                  setTargetPercent(percent.toString());
                }}
                minimumValue={calculationType === "margin" ? 10 : 20}
                maximumValue={calculationType === "margin" ? 95 : 300}
                step={5}
                minimumTrackTintColor="#7B61FF"
                maximumTrackTintColor="#E5E7EB"
                thumbTintColor="#7B61FF"
                containerStyle={tw`h-10`}
              />

              <View style={tw`flex-row justify-between mt-2`}>
                <Text style={tw`text-xs text-gray-medium`}>
                  {calculationType === "margin" ? "10%" : "20%"}
                </Text>
                <Text style={tw`text-xs text-gray-medium`}>
                  {calculationType === "margin"
                    ? "Standar 30-50%"
                    : "Standar 50-100%"}
                </Text>
                <Text style={tw`text-xs text-gray-medium`}>
                  {calculationType === "margin" ? "95%" : "300%"}
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Calculated Price */}
        <View style={tw`mb-8`}>
          <Text style={tw`text-gray-medium mb-2`}>Harga Jual per Unit</Text>
          <Text style={tw`text-4xl font-bold text-rachel-purple`}>
            Rp {formatCurrency(sellingPrice)}
          </Text>

          {/* Perhitungan untuk semua unit */}
          {totalCostPerUnit > 0 && sellingPrice > 0 && (
            <View style={tw`mt-4 bg-rachel-purple/5 rounded-xl p-4`}>
              <Text style={tw`text-dark-charcoal font-medium mb-3`}>
                Perhitungan untuk {jumlahUnit} unit:
              </Text>

              <View style={tw`gap-2`}>
                <View style={tw`flex-row justify-between`}>
                  <Text style={tw`text-sm text-gray-700`}>Total Modal:</Text>
                  <Text style={tw`text-sm font-medium`}>
                    Rp {formatCurrency(totalModalKeseluruhan)}
                  </Text>
                </View>

                <View style={tw`flex-row justify-between`}>
                  <Text style={tw`text-sm text-gray-700`}>
                    Total Pendapatan:
                  </Text>
                  <Text style={tw`text-sm font-medium text-green-600`}>
                    Rp {formatCurrency(sellingPrice * jumlahUnit)}
                  </Text>
                </View>

                <View style={tw`flex-row justify-between`}>
                  <Text style={tw`text-sm text-gray-700`}>Total Profit:</Text>
                  <Text style={tw`text-sm font-bold text-rachel-green`}>
                    Rp {formatCurrency(totalProfit)}
                  </Text>
                </View>
              </View>
            </View>
          )}

          <View style={tw`h-1 bg-rachel-purple/20 rounded-full mt-3`} />
        </View>

        {/* Profit per Unit */}
        <View style={tw`mb-8`}>
          <View style={tw`flex-row justify-between items-center mb-4`}>
            <Text style={tw`text-dark-charcoal font-medium`}>
              Untung per Unit
            </Text>
            <Text style={tw`text-lg font-bold text-rachel-green`}>
              Rp {formatCurrency(profitPerUnit)}
            </Text>
          </View>

          <View style={tw`h-2 bg-gray-200 rounded-full overflow-hidden`}>
            <View
              style={[
                tw`h-full rounded-full`,
                {
                  width: `${Math.min((profitPerUnit / sellingPrice) * 100, 100)}%`,
                  backgroundColor: profitPerUnit > 0 ? "#10B981" : "#EF4444",
                },
              ]}
            />
          </View>

          <View style={tw`flex-row justify-between mt-2`}>
            <Text style={tw`text-xs text-gray-medium`}>Modal</Text>
            <Text style={tw`text-xs text-gray-medium`}>Untung</Text>
            <Text style={tw`text-xs text-gray-medium`}>Harga</Text>
          </View>
        </View>

        {/* Margin Indicator */}
        <View style={tw`mb-8`}>
          <View style={tw`flex-row justify-between items-center mb-4`}>
            <Text style={tw`text-dark-charcoal font-medium`}>Margin</Text>
            <Text
              style={tw`text-lg font-bold ${
                currentMargin >= 50
                  ? "text-rachel-green"
                  : currentMargin >= 30
                    ? "text-rachel-purple"
                    : "text-rachel-pink"
              }`}
            >
              {currentMargin.toFixed(1)}%
            </Text>
          </View>

          <View style={tw`h-3 bg-gray-light rounded-full overflow-hidden`}>
            <View
              style={[
                tw`h-full rounded-full`,
                {
                  width: `${Math.min(currentMargin, 100)}%`,
                  backgroundColor:
                    currentMargin >= 50
                      ? "#4CD964"
                      : currentMargin >= 30
                        ? "#7B61FF"
                        : "#FF2D55",
                },
              ]}
            />
          </View>

          <View style={tw`flex-row justify-between mt-2`}>
            <Text style={tw`text-xs text-gray-medium`}>Rugi</Text>
            <Text style={tw`text-xs text-gray-medium`}>Minimal 30%</Text>
            <Text style={tw`text-xs text-gray-medium`}>Optimal</Text>
          </View>
        </View>

        {/* Quick Recommendations */}
        <View style={tw`mb-8`}>
          <Text style={tw`text-dark-charcoal font-medium mb-4`}>
            Rekomendasi Cepat
          </Text>
          <View style={tw`flex-row flex-wrap gap-3`}>
            {[
              {
                label: "Murah",
                percent: 30,
                type: "margin" as const,
                color: "#5AC8FA",
              },
              {
                label: "Standar",
                percent: 40,
                type: "margin" as const,
                color: "#7B61FF",
              },
              {
                label: "Premium",
                percent: 60,
                type: "margin" as const,
                color: "#4CD964",
              },
              {
                label: "Tinggi",
                percent: 100,
                type: "markup" as const,
                color: "#FF9500",
              },
            ].map((rec) => {
              const price =
                rec.type === "margin"
                  ? businessCalculations.calculateSellingPriceFromMargin(
                      totalCostPerUnit,
                      rec.percent,
                    )
                  : businessCalculations.calculateSellingPriceFromMarkup(
                      totalCostPerUnit,
                      rec.percent,
                    );

              return (
                <TouchableOpacity
                  key={rec.label}
                  onPress={() => applyQuickPrice(rec.percent, rec.type)}
                  style={tw`flex-1 min-w-[48%] h-24 bg-white border border-gray-light rounded-2xl p-4`}
                >
                  <Text style={tw`font-bold text-dark-charcoal mb-2`}>
                    {rec.label}
                  </Text>
                  <Text style={[tw`text-xl font-bold`, { color: rec.color }]}>
                    Rp {formatCurrency(Math.round(price / 100) * 100)}
                  </Text>
                  <Text style={tw`text-xs text-gray-medium mt-2`}>
                    {rec.percent}% {rec.type === "margin" ? "margin" : "markup"}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Validasi Harga */}
        {totalCostPerUnit > 0 && sellingPrice > 0 && (
          <View style={tw`mb-8 p-4 bg-gray-light/30 rounded-2xl`}>
            <Text style={tw`text-dark-charcoal font-medium mb-3`}>
              Validasi Harga
            </Text>

            <View style={tw`gap-2`}>
              <View style={tw`flex-row justify-between`}>
                <Text style={tw`text-sm text-gray-medium`}>
                  Profit per Unit:
                </Text>
                <Text style={tw`text-sm font-medium text-rachel-green`}>
                  Rp {formatCurrency(profitPerUnit)}
                </Text>
              </View>

              <View style={tw`flex-row justify-between`}>
                <Text style={tw`text-sm text-gray-medium`}>
                  Profit {jumlahUnit} unit:
                </Text>
                <Text style={tw`text-sm font-medium text-rachel-green`}>
                  Rp {formatCurrency(totalProfit)}
                </Text>
              </View>

              <View style={tw`flex-row justify-between`}>
                <Text style={tw`text-sm text-gray-medium`}>Markup Aktual:</Text>
                <Text style={tw`text-sm font-medium text-rachel-purple`}>
                  {businessCalculations
                    .calculateMarkup(totalCostPerUnit, sellingPrice)
                    .toFixed(1)}
                  %
                </Text>
              </View>

              <View style={tw`flex-row justify-between`}>
                <Text style={tw`text-sm text-gray-medium`}>Margin Aktual:</Text>
                <Text style={tw`text-sm font-medium text-rachel-purple`}>
                  {currentMargin.toFixed(1)}%
                </Text>
              </View>

              {currentMargin < 20 && (
                <View style={tw`mt-2 p-2 bg-yellow-50 rounded-lg`}>
                  <Text style={tw`text-xs text-yellow-700`}>
                    ⚠️ Margin di bawah 20% (profitabilitas rendah)
                  </Text>
                </View>
              )}

              {currentMargin > 80 && (
                <View style={tw`mt-2 p-2 bg-orange-50 rounded-lg`}>
                  <Text style={tw`text-xs text-orange-700`}>
                    ⚠️ Margin di atas 80% (harga mungkin tidak kompetitif)
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}
      </Animated.View>
    );
  };

  const renderStep4 = () => {
    const jumlahUnit = parseInt(totalUnit) || 1;
    const breakEvenPoint = calculateBreakEven();
    const monthlyRevenue =
      (product.sellingPrice || 0) * (product.targetSales || 0);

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
                onChangeText={(text) => {
                  const cleaned = text.replace(/[^0-9]/g, "");
                  const value = parseInt(cleaned) || 0;
                  setProduct({
                    ...product,
                    targetSales: Math.min(value, 99999),
                  });
                }}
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
                  {Math.ceil((product.targetSales || 0) / 30)}
                </Text>
              </View>
              <Text style={tw`text-gray-medium text-xs mt-1`}>per hari</Text>
            </View>
          </View>

          <View style={tw`mt-4`}>
            <Slider
              value={product.targetSales || 50}
              onValueChange={(value) =>
                setProduct({ ...product, targetSales: Math.round(value[0]) })
              }
              minimumValue={10}
              maximumValue={1000}
              step={10}
              minimumTrackTintColor="#7B61FF"
              maximumTrackTintColor="#E5E7EB"
              thumbTintColor="#7B61FF"
              containerStyle={tw`h-10`}
            />
            <View style={tw`flex-row justify-between mt-2`}>
              <Text style={tw`text-xs text-gray-medium`}>10 unit</Text>
              <Text style={tw`text-xs text-gray-medium`}>Standar 100-300</Text>
              <Text style={tw`text-xs text-gray-medium`}>1000 unit</Text>
            </View>
          </View>
        </View>

        {/* Ringkasan Modal */}
        <View style={tw`mb-8`}>
          <Text style={tw`text-dark-charcoal font-medium mb-4`}>
            Ringkasan Modal
          </Text>

          <View style={tw`gap-4`}>
            <View
              style={tw`flex-row justify-between items-center py-3 border-b border-gray-light`}
            >
              <Text style={tw`text-gray-medium`}>Modal per Unit</Text>
              <Text style={tw`font-bold text-dark-charcoal`}>
                Rp {formatCurrency(totalCostPerUnit)}
              </Text>
            </View>

            <View
              style={tw`flex-row justify-between items-center py-3 border-b border-gray-light`}
            >
              <Text style={tw`text-gray-medium`}>Jumlah Unit Produksi</Text>
              <Text style={tw`font-bold text-blue-600`}>{jumlahUnit} unit</Text>
            </View>

            <View
              style={tw`flex-row justify-between items-center py-3 border-b border-gray-light`}
            >
              <Text style={tw`text-gray-medium`}>Total Modal Awal</Text>
              <Text style={tw`font-bold text-blue-600`}>
                Rp {formatCurrency(totalModalKeseluruhan)}
              </Text>
            </View>

            <View
              style={tw`flex-row justify-between items-center py-3 border-b border-gray-light`}
            >
              <Text style={tw`text-gray-medium`}>Harga Jual per Unit</Text>
              <Text style={tw`font-bold text-rachel-purple`}>
                Rp {formatCurrency(product.sellingPrice || 0)}
              </Text>
            </View>

            <View style={tw`flex-row justify-between items-center py-3`}>
              <Text style={tw`text-gray-medium`}>Untung per Unit</Text>
              <Text style={tw`font-bold text-rachel-green`}>
                Rp {formatCurrency(profitPerUnit)}
              </Text>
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
                  Rp {formatCurrency(monthlyRevenue)}
                </Text>
              </View>
              <View style={tw`flex-row justify-between mb-2`}>
                <Text style={tw`text-gray-medium`}>Total Modal</Text>
                <Text style={tw`font-bold text-dark-charcoal`}>
                  Rp{" "}
                  {formatCurrency(
                    totalCostPerUnit * (product.targetSales || 0),
                  )}
                </Text>
              </View>
              <View style={tw`flex-row justify-between`}>
                <Text style={tw`text-gray-medium`}>Profit Bersih</Text>
                <Text style={tw`font-bold text-rachel-green`}>
                  Rp{" "}
                  {formatCurrency(profitPerUnit * (product.targetSales || 0))}
                </Text>
              </View>
            </View>

            {/* ROI */}
            <View style={tw`bg-blue-50 rounded-2xl p-5`}>
              <View style={tw`flex-row items-center mb-3`}>
                <Icon
                  name="chart-line"
                  size={20}
                  color="#5AC8FA"
                  style={tw`mr-3`}
                />
                <Text style={tw`font-bold text-dark-charcoal`}>
                  Return on Investment (ROI)
                </Text>
              </View>
              <View style={tw`flex-row justify-between items-center`}>
                <Text style={tw`text-gray-medium`}>ROI Bulanan:</Text>
                <Text style={tw`text-xl font-bold text-blue-600`}>
                  {(
                    ((profitPerUnit * (product.targetSales || 0)) /
                      (totalCostPerUnit * (product.targetSales || 0))) *
                    100
                  ).toFixed(1)}
                  %
                </Text>
              </View>
              <Text style={tw`text-sm text-gray-medium mt-2`}>
                ROI: {profitPerUnit > 0 ? "Positif" : "Negatif"} dengan profit
                Rp {formatCurrency(profitPerUnit)} per unit
              </Text>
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
            <Text style={tw`text-gray-medium mb-2`}>
              {breakEvenPoint === Infinity
                ? "Tidak akan mencapai BEP dengan profit negatif"
                : `Butuh jual ${breakEvenPoint} unit untuk balik modal`}
            </Text>

            {breakEvenPoint !== Infinity && breakEvenPoint > 0 && (
              <View style={tw`mt-4`}>
                <View style={tw`flex-row justify-between mb-1`}>
                  <Text style={tw`text-sm text-gray-medium`}>
                    Progress menuju BEP:
                  </Text>
                  <Text style={tw`text-sm font-medium text-blue-600`}>
                    {Math.min(
                      100,
                      Math.round(
                        ((product.targetSales || 0) / breakEvenPoint) * 100,
                      ),
                    )}
                    %
                  </Text>
                </View>
                <View style={tw`h-2 bg-gray-200 rounded-full overflow-hidden`}>
                  <View
                    style={{
                      width: `${Math.min(100, ((product.targetSales || 0) / breakEvenPoint) * 100)}%`,
                      height: "100%",
                      backgroundColor:
                        (product.targetSales || 0) >= breakEvenPoint
                          ? "#4CD964"
                          : "#FF9500",
                    }}
                  />
                </View>
                <Text style={tw`text-xs text-gray-medium mt-1`}>
                  {(product.targetSales || 0) >= breakEvenPoint
                    ? "✓ Sudah melebihi BEP"
                    : `Butuh ${breakEvenPoint - (product.targetSales || 0)} unit lagi`}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Analisis Produksi */}
        <View style={tw`mb-8`}>
          <View style={tw`bg-green-50 rounded-2xl p-5`}>
            <Text style={tw`font-bold text-dark-charcoal mb-3`}>
              Analisis Produksi
            </Text>

            <View style={tw`gap-3`}>
              <View style={tw`flex-row justify-between`}>
                <Text style={tw`text-gray-medium`}>Modal Awal:</Text>
                <Text style={tw`font-medium text-blue-600`}>
                  Rp {formatCurrency(totalModalKeseluruhan)}
                </Text>
              </View>

              <View style={tw`flex-row justify-between`}>
                <Text style={tw`text-gray-medium`}>Unit Produksi:</Text>
                <Text style={tw`font-medium text-blue-600`}>
                  {jumlahUnit} unit
                </Text>
              </View>

              <View style={tw`flex-row justify-between`}>
                <Text style={tw`text-gray-medium`}>
                  Profit Total jika terjual semua:
                </Text>
                <Text style={tw`font-medium text-green-600`}>
                  Rp {formatCurrency(totalProfit)}
                </Text>
              </View>

              <View
                style={tw`mt-4 p-3 rounded-lg ${
                  profitPerUnit <= 0
                    ? "bg-red-100"
                    : currentMargin < 20
                      ? "bg-yellow-100"
                      : currentMargin >= 50
                        ? "bg-green-100"
                        : "bg-blue-100"
                }`}
              >
                <Text
                  style={tw`text-center font-medium ${
                    profitPerUnit <= 0
                      ? "text-red-700"
                      : currentMargin < 20
                        ? "text-yellow-700"
                        : currentMargin >= 50
                          ? "text-green-700"
                          : "text-blue-700"
                  }`}
                >
                  {profitPerUnit <= 0
                    ? "⚠️ RUGI - Periksa harga jual"
                    : currentMargin < 20
                      ? "📊 RENDAH - Margin perlu ditingkatkan"
                      : currentMargin >= 50
                        ? "✅ OPTIMAL - Profitabilitas baik"
                        : "📈 BAIK - Profitabilitas standar"}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </Animated.View>
    );
  };

  // === MODAL TOTAL MODAL ===
  const renderTotalModalModal = () => {
    const jumlahUnit = parseInt(totalUnit) || 1;

    return (
      <Portal>
        <Modal
          visible={showTotalModal}
          onDismiss={() => setShowTotalModal(false)}
          contentContainerStyle={tw`bg-white mx-5 p-6 rounded-2xl max-h-[80%]`}
        >
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={tw`flex-row items-center justify-between mb-4`}>
              <Text style={tw`text-xl font-bold text-dark-charcoal`}>
                Detail Total Modal
              </Text>
              <TouchableOpacity onPress={() => setShowTotalModal(false)}>
                <Icon name="close" size={24} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            <Text style={tw`text-gray-700 mb-6`}>
              Rincian perhitungan modal untuk {jumlahUnit} unit produksi:
            </Text>

            {/* Rincian Biaya per Unit */}
            <View style={tw`mb-6`}>
              <Text style={tw`text-dark-charcoal font-medium mb-3`}>
                Biaya per Unit
              </Text>
              {costItems.map((item, index) => (
                <View
                  key={item.id}
                  style={tw`flex-row justify-between py-2 border-b border-gray-100`}
                >
                  <Text style={tw`text-gray-700`}>
                    {index + 1}. {item.name}
                  </Text>
                  <Text style={tw`font-medium`}>
                    Rp {formatCurrency(item.cost)}
                  </Text>
                </View>
              ))}
              <View
                style={tw`flex-row justify-between py-3 border-t border-gray-300 mt-2`}
              >
                <Text style={tw`font-bold text-dark-charcoal`}>
                  Total per Unit:
                </Text>
                <Text style={tw`font-bold text-blue-600`}>
                  Rp {formatCurrency(totalCostPerUnit)}
                </Text>
              </View>
            </View>

            {/* Perhitungan untuk Semua Unit */}
            <View style={tw`mb-6`}>
              <Text style={tw`text-dark-charcoal font-medium mb-3`}>
                Perhitungan untuk {jumlahUnit} Unit
              </Text>

              <View style={tw`bg-blue-50 rounded-xl p-4`}>
                <View style={tw`flex-row justify-between mb-2`}>
                  <Text style={tw`text-gray-700`}>Modal per unit:</Text>
                  <Text style={tw`font-medium`}>
                    Rp {formatCurrency(totalCostPerUnit)}
                  </Text>
                </View>

                <View style={tw`flex-row justify-between mb-2`}>
                  <Text style={tw`text-gray-700`}>× Jumlah unit:</Text>
                  <Text style={tw`font-medium`}>{jumlahUnit} unit</Text>
                </View>

                <View style={tw`h-px bg-gray-300 my-2`} />

                <View style={tw`flex-row justify-between`}>
                  <Text style={tw`font-bold text-gray-800`}>Total Modal:</Text>
                  <Text style={tw`font-bold text-blue-600 text-lg`}>
                    Rp {formatCurrency(totalModalKeseluruhan)}
                  </Text>
                </View>
              </View>

              {/* Estimasi per Batch */}
              {batchSize && (
                <View style={tw`mt-4 bg-green-50 rounded-xl p-4`}>
                  <Text style={tw`font-medium text-green-800 mb-2`}>
                    Estimasi per Batch ({batchSize})
                  </Text>
                  <Text style={tw`text-gray-700`}>
                    {batchSize} × Rp {formatCurrency(totalCostPerUnit)} = Rp{" "}
                    {formatCurrency(totalModalKeseluruhan)}
                  </Text>
                </View>
              )}
            </View>

            {/* Rekomendasi Modal */}
            <View style={tw`mb-6`}>
              <Text style={tw`text-dark-charcoal font-medium mb-3`}>
                Rekomendasi
              </Text>

              <View style={tw`gap-2`}>
                {totalModalKeseluruhan < 100000 ? (
                  <View style={tw`bg-green-100 rounded-lg p-3`}>
                    <Text style={tw`text-green-800 font-medium`}>
                      ✅ Modal rendah, cocok untuk usaha kecil
                    </Text>
                  </View>
                ) : totalModalKeseluruhan < 500000 ? (
                  <View style={tw`bg-blue-100 rounded-lg p-3`}>
                    <Text style={tw`text-blue-800 font-medium`}>
                      📊 Modal sedang, pertimbangkan produksi bertahap
                    </Text>
                  </View>
                ) : (
                  <View style={tw`bg-orange-100 rounded-lg p-3`}>
                    <Text style={tw`text-orange-800 font-medium`}>
                      ⚠️ Modal tinggi, evaluasi kelayakan bisnis
                    </Text>
                  </View>
                )}

                <View style={tw`bg-gray-100 rounded-lg p-3`}>
                  <Text style={tw`text-gray-700 text-sm`}>
                    💡 Tips: Mulai dengan produksi{" "}
                    {Math.max(1, Math.floor(jumlahUnit / 2))} unit terlebih
                    dahulu untuk uji pasar
                  </Text>
                </View>
              </View>
            </View>

            {/* Tombol Tutup */}
            <TouchableOpacity
              onPress={() => setShowTotalModal(false)}
              style={tw`h-12 bg-blue-500 rounded-xl items-center justify-center mt-4`}
            >
              <Text style={tw`text-white font-medium`}>Tutup</Text>
            </TouchableOpacity>
          </ScrollView>
        </Modal>
      </Portal>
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
            maxLength={50}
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

          <TouchableOpacity
            onPress={resetForm}
            style={tw`w-10 h-10 rounded-full bg-gray-light items-center justify-center`}
          >
            <Icon name="refresh" size={20} color="#374151" />
          </TouchableOpacity>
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
              (step === 1 &&
                (!product.name?.trim() || product.name.trim().length < 2)) ||
              (step === 2 && totalCostPerUnit <= 0) ||
              (step === 3 &&
                ((product.sellingPrice || 0) <= 0 ||
                  (product.sellingPrice || 0) <= totalCostPerUnit))
                ? "bg-gray-light"
                : "bg-rachel-purple"
            }`}
            disabled={
              loading ||
              (step === 1 &&
                (!product.name?.trim() || product.name.trim().length < 2)) ||
              (step === 2 && totalCostPerUnit <= 0) ||
              (step === 3 &&
                ((product.sellingPrice || 0) <= 0 ||
                  (product.sellingPrice || 0) <= totalCostPerUnit))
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

        {step === 3 && (product.sellingPrice || 0) <= totalCostPerUnit && (
          <Text style={tw`text-red-500 text-xs text-center mt-2`}>
            ⚠️ Harga jual harus lebih besar dari modal
          </Text>
        )}
      </View>

      {renderCategoryModal()}
      {renderTotalModalModal()}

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
