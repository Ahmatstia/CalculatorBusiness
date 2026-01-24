import React, { useState, useRef, useEffect } from "react";
import {
  View,
  ScrollView,
  Text,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
  Animated,
  Easing,
} from "react-native";
import { TextInput, Snackbar, HelperText } from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { Slider } from "@miblanchard/react-native-slider";
import Reanimated, {
  FadeIn,
  FadeInDown,
  FadeInUp,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";

const { width } = Dimensions.get("window");

export default function ModalCalculatorScreen({ navigation }: any) {
  // === STATE UNTUK KALKULATOR MODAL CEPAT ===
  const [calculatorMode, setCalculatorMode] = useState<
    "modal-to-unit" | "harga-to-modal" | "target-profit" | "unit-calculation"
  >("modal-to-unit");

  // Sub-mode untuk unit calculation
  const [unitCalculationSubMode, setUnitCalculationSubMode] = useState<
    "analyze" | "generate-price"
  >("analyze");

  // Cara hitung untung
  const [calculationType, setCalculationType] = useState<"markup" | "margin">(
    "markup",
  );

  const [inputs, setInputs] = useState({
    modalTotal: "",
    hargaJual: "",
    modalPerUnit: "",
    targetProfit: "",
    targetUnit: "100",
  });

  const [targetPercent, setTargetPercent] = useState<string>("50");
  const [targetPercentGen, setTargetPercentGen] = useState<string>("50");
  const [result, setResult] = useState<any>(null);
  const [isCalculating, setIsCalculating] = useState(false);

  // UI State
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState("");

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
        easing: Easing.out(Easing.cubic),
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
        easing: Easing.out(Easing.cubic),
      }),
    ]).start();
  }, []);

  // === FUNGSI BANTU ===
  const formatCurrency = (value: number): string => {
    if (isNaN(value) || !isFinite(value)) return "0";
    return Math.round(value).toLocaleString("id-ID");
  };

  const parseCurrency = (text: string): number => {
    if (!text) return 0;
    const numeric = parseFloat(text.replace(/\./g, "").replace(",", "."));
    return isNaN(numeric) ? 0 : numeric;
  };

  const formatInput = (text: string): string => {
    const numeric = text.replace(/[^0-9]/g, "");
    if (numeric === "") return "";
    return parseInt(numeric).toLocaleString("id-ID");
  };

  // === FUNGSI PERHITUNGAN ===

  // Hitung dari modal (untung dari modal)
  const calculateFromModal = (hargaJual: number, percent: number): number => {
    const markup = percent / 100;
    return hargaJual / (1 + markup);
  };

  // Hitung dari harga (untung dari harga)
  const calculateFromPrice = (hargaJual: number, percent: number): number => {
    const margin = percent / 100;
    return hargaJual * (1 - margin);
  };

  // === PERHITUNGAN KALKULATOR MODAL CEPAT ===
  const calculate = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsCalculating(true);

    await new Promise((resolve) => setTimeout(resolve, 300));

    try {
      if (calculatorMode === "unit-calculation") {
        if (unitCalculationSubMode === "analyze") {
          calculateUnitAnalysis();
        } else {
          calculateUnitGeneratePrice();
        }
        setIsCalculating(false);
        return;
      }

      const percent = parseFloat(targetPercent) || 50;

      // Validasi
      if (calculationType === "margin") {
        if (percent >= 100) {
          showSnackbar("Persen untung dari harga tidak boleh 100% atau lebih");
          setIsCalculating(false);
          return;
        }
      }

      switch (calculatorMode) {
        case "modal-to-unit":
          calculateModalToUnit();
          break;
        case "harga-to-modal":
          calculateHargaToModal();
          break;
        case "target-profit":
          calculateTargetProfit();
          break;
      }
    } finally {
      setIsCalculating(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const calculateModalToUnit = () => {
    const modalTotal = parseCurrency(inputs.modalTotal);
    const hargaJual = parseCurrency(inputs.hargaJual);
    const percent = parseFloat(targetPercent) / 100;

    if (modalTotal <= 0 || hargaJual <= 0) {
      showSnackbar("Masukkan modal total dan harga jual yang valid");
      return;
    }

    let modalPerUnit: number;

    if (calculationType === "markup") {
      modalPerUnit = hargaJual / (1 + percent);
    } else {
      modalPerUnit = hargaJual * (1 - percent);
    }

    if (modalPerUnit <= 0) {
      showSnackbar("Persen untung terlalu tinggi, modal jadi negatif");
      return;
    }

    const unitDapat = Math.floor(modalTotal / modalPerUnit);

    if (unitDapat <= 0) {
      showSnackbar("Modal tidak cukup untuk beli 1 unit");
      return;
    }

    const profitPerUnit = hargaJual - modalPerUnit;
    const totalProfit = unitDapat * profitPerUnit;
    const totalModalDigunakan = unitDapat * modalPerUnit;
    const sisaModal = modalTotal - totalModalDigunakan;

    // Hitung persen aktual
    const actualMargin = (profitPerUnit / hargaJual) * 100;
    const actualMarkup = (profitPerUnit / modalPerUnit) * 100;

    setResult({
      type: "modal-to-unit",
      unitDapat,
      modalPerUnit,
      hargaJual,
      profitPerUnit,
      totalProfit,
      totalModalDigunakan,
      sisaModal,
      targetPercent: parseFloat(targetPercent),
      calculationType,
      actualMargin: parseFloat(actualMargin.toFixed(2)),
      actualMarkup: parseFloat(actualMarkup.toFixed(2)),
      isProfitable: profitPerUnit > 0,
    });
  };

  const calculateHargaToModal = () => {
    const hargaJual = parseCurrency(inputs.hargaJual);
    const percent = parseFloat(targetPercent) / 100;

    if (hargaJual <= 0) {
      showSnackbar("Masukkan harga jual yang valid");
      return;
    }

    let modalPerUnit: number;

    if (calculationType === "markup") {
      modalPerUnit = hargaJual / (1 + percent);
    } else {
      modalPerUnit = hargaJual * (1 - percent);
    }

    const profitPerUnit = hargaJual - modalPerUnit;

    const modalTotal = parseCurrency(inputs.modalPerUnit);
    let unitDapat = 0;
    let totalProfit = 0;
    let totalModalDigunakan = 0;

    if (modalTotal > 0) {
      unitDapat = Math.floor(modalTotal / modalPerUnit);
      totalProfit = unitDapat * profitPerUnit;
      totalModalDigunakan = unitDapat * modalPerUnit;
    }

    // Hitung persen aktual
    const actualMargin = (profitPerUnit / hargaJual) * 100;
    const actualMarkup = (profitPerUnit / modalPerUnit) * 100;

    setResult({
      type: "harga-to-modal",
      hargaJual,
      modalPerUnit,
      profitPerUnit,
      targetPercent: parseFloat(targetPercent),
      calculationType,
      actualMargin: parseFloat(actualMargin.toFixed(2)),
      actualMarkup: parseFloat(actualMarkup.toFixed(2)),
      ...(modalTotal > 0 && {
        unitDapat,
        totalProfit,
        totalModalDigunakan,
        sisaModal: modalTotal - totalModalDigunakan,
      }),
    });
  };

  const calculateTargetProfit = () => {
    const targetProfit = parseCurrency(inputs.targetProfit);
    const unitTarget = parseInt(inputs.targetUnit) || 100;
    const percent = parseFloat(targetPercent) / 100;

    if (targetProfit <= 0 || unitTarget <= 0) {
      showSnackbar("Masukkan target profit dan jumlah unit yang valid");
      return;
    }

    const profitPerUnit = targetProfit / unitTarget;
    let hargaJual: number;
    let modalPerUnit: number;

    if (calculationType === "markup") {
      if (percent === 0) {
        showSnackbar("Persen untung tidak boleh 0%");
        return;
      }
      modalPerUnit = profitPerUnit / percent;
      hargaJual = modalPerUnit + profitPerUnit;
    } else {
      if (percent === 0) {
        showSnackbar("Persen untung tidak boleh 0%");
        return;
      }
      hargaJual = profitPerUnit / percent;
      modalPerUnit = hargaJual - profitPerUnit;
    }

    const totalModal = modalPerUnit * unitTarget;

    // Hitung persen aktual
    const actualMargin = (profitPerUnit / hargaJual) * 100;
    const actualMarkup = (profitPerUnit / modalPerUnit) * 100;

    setResult({
      type: "target-profit",
      targetProfit,
      unitTarget,
      hargaJual,
      modalPerUnit,
      profitPerUnit,
      totalModal,
      targetPercent: parseFloat(targetPercent),
      calculationType,
      actualMargin: parseFloat(actualMargin.toFixed(2)),
      actualMarkup: parseFloat(actualMarkup.toFixed(2)),
    });
  };

  const calculateUnitAnalysis = () => {
    const unit = parseInt(inputs.targetUnit) || 0;
    const modalTotal = parseCurrency(inputs.modalTotal);
    const hargaJual = parseCurrency(inputs.hargaJual);

    if (unit <= 0) {
      showSnackbar("Masukkan jumlah unit yang valid (minimal 1)");
      return;
    }

    if (modalTotal <= 0 && inputs.modalPerUnit === "") {
      showSnackbar("Masukkan modal total atau modal per unit");
      return;
    }

    let modalPerUnit: number;
    let totalModalDigunakan: number;

    if (modalTotal > 0) {
      modalPerUnit = modalTotal / unit;
      totalModalDigunakan = modalTotal;
    } else {
      modalPerUnit = parseCurrency(inputs.modalPerUnit);
      totalModalDigunakan = modalPerUnit * unit;
    }

    if (modalPerUnit <= 0) {
      showSnackbar("Modal per unit harus lebih dari 0");
      return;
    }

    if (hargaJual <= 0) {
      showSnackbar("Masukkan harga jual yang valid");
      return;
    }

    const profitPerUnit = hargaJual - modalPerUnit;
    const totalProfit = profitPerUnit * unit;
    const margin = (profitPerUnit / hargaJual) * 100;
    const markup = (profitPerUnit / modalPerUnit) * 100;

    setResult({
      type: "unit-analysis",
      unit,
      modalPerUnit,
      hargaJual,
      profitPerUnit,
      totalProfit,
      totalModalDigunakan,
      margin: parseFloat(margin.toFixed(2)),
      markup: parseFloat(markup.toFixed(2)),
      isProfitable: profitPerUnit > 0,
    });
  };

  const calculateUnitGeneratePrice = () => {
    const unit = parseInt(inputs.targetUnit) || 0;
    const modalTotal = parseCurrency(inputs.modalTotal);
    const percent = parseFloat(targetPercentGen) / 100;

    if (unit <= 0 || modalTotal <= 0) {
      showSnackbar("Masukkan jumlah unit dan modal yang valid");
      return;
    }

    if (calculationType === "margin" && percent >= 1) {
      showSnackbar("Persen untung dari harga harus antara 0-99%");
      return;
    }

    const modalPerUnit = modalTotal / unit;

    let hargaJual: number;

    if (calculationType === "markup") {
      hargaJual = modalPerUnit * (1 + percent);
    } else {
      hargaJual = modalPerUnit / (1 - percent);
    }

    if (hargaJual <= 0 || !isFinite(hargaJual)) {
      showSnackbar("Perhitungan menghasilkan harga tidak valid");
      return;
    }

    const profitPerUnit = hargaJual - modalPerUnit;
    const totalProfit = profitPerUnit * unit;
    const actualMargin = (profitPerUnit / hargaJual) * 100;
    const actualMarkup = (profitPerUnit / modalPerUnit) * 100;

    setResult({
      type: "unit-generate-price",
      unit,
      modalPerUnit,
      hargaJual,
      profitPerUnit,
      totalProfit,
      totalModal: modalTotal,
      targetPercent: parseFloat(targetPercentGen),
      calculationType,
      actualMargin: parseFloat(actualMargin.toFixed(2)),
      actualMarkup: parseFloat(actualMarkup.toFixed(2)),
      isProfitable: profitPerUnit > 0,
    });
  };

  const showSnackbar = (message: string) => {
    setSnackbarMessage(message);
    setSnackbarVisible(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  };

  const resetQuickCalculator = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setInputs({
      modalTotal: "",
      hargaJual: "",
      modalPerUnit: "",
      targetProfit: "",
      targetUnit: "100",
    });
    setTargetPercent("50");
    setTargetPercentGen("50");
    setCalculationType("markup");
    setResult(null);
  };

  const applyToProduct = () => {
    if (result) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      navigation.navigate("AddProductTab", {
        calculatorData: result,
        mode: calculatorMode,
      });
    }
  };

  // Toggle cara hitung
  const toggleCalculationType = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCalculationType(calculationType === "markup" ? "margin" : "markup");
  };

  // === RENDER FUNCTIONS ===
  const renderHeader = () => (
    <View
      style={{
        paddingTop: 60,
        paddingBottom: 24,
        paddingHorizontal: 24,
        backgroundColor: "#ffffff",
        borderBottomWidth: 1,
        borderBottomColor: "#f3f4f6",
      }}
    ></View>
  );

  const renderModeSelector = () => (
    <Reanimated.View
      entering={FadeInUp.duration(400).delay(100)}
      style={{ paddingHorizontal: 24, marginTop: 8, marginBottom: 16 }}
    >
      <View style={{ flexDirection: "row", gap: 8 }}>
        {[
          {
            value: "modal-to-unit",
            label: "Modal",
            icon: "cash",
            desc: "Modal → Unit",
          },
          {
            value: "harga-to-modal",
            label: "Harga",
            icon: "tag",
            desc: "Harga → Modal",
          },
          {
            value: "target-profit",
            label: "Target",
            icon: "target",
            desc: "Target Untung",
          },
          {
            value: "unit-calculation",
            label: "Analisis",
            icon: "chart-bar",
            desc: "Cek Untung",
          },
        ].map((mode) => (
          <TouchableOpacity
            key={mode.value}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setCalculatorMode(mode.value as any);
              resetQuickCalculator();
              if (mode.value === "unit-calculation") {
                setUnitCalculationSubMode("analyze");
              }
            }}
            style={{
              flex: 1,
              alignItems: "center",
              paddingVertical: 12,
              paddingHorizontal: 4,
              borderRadius: 12,
              backgroundColor:
                calculatorMode === mode.value ? "#0a0a0a" : "#ffffff",
              borderWidth: 1,
              borderColor:
                calculatorMode === mode.value ? "#0a0a0a" : "#e5e7eb",
            }}
          >
            <Icon
              name={mode.icon}
              size={18}
              color={calculatorMode === mode.value ? "#ffffff" : "#4b5563"}
              style={{ marginBottom: 6 }}
            />
            <Text
              style={{
                fontSize: 12,
                fontWeight: "600",
                textAlign: "center",
                color: calculatorMode === mode.value ? "#ffffff" : "#4b5563",
              }}
            >
              {mode.label}
            </Text>
            <Text
              style={{
                fontSize: 9,
                textAlign: "center",
                color: calculatorMode === mode.value ? "#d1d5db" : "#9ca3af",
                marginTop: 2,
              }}
            >
              {mode.desc}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Sub-mode untuk Unit Calculation */}
      {calculatorMode === "unit-calculation" && (
        <Reanimated.View
          entering={FadeIn.duration(300)}
          style={{
            marginTop: 12,
            flexDirection: "row",
            backgroundColor: "#f8fafc",
            borderRadius: 10,
            padding: 2,
          }}
        >
          {[
            { value: "analyze", label: "Cek Untung", icon: "chart-bar" },
            {
              value: "generate-price",
              label: "Cari Harga",
              icon: "calculator",
            },
          ].map((subMode) => (
            <TouchableOpacity
              key={subMode.value}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setUnitCalculationSubMode(subMode.value as any);
              }}
              style={{
                flex: 1,
                paddingVertical: 10,
                borderRadius: 8,
                alignItems: "center",
                flexDirection: "row",
                justifyContent: "center",
                backgroundColor:
                  unitCalculationSubMode === subMode.value
                    ? "#ffffff"
                    : "transparent",
                borderWidth: 1,
                borderColor:
                  unitCalculationSubMode === subMode.value
                    ? "#e5e7eb"
                    : "transparent",
              }}
            >
              <Icon
                name={subMode.icon}
                size={16}
                color={
                  unitCalculationSubMode === subMode.value
                    ? "#0a0a0a"
                    : "#9ca3af"
                }
                style={{ marginRight: 8 }}
              />
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "500",
                  color:
                    unitCalculationSubMode === subMode.value
                      ? "#0a0a0a"
                      : "#6b7280",
                }}
              >
                {subMode.label}
              </Text>
            </TouchableOpacity>
          ))}
        </Reanimated.View>
      )}
    </Reanimated.View>
  );

  const renderInputField = (
    label: string,
    value: string,
    onChange: (text: string) => void,
    prefix: string,
    placeholder: string,
    helperText?: string,
    keyboardType: "numeric" | "decimal-pad" = "numeric",
    isCurrency: boolean = true,
  ) => (
    <View style={{ marginBottom: 12 }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          marginBottom: 6,
        }}
      >
        <Text
          style={{
            fontSize: 12,
            fontWeight: "600",
            color: "#4b5563",
            flex: 1,
          }}
        >
          {label}
        </Text>
        {helperText && (
          <Text
            style={{
              fontSize: 10,
              color: "#9ca3af",
              textAlign: "right",
            }}
          >
            {helperText}
          </Text>
        )}
      </View>
      <View
        style={{
          backgroundColor: "#ffffff",
          borderRadius: 8,
          borderWidth: 1,
          borderColor: "#e5e7eb",
          overflow: "hidden",
          flexDirection: "row",
          alignItems: "center",
          height: 44,
          paddingHorizontal: 12,
        }}
      >
        <View style={{ marginRight: 10 }}>
          {isCurrency ? (
            <Text style={{ color: "#6b7280", fontWeight: "500", fontSize: 13 }}>
              {prefix}
            </Text>
          ) : (
            <Icon name={prefix} size={14} color="#9ca3af" />
          )}
        </View>
        <TextInput
          value={value}
          onChangeText={(text) => {
            const formatted = isCurrency ? formatInput(text) : text;
            onChange(formatted);
          }}
          keyboardType={keyboardType}
          placeholder={placeholder}
          placeholderTextColor="#9ca3af"
          style={{
            flex: 1,
            color: "#111827",
            fontSize: 14,
            fontWeight: "500",
            paddingVertical: 12,
            paddingHorizontal: 0,
          }}
          underlineColor="transparent"
          activeUnderlineColor="transparent"
          theme={{ colors: { text: "#111827", placeholder: "#9ca3af" } }}
        />
      </View>
    </View>
  );

  // Render cara hitung untung
  const renderCalculationTypeToggle = () => (
    <Reanimated.View
      entering={FadeIn.duration(300)}
      style={{
        marginBottom: 16,
        backgroundColor: "#f8fafc",
        borderRadius: 10,
        padding: 14,
        borderWidth: 1,
        borderColor: "#e5e7eb",
      }}
    >
      <Text
        style={{
          fontSize: 13,
          fontWeight: "600",
          color: "#374151",
          marginBottom: 8,
        }}
      >
        Cara Hitung Untung
      </Text>

      <View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}>
        <TouchableOpacity
          onPress={() => setCalculationType("markup")}
          style={{
            flex: 1,
            padding: 12,
            backgroundColor:
              calculationType === "markup" ? "#111827" : "#ffffff",
            borderRadius: 8,
            borderWidth: 2,
            borderColor: calculationType === "markup" ? "#111827" : "#e5e7eb",
            alignItems: "center",
          }}
        >
          <Icon
            name="cash"
            size={20}
            color={calculationType === "markup" ? "#ffffff" : "#111827"}
          />
          <Text
            style={{
              fontSize: 12,
              fontWeight: "600",
              color: calculationType === "markup" ? "#ffffff" : "#111827",
              marginTop: 4,
            }}
          >
            Dari Modal
          </Text>
          <Text
            style={{
              fontSize: 10,
              color: calculationType === "markup" ? "#d1d5db" : "#6b7280",
              textAlign: "center",
              marginTop: 2,
            }}
          >
            "Mau untung 50% dari modal"
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setCalculationType("margin")}
          style={{
            flex: 1,
            padding: 12,
            backgroundColor:
              calculationType === "margin" ? "#3a7cff" : "#ffffff",
            borderRadius: 8,
            borderWidth: 2,
            borderColor: calculationType === "margin" ? "#3a7cff" : "#e5e7eb",
            alignItems: "center",
          }}
        >
          <Icon
            name="tag"
            size={20}
            color={calculationType === "margin" ? "#ffffff" : "#3a7cff"}
          />
          <Text
            style={{
              fontSize: 12,
              fontWeight: "600",
              color: calculationType === "margin" ? "#ffffff" : "#3a7cff",
              marginTop: 4,
            }}
          >
            Dari Harga
          </Text>
          <Text
            style={{
              fontSize: 10,
              color: calculationType === "margin" ? "#ffffff" : "#6b7280",
              textAlign: "center",
              marginTop: 2,
            }}
          >
            "Mau untung 33% dari harga"
          </Text>
        </TouchableOpacity>
      </View>

      <View
        style={{
          backgroundColor:
            calculationType === "markup" ? "#11182710" : "#3a7cff10",
          borderRadius: 6,
          padding: 10,
          borderLeftWidth: 3,
          borderLeftColor: calculationType === "markup" ? "#111827" : "#3a7cff",
        }}
      >
        <Text style={{ fontSize: 11, color: "#374151", fontWeight: "500" }}>
          {calculationType === "markup"
            ? "📌 Contoh Mudah:"
            : "📌 Contoh Mudah:"}
        </Text>
        <Text style={{ fontSize: 10, color: "#6b7280", marginTop: 2 }}>
          {calculationType === "markup"
            ? "Modal 10.000 → Untung 50% → Harga 15.000"
            : "Harga 15.000 → Untung 33% → Modal 10.000"}
        </Text>
      </View>
    </Reanimated.View>
  );

  const renderQuickCalculator = () => (
    <Reanimated.View
      entering={FadeInUp.duration(400).delay(200)}
      style={{ paddingHorizontal: 16 }}
    >
      <View
        style={{
          backgroundColor: "#ffffff",
          borderRadius: 12,
          padding: 16,
          borderWidth: 1,
          borderColor: "#f3f4f6",
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 1 },
          shadowOpacity: 0.04,
          shadowRadius: 3,
          elevation: 1,
        }}
      >
        {/* Header yang lebih compact */}
        <View style={{ marginBottom: 20 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: 8,
            }}
          >
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                backgroundColor: "#f8fafc",
                alignItems: "center",
                justifyContent: "center",
                marginRight: 12,
                borderWidth: 1,
                borderColor: "#e5e7eb",
              }}
            >
              <Icon
                name={
                  calculatorMode === "modal-to-unit"
                    ? "cash"
                    : calculatorMode === "harga-to-modal"
                      ? "tag"
                      : calculatorMode === "target-profit"
                        ? "target"
                        : unitCalculationSubMode === "analyze"
                          ? "chart-bar"
                          : "calculator"
                }
                size={16}
                color="#111827"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "700",
                  color: "#111827",
                  letterSpacing: -0.3,
                }}
              >
                {calculatorMode === "unit-calculation" &&
                unitCalculationSubMode === "analyze"
                  ? "Cek Untung Produk"
                  : calculatorMode === "unit-calculation" &&
                      unitCalculationSubMode === "generate-price"
                    ? "Cari Harga Jual"
                    : calculatorMode === "modal-to-unit"
                      ? "Modal → Unit"
                      : calculatorMode === "harga-to-modal"
                        ? "Harga → Modal"
                        : "Target Untung"}
              </Text>
              <Text
                style={{
                  color: "#6b7280",
                  fontSize: 12,
                  marginTop: 2,
                }}
              >
                {calculatorMode === "unit-calculation" &&
                unitCalculationSubMode === "analyze"
                  ? "Cek apakah produknya untung atau rugi"
                  : calculatorMode === "unit-calculation" &&
                      unitCalculationSubMode === "generate-price"
                    ? "Tentukan harga jual yang pas"
                    : calculatorMode === "modal-to-unit"
                      ? "Hitung unit yang bisa dibeli"
                      : calculatorMode === "harga-to-modal"
                        ? "Cari tahu modal per unit"
                        : "Tentukan harga untuk target untung"}
              </Text>
            </View>
          </View>
        </View>

        {/* Cara Hitung Untung untuk mode tertentu */}
        {(calculatorMode === "modal-to-unit" ||
          calculatorMode === "harga-to-modal" ||
          calculatorMode === "target-profit" ||
          (calculatorMode === "unit-calculation" &&
            unitCalculationSubMode === "generate-price")) &&
          renderCalculationTypeToggle()}

        {/* Input Section */}
        <View>
          {calculatorMode === "modal-to-unit" && (
            <>
              {renderInputField(
                "Modal Total",
                inputs.modalTotal,
                (text) => setInputs({ ...inputs, modalTotal: text }),
                "Rp",
                "500.000",
                "Uang yang siap diinvestasikan",
              )}

              {renderInputField(
                "Harga Jual",
                inputs.hargaJual,
                (text) => setInputs({ ...inputs, hargaJual: text }),
                "Rp",
                "10.000",
                "Per unit",
              )}
            </>
          )}

          {calculatorMode === "harga-to-modal" && (
            <>
              {renderInputField(
                "Harga Jual",
                inputs.hargaJual,
                (text) => setInputs({ ...inputs, hargaJual: text }),
                "Rp",
                "15.000",
                "Per unit",
              )}

              {renderInputField(
                "Modal Tersedia",
                inputs.modalPerUnit,
                (text) => setInputs({ ...inputs, modalPerUnit: text }),
                "Rp",
                "300.000",
                "Opsional",
              )}
            </>
          )}

          {calculatorMode === "target-profit" && (
            <>
              {renderInputField(
                "Target Untung",
                inputs.targetProfit,
                (text) => setInputs({ ...inputs, targetProfit: text }),
                "Rp",
                "1.000.000",
                "Total untung yang diinginkan",
              )}

              {renderInputField(
                "Jumlah Unit",
                inputs.targetUnit,
                (text) =>
                  setInputs({
                    ...inputs,
                    targetUnit: text.replace(/[^0-9]/g, ""),
                  }),
                "numeric",
                "100",
                "Unit yang akan dijual",
                "numeric",
                false,
              )}
            </>
          )}

          {/* MODE UNIT CALCULATION - ANALYZE */}
          {calculatorMode === "unit-calculation" &&
            unitCalculationSubMode === "analyze" && (
              <>
                {renderInputField(
                  "Jumlah Unit",
                  inputs.targetUnit,
                  (text) =>
                    setInputs({
                      ...inputs,
                      targetUnit: text.replace(/[^0-9]/g, ""),
                    }),
                  "numeric",
                  "100",
                  "Unit yang dibeli/dijual",
                  "numeric",
                  false,
                )}

                <View style={{ marginBottom: 12 }}>
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "600",
                      color: "#4b5563",
                      marginBottom: 6,
                    }}
                  >
                    Input Modal
                  </Text>

                  <View style={{ flexDirection: "row", gap: 8 }}>
                    <View style={{ flex: 1 }}>
                      {renderInputField(
                        "Modal Total",
                        inputs.modalTotal,
                        (text) => setInputs({ ...inputs, modalTotal: text }),
                        "Rp",
                        "500.000",
                        "",
                      )}
                    </View>
                    <View style={{ flex: 1 }}>
                      {renderInputField(
                        "Modal per Unit",
                        inputs.modalPerUnit,
                        (text) => setInputs({ ...inputs, modalPerUnit: text }),
                        "Rp",
                        "5.000",
                        "",
                      )}
                    </View>
                  </View>
                  <Text
                    style={{
                      marginTop: 4,
                      fontSize: 10,
                      color: "#9ca3af",
                      textAlign: "center",
                    }}
                  >
                    Isi salah satu: modal total atau modal per unit
                  </Text>
                </View>

                {renderInputField(
                  "Harga Jual",
                  inputs.hargaJual,
                  (text) => setInputs({ ...inputs, hargaJual: text }),
                  "Rp",
                  "10.000",
                  "Per unit",
                )}
              </>
            )}

          {/* MODE UNIT CALCULATION - GENERATE PRICE */}
          {calculatorMode === "unit-calculation" &&
            unitCalculationSubMode === "generate-price" && (
              <>
                {renderInputField(
                  "Jumlah Unit",
                  inputs.targetUnit,
                  (text) =>
                    setInputs({
                      ...inputs,
                      targetUnit: text.replace(/[^0-9]/g, ""),
                    }),
                  "numeric",
                  "100",
                  "Unit yang diproduksi",
                  "numeric",
                  false,
                )}

                {renderInputField(
                  "Modal Total",
                  inputs.modalTotal,
                  (text) => setInputs({ ...inputs, modalTotal: text }),
                  "Rp",
                  "500.000",
                  "Total yang dikeluarkan",
                )}
              </>
            )}

          {/* Input Persen Untung */}
          {(calculatorMode === "modal-to-unit" ||
            calculatorMode === "harga-to-modal" ||
            calculatorMode === "target-profit" ||
            (calculatorMode === "unit-calculation" &&
              unitCalculationSubMode === "generate-price")) && (
            <Reanimated.View
              entering={FadeIn.duration(400)}
              style={{ marginTop: 16 }}
            >
              <View
                style={{
                  backgroundColor: "#f8fafc",
                  borderRadius: 10,
                  padding: 14,
                  borderWidth: 1,
                  borderColor: "#e5e7eb",
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 12,
                  }}
                >
                  <View>
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: "600",
                        color: "#374151",
                        marginBottom: 2,
                      }}
                    >
                      Target Untung
                    </Text>
                    <Text style={{ fontSize: 11, color: "#6b7280" }}>
                      {calculationType === "markup"
                        ? "Berapa % untung dari modal?"
                        : "Berapa % untung dari harga?"}
                    </Text>
                  </View>
                  <View
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                      backgroundColor:
                        calculationType === "markup" ? "#111827" : "#3a7cff",
                      borderRadius: 6,
                      minWidth: 50,
                      alignItems: "center",
                    }}
                  >
                    <Text
                      style={{
                        fontWeight: "700",
                        color: "#ffffff",
                        fontSize: 12,
                      }}
                    >
                      {calculatorMode === "unit-calculation" &&
                      unitCalculationSubMode === "generate-price"
                        ? targetPercentGen
                        : targetPercent}
                      %
                    </Text>
                  </View>
                </View>

                {/* Quick Buttons */}
                <View
                  style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
                >
                  <View style={{ flex: 1, flexDirection: "row", gap: 6 }}>
                    {calculationType === "markup"
                      ? [
                          { value: 30, label: "Kecil", emoji: "😊" },
                          { value: 50, label: "Pas", emoji: "👍" },
                          { value: 100, label: "Banyak", emoji: "💰" },
                          { value: 200, label: "Tinggi", emoji: "🚀" },
                        ].map((item) => (
                          <TouchableOpacity
                            key={item.value}
                            onPress={() => {
                              if (
                                calculatorMode === "unit-calculation" &&
                                unitCalculationSubMode === "generate-price"
                              ) {
                                setTargetPercentGen(item.value.toString());
                              } else {
                                setTargetPercent(item.value.toString());
                              }
                              Haptics.impactAsync(
                                Haptics.ImpactFeedbackStyle.Light,
                              );
                            }}
                            style={{
                              flex: 1,
                              paddingVertical: 6,
                              backgroundColor: (
                                calculatorMode === "unit-calculation" &&
                                unitCalculationSubMode === "generate-price"
                                  ? parseInt(targetPercentGen) === item.value
                                  : parseInt(targetPercent) === item.value
                              )
                                ? "#111827"
                                : "#ffffff",
                              borderRadius: 6,
                              borderWidth: 1,
                              borderColor: "#d1d5db",
                              alignItems: "center",
                            }}
                          >
                            <Text style={{ fontSize: 9, color: "#9ca3af" }}>
                              {item.emoji}
                            </Text>
                            <Text
                              style={{
                                fontSize: 10,
                                fontWeight: "600",
                                color: (
                                  calculatorMode === "unit-calculation" &&
                                  unitCalculationSubMode === "generate-price"
                                    ? parseInt(targetPercentGen) === item.value
                                    : parseInt(targetPercent) === item.value
                                )
                                  ? "#ffffff"
                                  : "#374151",
                              }}
                            >
                              {item.label}
                            </Text>
                            <Text
                              style={{
                                fontSize: 9,
                                color: (
                                  calculatorMode === "unit-calculation" &&
                                  unitCalculationSubMode === "generate-price"
                                    ? parseInt(targetPercentGen) === item.value
                                    : parseInt(targetPercent) === item.value
                                )
                                  ? "#ffffff"
                                  : "#9ca3af",
                              }}
                            >
                              {item.value}%
                            </Text>
                          </TouchableOpacity>
                        ))
                      : [
                          { value: 20, label: "Kecil", emoji: "😊" },
                          { value: 33, label: "Standar", emoji: "👍" },
                          { value: 40, label: "Besar", emoji: "💰" },
                          { value: 50, label: "Tinggi", emoji: "🚀" },
                        ].map((item) => (
                          <TouchableOpacity
                            key={item.value}
                            onPress={() => {
                              if (
                                calculatorMode === "unit-calculation" &&
                                unitCalculationSubMode === "generate-price"
                              ) {
                                setTargetPercentGen(item.value.toString());
                              } else {
                                setTargetPercent(item.value.toString());
                              }
                              Haptics.impactAsync(
                                Haptics.ImpactFeedbackStyle.Light,
                              );
                            }}
                            style={{
                              flex: 1,
                              paddingVertical: 6,
                              backgroundColor: (
                                calculatorMode === "unit-calculation" &&
                                unitCalculationSubMode === "generate-price"
                                  ? parseInt(targetPercentGen) === item.value
                                  : parseInt(targetPercent) === item.value
                              )
                                ? "#3a7cff"
                                : "#ffffff",
                              borderRadius: 6,
                              borderWidth: 1,
                              borderColor: "#d1d5db",
                              alignItems: "center",
                            }}
                          >
                            <Text style={{ fontSize: 9, color: "#9ca3af" }}>
                              {item.emoji}
                            </Text>
                            <Text
                              style={{
                                fontSize: 10,
                                fontWeight: "600",
                                color: (
                                  calculatorMode === "unit-calculation" &&
                                  unitCalculationSubMode === "generate-price"
                                    ? parseInt(targetPercentGen) === item.value
                                    : parseInt(targetPercent) === item.value
                                )
                                  ? "#ffffff"
                                  : "#374151",
                              }}
                            >
                              {item.label}
                            </Text>
                            <Text
                              style={{
                                fontSize: 9,
                                color: (
                                  calculatorMode === "unit-calculation" &&
                                  unitCalculationSubMode === "generate-price"
                                    ? parseInt(targetPercentGen) === item.value
                                    : parseInt(targetPercent) === item.value
                                )
                                  ? "#ffffff"
                                  : "#9ca3af",
                              }}
                            >
                              {item.value}%
                            </Text>
                          </TouchableOpacity>
                        ))}
                  </View>

                  {/* Manual Input */}
                  <View style={{ width: 70 }}>
                    <TextInput
                      value={
                        calculatorMode === "unit-calculation" &&
                        unitCalculationSubMode === "generate-price"
                          ? targetPercentGen
                          : targetPercent
                      }
                      onChangeText={(text) => {
                        const cleanText = text.replace(/[^0-9]/g, "");
                        const maxValue =
                          calculationType === "markup" ? 500 : 99;
                        if (
                          cleanText === "" ||
                          (parseInt(cleanText) >= 0 &&
                            parseInt(cleanText) <= maxValue)
                        ) {
                          if (
                            calculatorMode === "unit-calculation" &&
                            unitCalculationSubMode === "generate-price"
                          ) {
                            setTargetPercentGen(cleanText);
                          } else {
                            setTargetPercent(cleanText);
                          }
                        }
                      }}
                      keyboardType="numeric"
                      style={{
                        backgroundColor: "#ffffff",
                        borderWidth: 1,
                        borderColor:
                          calculationType === "markup" ? "#d1d5db" : "#a5c8ff",
                        borderRadius: 6,
                        paddingHorizontal: 8,
                        paddingVertical: 6,
                        fontSize: 12,
                        color: "#111827",
                        fontWeight: "500",
                        textAlign: "center",
                      }}
                      placeholder="%"
                      placeholderTextColor="#9ca3af"
                      maxLength={calculationType === "markup" ? 3 : 2}
                    />
                  </View>
                </View>

                <Text
                  style={{
                    marginTop: 8,
                    fontSize: 10,
                    color: "#9ca3af",
                    textAlign: "center",
                  }}
                >
                  {calculationType === "markup"
                    ? "Pilih cepat atau input % untung dari modal"
                    : "Pilih cepat atau input % untung dari harga"}
                </Text>
              </View>
            </Reanimated.View>
          )}
        </View>

        {/* Calculate Button */}
        <TouchableOpacity
          onPress={calculate}
          disabled={
            isCalculating ||
            (calculatorMode === "modal-to-unit" &&
              !(inputs.modalTotal && inputs.hargaJual)) ||
            (calculatorMode === "harga-to-modal" && !inputs.hargaJual) ||
            (calculatorMode === "target-profit" &&
              !(inputs.targetProfit && inputs.targetUnit)) ||
            (calculatorMode === "unit-calculation" &&
              unitCalculationSubMode === "analyze" &&
              (!inputs.targetUnit ||
                !inputs.hargaJual ||
                (!inputs.modalTotal && !inputs.modalPerUnit))) ||
            (calculatorMode === "unit-calculation" &&
              unitCalculationSubMode === "generate-price" &&
              (!inputs.targetUnit || !inputs.modalTotal))
          }
          style={{
            marginTop: 20,
            paddingVertical: 12,
            borderRadius: 8,
            alignItems: "center",
            justifyContent: "center",
            opacity: isCalculating ? 0.7 : 1,
            backgroundColor: "#111827",
            flexDirection: "row",
          }}
        >
          {isCalculating ? (
            <>
              <Animated.View
                style={[
                  {
                    width: 16,
                    height: 16,
                    borderWidth: 1.5,
                    borderColor: "rgba(255,255,255,0.3)",
                    borderTopColor: "#FFFFFF",
                    borderRadius: 8,
                    marginRight: 8,
                  },
                  {
                    transform: [
                      {
                        rotate: fadeAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: ["0deg", "360deg"],
                        }),
                      },
                    ],
                  },
                ]}
              />
              <Text
                style={{ color: "#FFFFFF", fontWeight: "600", fontSize: 14 }}
              >
                Menghitung...
              </Text>
            </>
          ) : (
            <>
              <Icon
                name="calculator"
                size={18}
                color="#FFFFFF"
                style={{ marginRight: 8 }}
              />
              <Text
                style={{ color: "#FFFFFF", fontWeight: "600", fontSize: 14 }}
              >
                {calculatorMode === "unit-calculation" &&
                unitCalculationSubMode === "generate-price"
                  ? "Cari Harga"
                  : "Hitung"}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </Reanimated.View>
  );

  const renderQuickCalculatorResult = () => {
    if (!result) return null;

    const renderResultItem = (
      label: string,
      value: string | number,
      isHighlight = false,
      suffix: string = "",
      icon?: string,
    ) => (
      <Reanimated.View
        entering={FadeIn.duration(300)}
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          paddingVertical: 16,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          {icon && (
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 8,
                backgroundColor: "#f8fafc",
                alignItems: "center",
                justifyContent: "center",
                marginRight: 12,
                borderWidth: 1,
                borderColor: "#e5e7eb",
              }}
            >
              <Icon name={icon} size={18} color="#4b5563" />
            </View>
          )}
          <Text
            style={{
              color: "#6b7280",
              fontSize: 14,
              marginLeft: icon ? 0 : 12,
              fontWeight: "500",
            }}
          >
            {label}
          </Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Text
            style={{
              fontWeight: isHighlight ? "700" : "600",
              textAlign: "right",
              fontSize: isHighlight ? 18 : 16,
              color: "#0a0a0a",
            }}
          >
            {typeof value === "number" ? formatCurrency(value) : value}
            {suffix && ` ${suffix}`}
          </Text>
        </View>
      </Reanimated.View>
    );

    const renderResultGrid = () => {
      const items = [];

      if (result.type === "modal-to-unit") {
        items.push(
          {
            label: "Unit didapat",
            value: result.unitDapat,
            suffix: " unit",
            icon: "package-variant",
            color: "#3a7cff",
          },
          {
            label: "Modal per unit",
            value: result.modalPerUnit,
            suffix: "",
            icon: "cash",
            color: "#f59e0b",
          },
          {
            label: "Untung per unit",
            value: result.profitPerUnit,
            suffix: "",
            icon: "trending-up",
            color: "#10b981",
          },
          {
            label: "Total untung",
            value: result.totalProfit,
            suffix: "",
            icon: "chart-line",
            color: "#8b5cf6",
          },
          {
            label: "Modal digunakan",
            value: result.totalModalDigunakan,
            suffix: "",
            icon: "wallet",
            color: "#6366f1",
          },
          {
            label: "Sisa modal",
            value: result.sisaModal,
            suffix: "",
            icon: "cash-multiple",
            color: result.sisaModal > 0 ? "#10b981" : "#ef4444",
          },
          {
            label: "Persen Untung Aktual",
            value:
              result.calculationType === "markup"
                ? result.actualMarkup
                : result.actualMargin,
            suffix: "%",
            icon: result.calculationType === "markup" ? "cash" : "tag",
            color: "#8b5cf6",
            fullWidth: true,
          },
        );
      } else if (result.type === "harga-to-modal") {
        const totalModal = result.modalPerUnit * (result.unitDapat || 0);
        items.push(
          {
            label: "Modal per unit",
            value: result.modalPerUnit,
            suffix: "",
            icon: "cash",
            color: "#3a7cff",
          },
          {
            label: "Untung per unit",
            value: result.profitPerUnit,
            suffix: "",
            icon: "trending-up",
            color: "#10b981",
          },
          {
            label: "Persen Untung Aktual",
            value:
              result.calculationType === "markup"
                ? result.actualMarkup
                : result.actualMargin,
            suffix: "%",
            icon: result.calculationType === "markup" ? "cash" : "tag",
            color: "#8b5cf6",
          },
        );
        if (result.unitDapat > 0) {
          items.push(
            {
              label: "Unit didapat",
              value: result.unitDapat,
              suffix: " unit",
              icon: "package-variant",
              color: "#3a7cff",
            },
            {
              label: "Total untung",
              value: result.totalProfit,
              suffix: "",
              icon: "chart-line",
              color: "#10b981",
            },
            {
              label: "Modal + Untung",
              value: totalModal + (result.totalProfit || 0),
              suffix: "",
              icon: "cash-plus",
              color: "#8b5cf6",
              fullWidth: true,
            },
          );
        }
      } else if (result.type === "target-profit") {
        items.push(
          {
            label: "Harga jual",
            value: result.hargaJual,
            suffix: "",
            icon: "tag",
            color: "#3a7cff",
          },
          {
            label: "Modal per unit",
            value: result.modalPerUnit,
            suffix: "",
            icon: "cash",
            color: "#f59e0b",
          },
          {
            label: "Total modal",
            value: result.totalModal,
            suffix: "",
            icon: "wallet",
            color: "#8b5cf6",
          },
          {
            label: "Target untung",
            value: result.targetProfit,
            suffix: "",
            icon: "target",
            color: "#10b981",
          },
          {
            label: "Persen Untung Aktual",
            value:
              result.calculationType === "markup"
                ? result.actualMarkup
                : result.actualMargin,
            suffix: "%",
            icon: result.calculationType === "markup" ? "cash" : "tag",
            color: "#8b5cf6",
            fullWidth: true,
          },
        );
      }

      return (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
          {items.map((item, index) => (
            <View
              key={index}
              style={{ width: item.fullWidth ? "100%" : "48%" }}
            >
              <View
                style={{
                  backgroundColor: "#fafafa",
                  borderRadius: 12,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: "#f0f0f0",
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    marginBottom: 8,
                  }}
                >
                  <View
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 8,
                      backgroundColor: item.color + "15",
                      alignItems: "center",
                      justifyContent: "center",
                      marginRight: 8,
                    }}
                  >
                    <Icon name={item.icon} size={16} color={item.color} />
                  </View>
                  <Text
                    style={{ fontSize: 12, fontWeight: "500", color: "#666" }}
                  >
                    {item.label}
                  </Text>
                </View>
                <Text
                  style={{ fontSize: 16, fontWeight: "600", color: "#000" }}
                >
                  {typeof item.value === "number"
                    ? formatCurrency(item.value)
                    : item.value}
                  {item.suffix && (
                    <Text
                      style={{ fontSize: 12, color: "#999", fontWeight: "400" }}
                    >
                      {item.suffix}
                    </Text>
                  )}
                </Text>
              </View>
            </View>
          ))}
        </View>
      );
    };

    return (
      <Reanimated.View
        entering={FadeInUp.duration(400)}
        style={{ paddingHorizontal: 16, marginVertical: 16 }}
      >
        <View
          style={{
            backgroundColor: "#ffffff",
            borderRadius: 16,
            padding: 16,
            borderWidth: 1,
            borderColor: "#f0f0f0",
          }}
        >
          {/* Header minimalis */}
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "flex-start",
              marginBottom: 20,
              paddingBottom: 16,
              borderBottomWidth: 1,
              borderBottomColor: "#f5f5f5",
            }}
          >
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: "600",
                  color: "#000",
                  marginBottom: 4,
                }}
              >
                Hasil
              </Text>
              <Text style={{ fontSize: 13, color: "#666" }}>
                {result.type === "modal-to-unit"
                  ? "Modal → Unit"
                  : result.type === "harga-to-modal"
                    ? "Harga → Modal"
                    : result.type === "target-profit"
                      ? "Target Untung"
                      : result.type === "unit-analysis"
                        ? "Cek Untung Produk"
                        : "Cari Harga Jual"}
                {result.calculationType &&
                  ` • ${result.calculationType === "markup" ? "Dari Modal" : "Dari Harga"}`}
              </Text>
            </View>
            <View
              style={{
                paddingHorizontal: 12,
                paddingVertical: 6,
                backgroundColor:
                  result.calculationType === "markup" ? "#111827" : "#3a7cff",
                borderRadius: 8,
              }}
            >
              <Text
                style={{ fontSize: 11, fontWeight: "600", color: "#ffffff" }}
              >
                {result.type === "modal-to-unit"
                  ? "MODAL → UNIT"
                  : result.type === "harga-to-modal"
                    ? "HARGA → MODAL"
                    : result.type === "target-profit"
                      ? "TARGET"
                      : result.type === "unit-analysis"
                        ? "ANALISIS"
                        : "CARI HARGA"}
              </Text>
            </View>
          </View>

          {/* Penjelasan cara hitung */}
          <View
            style={{
              backgroundColor:
                result.calculationType === "markup" ? "#11182710" : "#3a7cff10",
              borderRadius: 8,
              padding: 12,
              marginBottom: 20,
              borderLeftWidth: 3,
              borderLeftColor:
                result.calculationType === "markup" ? "#111827" : "#3a7cff",
            }}
          >
            <Text style={{ fontSize: 11, color: "#374151", fontWeight: "500" }}>
              💡 Cara hitung:{" "}
              {result.calculationType === "markup"
                ? "Untung dari Modal"
                : "Untung dari Harga"}
            </Text>
            <Text style={{ fontSize: 10, color: "#6b7280", marginTop: 2 }}>
              {result.calculationType === "markup"
                ? "Contoh: Modal 10.000 → Untung 50% → Harga 15.000"
                : "Contoh: Harga 15.000 → Untung 33% → Modal 10.000"}
            </Text>
          </View>

          {/* Content Area */}
          <View style={{ marginBottom: 24 }}>
            {/* Render result grid untuk tipe tertentu */}
            {["modal-to-unit", "harga-to-modal", "target-profit"].includes(
              result.type,
            ) && renderResultGrid()}

            {/* Unit Analysis Result */}
            {result.type === "unit-analysis" && (
              <>
                <View
                  style={{
                    backgroundColor: result.isProfitable
                      ? "#f0fdf4"
                      : "#fef2f2",
                    borderRadius: 12,
                    padding: 16,
                    marginBottom: 20,
                    borderWidth: 1,
                    borderColor: result.isProfitable ? "#dcfce7" : "#fee2e2",
                  }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      marginBottom: 12,
                    }}
                  >
                    <Icon
                      name={
                        result.isProfitable ? "check-circle" : "alert-circle"
                      }
                      size={20}
                      color={result.isProfitable ? "#059669" : "#dc2626"}
                      style={{ marginRight: 8 }}
                    />
                    <Text
                      style={{
                        fontWeight: "600",
                        fontSize: 15,
                        color: result.isProfitable ? "#059669" : "#dc2626",
                      }}
                    >
                      {result.isProfitable
                        ? "Menguntungkan"
                        : "Tidak Menguntungkan"}
                    </Text>
                  </View>
                  <Text style={{ color: "#444", fontSize: 14, lineHeight: 20 }}>
                    {result.isProfitable
                      ? `Untung: Rp ${formatCurrency(result.profitPerUnit)}/unit`
                      : `Rugi: Rp ${formatCurrency(Math.abs(result.profitPerUnit))}/unit`}
                  </Text>
                </View>

                <View
                  style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}
                >
                  {[
                    {
                      label: "Jumlah Unit",
                      value: result.unit,
                      suffix: " unit",
                      icon: "package-variant",
                      color: "#3a7cff",
                    },
                    {
                      label: "Untung/Unit",
                      value: result.profitPerUnit,
                      suffix: "",
                      icon: "trending-up",
                      color: result.isProfitable ? "#10b981" : "#ef4444",
                    },
                    {
                      label: "Total Untung",
                      value: result.totalProfit,
                      suffix: "",
                      icon: "chart-line",
                      color: result.isProfitable ? "#10b981" : "#ef4444",
                    },
                    {
                      label: "Untung dari Harga",
                      value: result.margin,
                      suffix: "%",
                      icon: "tag",
                      color: "#3a7cff",
                    },
                    {
                      label: "Untung dari Modal",
                      value: result.markup,
                      suffix: "%",
                      icon: "cash",
                      color: "#8b5cf6",
                    },
                    {
                      label: "Modal/Unit",
                      value: result.modalPerUnit,
                      suffix: "",
                      icon: "cash",
                      color: "#f59e0b",
                    },
                    {
                      label: "Harga Jual",
                      value: result.hargaJual,
                      suffix: "",
                      icon: "tag",
                      color: "#ef4444",
                    },
                    {
                      label: "Modal + Untung",
                      value:
                        (result.totalModal ||
                          result.modalPerUnit * result.unit) +
                        (result.totalProfit || 0),
                      suffix: "",
                      icon: "cash-plus",
                      color: "#8b5cf6",
                      fullWidth: true,
                    },
                  ].map((item, index) => (
                    <View
                      key={index}
                      style={{
                        width: item.fullWidth ? "100%" : "48%",
                      }}
                    >
                      <View
                        style={{
                          backgroundColor: "#fafafa",
                          borderRadius: 12,
                          padding: 16,
                          borderWidth: 1,
                          borderColor: "#f0f0f0",
                        }}
                      >
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            marginBottom: 8,
                          }}
                        >
                          <View
                            style={{
                              width: 32,
                              height: 32,
                              borderRadius: 8,
                              backgroundColor: item.color + "15",
                              alignItems: "center",
                              justifyContent: "center",
                              marginRight: 8,
                            }}
                          >
                            <Icon
                              name={item.icon}
                              size={16}
                              color={item.color}
                            />
                          </View>
                          <Text
                            style={{
                              fontSize: 12,
                              fontWeight: "500",
                              color: "#666",
                            }}
                          >
                            {item.label}
                          </Text>
                        </View>
                        <Text
                          style={{
                            fontSize: 16,
                            fontWeight: "600",
                            color: "#000",
                          }}
                        >
                          {typeof item.value === "number"
                            ? formatCurrency(item.value)
                            : item.value}
                          {item.suffix && (
                            <Text
                              style={{
                                fontSize: 12,
                                color: "#999",
                                fontWeight: "400",
                              }}
                            >
                              {item.suffix}
                            </Text>
                          )}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              </>
            )}

            {/* Generate Price Result */}
            {result.type === "unit-generate-price" && (
              <>
                <View
                  style={{
                    backgroundColor: "#f8f9ff",
                    borderRadius: 12,
                    padding: 20,
                    marginBottom: 20,
                    borderWidth: 1,
                    borderColor: "#e8ecff",
                    alignItems: "center",
                  }}
                >
                  <View style={{ alignItems: "center", marginBottom: 12 }}>
                    <Icon
                      name="lightbulb-on"
                      size={28}
                      color="#3a7cff"
                      style={{ marginBottom: 8 }}
                    />
                    <Text
                      style={{
                        fontWeight: "600",
                        fontSize: 14,
                        color: "#3a7cff",
                        marginBottom: 8,
                      }}
                    >
                      REKOMENDASI HARGA
                    </Text>
                  </View>
                  <Text
                    style={{
                      fontSize: 28,
                      fontWeight: "700",
                      color: "#000",
                      marginBottom: 4,
                    }}
                  >
                    Rp {formatCurrency(result.hargaJual)}
                  </Text>
                  <Text style={{ fontSize: 13, color: "#666" }}>
                    per unit • Target {result.targetPercent}%{" "}
                    {result.calculationType === "markup"
                      ? "dari modal"
                      : "dari harga"}{" "}
                    • {result.unit} unit
                  </Text>

                  {/* Persen untung aktual */}
                  <View
                    style={{ marginTop: 12, flexDirection: "row", gap: 16 }}
                  >
                    <View style={{ alignItems: "center" }}>
                      <Text style={{ fontSize: 11, color: "#666" }}>
                        Untung dari Harga
                      </Text>
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: "600",
                          color: "#3a7cff",
                        }}
                      >
                        {result.actualMargin.toFixed(1)}%
                      </Text>
                    </View>
                    <View style={{ alignItems: "center" }}>
                      <Text style={{ fontSize: 11, color: "#666" }}>
                        Untung dari Modal
                      </Text>
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: "600",
                          color: "#8b5cf6",
                        }}
                      >
                        {result.actualMarkup.toFixed(1)}%
                      </Text>
                    </View>
                  </View>
                </View>

                <View
                  style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}
                >
                  {[
                    {
                      label: "Untung/Unit",
                      value: result.profitPerUnit,
                      suffix: "",
                      icon: "trending-up",
                      color: "#10b981",
                    },
                    {
                      label: "Total Untung",
                      value: result.totalProfit,
                      suffix: "",
                      icon: "chart-line",
                      color: "#10b981",
                    },
                    {
                      label: "Modal/Unit",
                      value: result.modalPerUnit,
                      suffix: "",
                      icon: "cash",
                      color: "#f59e0b",
                    },
                    {
                      label: "Total Modal",
                      value: result.totalModal,
                      suffix: "",
                      icon: "wallet",
                      color: "#3a7cff",
                    },
                    {
                      label: "Modal + Untung",
                      value:
                        (result.totalModal || 0) + (result.totalProfit || 0),
                      suffix: "",
                      icon: "cash-plus",
                      color: "#8b5cf6",
                      fullWidth: true,
                    },
                  ].map((item, index) => (
                    <View
                      key={index}
                      style={{
                        width: item.fullWidth ? "100%" : "48%",
                      }}
                    >
                      <View
                        style={{
                          backgroundColor: "#fafafa",
                          borderRadius: 12,
                          padding: 16,
                          borderWidth: 1,
                          borderColor: "#f0f0f0",
                        }}
                      >
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            marginBottom: 8,
                          }}
                        >
                          <View
                            style={{
                              width: 32,
                              height: 32,
                              borderRadius: 8,
                              backgroundColor: item.color + "15",
                              alignItems: "center",
                              justifyContent: "center",
                              marginRight: 8,
                            }}
                          >
                            <Icon
                              name={item.icon}
                              size={16}
                              color={item.color}
                            />
                          </View>
                          <Text
                            style={{
                              fontSize: 12,
                              fontWeight: "500",
                              color: "#666",
                            }}
                          >
                            {item.label}
                          </Text>
                        </View>
                        <Text
                          style={{
                            fontSize: 16,
                            fontWeight: "600",
                            color: "#000",
                          }}
                        >
                          {typeof item.value === "number"
                            ? formatCurrency(item.value)
                            : item.value}
                          {item.suffix && (
                            <Text
                              style={{
                                fontSize: 12,
                                color: "#999",
                                fontWeight: "400",
                              }}
                            >
                              {item.suffix}
                            </Text>
                          )}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              </>
            )}
          </View>

          {/* Action Buttons */}
          <View style={{ flexDirection: "row", gap: 12 }}>
            <TouchableOpacity
              onPress={applyToProduct}
              style={{
                flex: 1,
                paddingVertical: 14,
                backgroundColor: "#3a7cff",
                borderRadius: 12,
                alignItems: "center",
                justifyContent: "center",
                flexDirection: "row",
              }}
              activeOpacity={0.8}
            >
              <Icon
                name="content-save"
                size={18}
                color="#ffffff"
                style={{ marginRight: 8 }}
              />
              <Text
                style={{ fontSize: 14, fontWeight: "600", color: "#ffffff" }}
              >
                Simpan
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={resetQuickCalculator}
              style={{
                flex: 1,
                paddingVertical: 14,
                backgroundColor: "#ffffff",
                borderRadius: 12,
                alignItems: "center",
                justifyContent: "center",
                flexDirection: "row",
                borderWidth: 1,
                borderColor: "#e0e0e0",
              }}
              activeOpacity={0.7}
            >
              <Icon
                name="refresh"
                size={18}
                color="#666"
                style={{ marginRight: 8 }}
              />
              <Text style={{ fontSize: 14, fontWeight: "600", color: "#666" }}>
                Hitung Lagi
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Reanimated.View>
    );
  };

  const renderExamples = () => (
    <Reanimated.View
      entering={FadeInUp.duration(400).delay(300)}
      style={{ paddingHorizontal: 16, marginTop: 16, marginBottom: 24 }}
    >
      <View
        style={{
          backgroundColor: "#ffffff",
          borderRadius: 12,
          padding: 16,
          borderWidth: 1,
          borderColor: "#f3f4f6",
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 1 },
          shadowOpacity: 0.04,
          shadowRadius: 3,
          elevation: 1,
        }}
      >
        {/* Header Compact */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            marginBottom: 16,
          }}
        >
          <View
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              backgroundColor: "#f8fafc",
              alignItems: "center",
              justifyContent: "center",
              marginRight: 12,
              borderWidth: 1,
              borderColor: "#e5e7eb",
            }}
          >
            <Icon name="lightbulb-on" size={16} color="#111827" />
          </View>
          <View>
            <Text
              style={{
                fontSize: 15,
                fontWeight: "700",
                color: "#111827",
                marginBottom: 2,
              }}
            >
              Contoh Penggunaan
            </Text>
            <Text style={{ color: "#6b7280", fontSize: 12 }}>
              Coba contoh perhitungan cepat
            </Text>
          </View>
        </View>

        {/* Grid Examples */}
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            marginHorizontal: -4,
          }}
        >
          {[
            {
              title: "Modal → Unit",
              icon: "cash",
              desc: "Hitung unit dari modal",
              mode: "modal-to-unit" as const,
              inputs: {
                modalTotal: "500000",
                hargaJual: "10000",
                modalPerUnit: "",
                targetProfit: "",
                targetUnit: "100",
              },
            },
            {
              title: "Harga → Modal",
              icon: "tag",
              desc: "Cari modal dari harga",
              mode: "harga-to-modal" as const,
              inputs: {
                modalTotal: "",
                hargaJual: "15000",
                modalPerUnit: "300000",
                targetProfit: "",
                targetUnit: "100",
              },
            },
            {
              title: "Cek Untung",
              icon: "chart-bar",
              desc: "Cek untung atau rugi",
              mode: "unit-calculation" as const,
              subMode: "analyze" as const,
              inputs: {
                modalTotal: "500000",
                hargaJual: "10000",
                modalPerUnit: "",
                targetProfit: "",
                targetUnit: "100",
              },
            },
            {
              title: "Cari Harga",
              icon: "calculator",
              desc: "Cari harga yang pas",
              mode: "unit-calculation" as const,
              subMode: "generate-price" as const,
              inputs: {
                modalTotal: "500000",
                hargaJual: "",
                modalPerUnit: "",
                targetProfit: "",
                targetUnit: "100",
              },
            },
          ].map((example, index) => (
            <View
              key={index}
              style={{ width: "50%", paddingHorizontal: 4, marginBottom: 8 }}
            >
              <TouchableOpacity
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setCalculatorMode(example.mode);
                  setInputs(example.inputs);
                  if (example.subMode) {
                    setUnitCalculationSubMode(example.subMode);
                  }
                  setCalculationType("markup");
                  setResult(null);
                }}
                style={{
                  padding: 12,
                  borderRadius: 8,
                  backgroundColor: "#f8fafc",
                  height: 88,
                  justifyContent: "space-between",
                  borderWidth: 1,
                  borderColor: "#e5e7eb",
                }}
                activeOpacity={0.7}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    marginBottom: 8,
                  }}
                >
                  <View
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 6,
                      backgroundColor: "#ffffff",
                      alignItems: "center",
                      justifyContent: "center",
                      marginRight: 8,
                      borderWidth: 1,
                      borderColor: "#e5e7eb",
                    }}
                  >
                    <Icon name={example.icon} size={14} color="#111827" />
                  </View>
                  <Text
                    style={{
                      fontWeight: "600",
                      color: "#111827",
                      fontSize: 12,
                      flex: 1,
                    }}
                  >
                    {example.title}
                  </Text>
                </View>
                <Text
                  style={{
                    color: "#6b7280",
                    fontSize: 11,
                    lineHeight: 14,
                  }}
                >
                  {example.desc}
                </Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </View>
    </Reanimated.View>
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: "#ffffff" }}
    >
      <Animated.View
        style={{
          flex: 1,
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        }}
      >
        {renderHeader()}

        <ScrollView
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 40 }}
        >
          {renderModeSelector()}
          {renderQuickCalculator()}
          {renderQuickCalculatorResult()}
          {!result && renderExamples()}

          {/* Tips Section */}
          {!result && (
            <Reanimated.View
              entering={FadeIn.duration(500).delay(400)}
              style={{ paddingHorizontal: 24, marginTop: 16 }}
            >
              <View
                style={{
                  backgroundColor: "#f8fafc",
                  borderRadius: 12,
                  padding: 20,
                  borderWidth: 1,
                  borderColor: "#e5e7eb",
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <Icon
                    name="school"
                    size={24}
                    color="#0a0a0a"
                    style={{ marginRight: 16 }}
                  />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        color: "#0a0a0a",
                        fontWeight: "600",
                        fontSize: 16,
                        marginBottom: 4,
                      }}
                    >
                      Tips untuk Pemula
                    </Text>
                    <Text
                      style={{ color: "#6b7280", fontSize: 14, lineHeight: 20 }}
                    >
                      {calculationType === "markup"
                        ? "💡 Pilih 'Dari Modal' kalau baru mulai bisnis. Lebih gampang hitungnya!"
                        : "💡 Pilih 'Dari Harga' kalau mau bandingkan harga dengan kompetitor."}
                      {"\n\n"}
                      <Text style={{ fontWeight: "600" }}>Contoh praktis:</Text>
                      {"\n"}Modal 10.000 → Untung 50% → Harga 15.000
                    </Text>
                  </View>
                </View>
              </View>
            </Reanimated.View>
          )}
        </ScrollView>
      </Animated.View>

      <Snackbar
        visible={snackbarVisible}
        onDismiss={() => setSnackbarVisible(false)}
        duration={2000}
        style={{
          backgroundColor: "#0a0a0a",
          borderRadius: 12,
          marginHorizontal: 24,
          marginBottom: 24,
        }}
        action={{
          label: "Tutup",
          labelStyle: { color: "#ffffff", fontWeight: "600" },
          onPress: () => setSnackbarVisible(false),
        }}
      >
        <Text style={{ color: "#ffffff", fontSize: 14 }}>
          {snackbarMessage}
        </Text>
      </Snackbar>
    </KeyboardAvoidingView>
  );
}
