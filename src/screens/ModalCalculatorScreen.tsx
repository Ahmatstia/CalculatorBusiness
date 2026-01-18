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

  const [inputs, setInputs] = useState({
    modalTotal: "",
    hargaJual: "",
    modalPerUnit: "",
    targetProfit: "",
    targetUnit: "100",
  });

  const [targetMargin, setTargetMargin] = useState<string>("50");
  const [targetMarginGen, setTargetMarginGen] = useState<string>("50");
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

      const margin = parseFloat(targetMargin) || 50;
      if (margin <= 0 || margin >= 100) {
        showSnackbar("Margin harus antara 1-99%");
        setIsCalculating(false);
        return;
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
    const margin = parseFloat(targetMargin) / 100;

    if (modalTotal <= 0 || hargaJual <= 0) {
      showSnackbar("Masukkan modal total dan harga jual yang valid");
      return;
    }

    const modalPerUnit = hargaJual * (1 - margin);

    if (modalPerUnit <= 0) {
      showSnackbar("Margin terlalu tinggi, modal per unit menjadi negatif");
      return;
    }

    const unitDapat = Math.floor(modalTotal / modalPerUnit);

    if (unitDapat <= 0) {
      showSnackbar("Modal tidak cukup untuk membeli 1 unit");
      return;
    }

    const profitPerUnit = hargaJual - modalPerUnit;
    const totalProfit = unitDapat * profitPerUnit;
    const totalModalDigunakan = unitDapat * modalPerUnit;
    const sisaModal = modalTotal - totalModalDigunakan;

    setResult({
      type: "modal-to-unit",
      unitDapat,
      modalPerUnit,
      hargaJual,
      profitPerUnit,
      totalProfit,
      totalModalDigunakan,
      sisaModal,
      margin: parseFloat(targetMargin),
    });
  };

  const calculateHargaToModal = () => {
    const hargaJual = parseCurrency(inputs.hargaJual);
    const margin = parseFloat(targetMargin) / 100;

    if (hargaJual <= 0) {
      showSnackbar("Masukkan harga jual yang valid");
      return;
    }

    const modalPerUnit = hargaJual * (1 - margin);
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

    setResult({
      type: "harga-to-modal",
      hargaJual,
      modalPerUnit,
      profitPerUnit,
      margin: parseFloat(targetMargin),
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
    const margin = parseFloat(targetMargin) / 100;

    if (targetProfit <= 0 || unitTarget <= 0) {
      showSnackbar("Masukkan target profit dan jumlah unit yang valid");
      return;
    }

    const profitPerUnit = targetProfit / unitTarget;
    const hargaJual = profitPerUnit / margin;
    const modalPerUnit = hargaJual - profitPerUnit;
    const totalModal = modalPerUnit * unitTarget;

    setResult({
      type: "target-profit",
      targetProfit,
      unitTarget,
      hargaJual,
      modalPerUnit,
      profitPerUnit,
      totalModal,
      margin: parseFloat(targetMargin),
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
    const targetMarginValue = parseFloat(targetMarginGen) / 100;

    if (unit <= 0 || modalTotal <= 0) {
      showSnackbar("Masukkan jumlah unit dan modal yang valid");
      return;
    }

    if (targetMarginValue <= 0 || targetMarginValue >= 1) {
      showSnackbar("Margin harus antara 1-99%");
      return;
    }

    const modalPerUnit = modalTotal / unit;
    const hargaJual = modalPerUnit / (1 - targetMarginValue);
    const profitPerUnit = hargaJual - modalPerUnit;
    const totalProfit = profitPerUnit * unit;
    const actualMargin = (profitPerUnit / hargaJual) * 100;
    const markup = (profitPerUnit / modalPerUnit) * 100;

    setResult({
      type: "unit-generate-price",
      unit,
      modalPerUnit,
      hargaJual,
      profitPerUnit,
      totalProfit,
      totalModal: modalTotal,
      targetMargin: parseFloat(targetMarginGen),
      actualMargin: parseFloat(actualMargin.toFixed(2)),
      markup: parseFloat(markup.toFixed(2)),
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
    setTargetMargin("50");
    setTargetMarginGen("50");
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
    >
      <Reanimated.View entering={FadeInDown.duration(300)}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            marginBottom: 8,
          }}
        >
          <TouchableOpacity
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              navigation.goBack();
            }}
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: "#f8fafc",
              alignItems: "center",
              justifyContent: "center",
              marginRight: 16,
            }}
          >
            <Icon name="arrow-left" size={22} color="#374151" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontSize: 28,
                fontWeight: "700",
                color: "#0a0a0a",
                marginBottom: 4,
              }}
            >
              Kalkulator
            </Text>
            <Text style={{ color: "#6b7280", fontSize: 14 }}>
              Hitung modal, harga, dan profit
            </Text>
          </View>
        </View>
      </Reanimated.View>
    </View>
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
          },
          {
            value: "harga-to-modal",
            label: "Harga",
            icon: "currency-usd",
          },
          {
            value: "target-profit",
            label: "Target",
            icon: "target",
          },
          {
            value: "unit-calculation",
            label: "Analisis",
            icon: "chart-box",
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
            { value: "analyze", label: "Analisis", icon: "chart-bar" },
            {
              value: "generate-price",
              label: "Generate Harga",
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
            paddingVertical: 12, // Ganti dari height: '100%'
            paddingHorizontal: 0,
          }}
          underlineColor="transparent"
          activeUnderlineColor="transparent"
          theme={{ colors: { text: "#111827", placeholder: "#9ca3af" } }}
        />
      </View>
    </View>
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
                      ? "currency-usd"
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
                ? "Analisis Produk"
                : calculatorMode === "unit-calculation" &&
                    unitCalculationSubMode === "generate-price"
                  ? "Generate Harga"
                  : calculatorMode === "modal-to-unit"
                    ? "Modal → Unit"
                    : calculatorMode === "harga-to-modal"
                      ? "Harga → Modal"
                      : "Target Profit"}
            </Text>
          </View>
          <Text
            style={{
              color: "#6b7280",
              fontSize: 12,
              lineHeight: 16,
              paddingLeft: 44,
            }}
          >
            {calculatorMode === "unit-calculation" &&
            unitCalculationSubMode === "analyze"
              ? "Analisis profitabilitas produk"
              : calculatorMode === "unit-calculation" &&
                  unitCalculationSubMode === "generate-price"
                ? "Tentukan harga jual optimal"
                : calculatorMode === "modal-to-unit"
                  ? "Hitung unit yang bisa dibeli"
                  : calculatorMode === "harga-to-modal"
                    ? "Tentukan modal per unit"
                    : "Tentukan harga untuk target profit"}
          </Text>
        </View>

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
                "Siap diinvestasikan",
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
                "Target Profit",
                inputs.targetProfit,
                (text) => setInputs({ ...inputs, targetProfit: text }),
                "Rp",
                "1.000.000",
                "Total yang diinginkan",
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

          {/* Slider Margin - Ultra Compact */}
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
                    marginBottom: 14,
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
                      Target Margin
                    </Text>
                    <Text style={{ fontSize: 11, color: "#6b7280" }}>
                      Persentase keuntungan
                    </Text>
                  </View>
                  <View
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                      backgroundColor: "#111827",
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
                        ? targetMarginGen
                        : targetMargin}
                      %
                    </Text>
                  </View>
                </View>
                <Slider
                  value={parseFloat(
                    calculatorMode === "unit-calculation" &&
                      unitCalculationSubMode === "generate-price"
                      ? targetMarginGen
                      : targetMargin,
                  )}
                  onValueChange={(value) => {
                    if (
                      calculatorMode === "unit-calculation" &&
                      unitCalculationSubMode === "generate-price"
                    ) {
                      setTargetMarginGen(Math.round(value[0]).toString());
                    } else {
                      setTargetMargin(Math.round(value[0]).toString());
                    }
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                  minimumValue={10}
                  maximumValue={90}
                  step={1}
                  minimumTrackTintColor={"#111827"}
                  maximumTrackTintColor="#d1d5db"
                  thumbTintColor="#ffffff"
                  thumbStyle={{
                    width: 18,
                    height: 18,
                    borderRadius: 9,
                    borderWidth: 1.5,
                    borderColor: "#111827",
                    shadowColor: "#000",
                    shadowOffset: { width: 0, height: 0.5 },
                    shadowOpacity: 0.08,
                    shadowRadius: 0.5,
                  }}
                  trackStyle={{ height: 2.5, borderRadius: 1.25 }}
                  containerStyle={{ height: 28 }}
                />
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    marginTop: 8,
                  }}
                >
                  <Text style={{ fontSize: 10, color: "#9ca3af" }}>10%</Text>
                  <Text
                    style={{
                      fontSize: 10,
                      fontWeight: "600",
                      color: "#111827",
                    }}
                  >
                    Optimal 50%
                  </Text>
                  <Text style={{ fontSize: 10, color: "#9ca3af" }}>90%</Text>
                </View>
              </View>
            </Reanimated.View>
          )}
        </View>

        {/* Calculate Button - Minimalist */}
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
                  ? "Generate"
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
            suffix: "unit",
            icon: "package-variant",
            highlight: true,
          },
          {
            label: "Modal per unit",
            value: result.modalPerUnit,
            suffix: "",
            icon: "cash",
          },
          {
            label: "Profit per unit",
            value: result.profitPerUnit,
            suffix: "",
            icon: "trending-up",
          },
          {
            label: "Total profit",
            value: result.totalProfit,
            suffix: "",
            icon: "chart-line",
            highlight: true,
          },
          {
            label: "Modal digunakan",
            value: result.totalModalDigunakan,
            suffix: "",
            icon: "wallet",
          },
          {
            label: "Sisa modal",
            value: result.sisaModal,
            suffix: "",
            icon: "cash-multiple",
          },
        );
      } else if (result.type === "harga-to-modal") {
        items.push(
          {
            label: "Modal per unit",
            value: result.modalPerUnit,
            suffix: "",
            icon: "cash",
            highlight: true,
          },
          {
            label: "Profit per unit",
            value: result.profitPerUnit,
            suffix: "",
            icon: "trending-up",
          },
          {
            label: "Margin",
            value: result.margin,
            suffix: "%",
            icon: "percent",
          },
        );
        if (result.unitDapat > 0) {
          items.push(
            {
              label: "Unit didapat",
              value: result.unitDapat,
              suffix: "unit",
              icon: "package-variant",
            },
            {
              label: "Total profit",
              value: result.totalProfit,
              suffix: "",
              icon: "chart-line",
              highlight: true,
            },
          );
        }
      } else if (result.type === "target-profit") {
        items.push(
          {
            label: "Harga jual per unit",
            value: result.hargaJual,
            suffix: "",
            icon: "tag",
            highlight: true,
          },
          {
            label: "Modal per unit",
            value: result.modalPerUnit,
            suffix: "",
            icon: "cash",
          },
          {
            label: "Total modal dibutuhkan",
            value: result.totalModal,
            suffix: "",
            icon: "wallet",
            highlight: true,
          },
          {
            label: "Target profit",
            value: result.targetProfit,
            suffix: "",
            icon: "target",
          },
        );
      }

      return (
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            marginHorizontal: -8,
          }}
        >
          {items.map((item, index) => (
            <View
              key={index}
              style={{ width: "50%", paddingHorizontal: 8, marginBottom: 16 }}
            >
              <View
                style={{
                  backgroundColor: "#f8fafc",
                  borderRadius: 12,
                  padding: 16,
                  height: 120,
                  justifyContent: "space-between",
                  borderWidth: 1,
                  borderColor: "#e5e7eb",
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <View
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 8,
                      backgroundColor: "#ffffff",
                      alignItems: "center",
                      justifyContent: "center",
                      marginRight: 12,
                      borderWidth: 1,
                      borderColor: "#e5e7eb",
                    }}
                  >
                    <Icon name={item.icon} size={18} color="#0a0a0a" />
                  </View>
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: "600",
                      color: "#374151",
                    }}
                  >
                    {item.label}
                  </Text>
                </View>
                <View>
                  <Text
                    style={{
                      fontSize: item.highlight ? 24 : 20,
                      fontWeight: item.highlight ? "700" : "600",
                      color: "#0a0a0a",
                      marginBottom: 4,
                    }}
                  >
                    {typeof item.value === "number"
                      ? formatCurrency(item.value)
                      : item.value}
                    {item.suffix && (
                      <Text
                        style={{
                          fontSize: 14,
                          color: "#6b7280",
                          fontWeight: "500",
                        }}
                      >
                        {item.suffix}
                      </Text>
                    )}
                  </Text>
                </View>
              </View>
            </View>
          ))}
        </View>
      );
    };

    return (
      <Reanimated.View
        entering={FadeInUp.duration(400)}
        style={{ paddingHorizontal: 24, marginTop: 16, marginBottom: 24 }}
      >
        <View
          style={{
            backgroundColor: "#ffffff",
            borderRadius: 16,
            padding: 24,
            borderWidth: 1,
            borderColor: "#e5e7eb",
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.05,
            shadowRadius: 8,
            elevation: 2,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 24,
              paddingBottom: 20,
              borderBottomWidth: 1,
              borderBottomColor: "#e5e7eb",
            }}
          >
            <View>
              <Text
                style={{
                  fontSize: 22,
                  fontWeight: "700",
                  color: "#0a0a0a",
                  marginBottom: 4,
                }}
              >
                Hasil Perhitungan
              </Text>
              <Text style={{ color: "#6b7280", fontSize: 14 }}>
                {result.type === "modal-to-unit"
                  ? "Modal ke Unit"
                  : result.type === "harga-to-modal"
                    ? "Harga ke Modal"
                    : result.type === "target-profit"
                      ? "Target Profit"
                      : result.type === "unit-analysis"
                        ? "Analisis Produk"
                        : "Generate Harga"}
              </Text>
            </View>
            <View
              style={{
                paddingHorizontal: 16,
                paddingVertical: 8,
                backgroundColor: "#f8fafc",
                borderRadius: 12,
                borderWidth: 1,
                borderColor: "#e5e7eb",
              }}
            >
              <Text
                style={{ fontWeight: "600", color: "#374151", fontSize: 12 }}
              >
                {result.type === "modal-to-unit"
                  ? "MODAL → UNIT"
                  : result.type === "harga-to-modal"
                    ? "HARGA → MODAL"
                    : result.type === "target-profit"
                      ? "TARGET"
                      : result.type === "unit-analysis"
                        ? "ANALISIS"
                        : "GENERATE"}
              </Text>
            </View>
          </View>

          <View style={{ marginBottom: 24 }}>
            {["modal-to-unit", "harga-to-modal", "target-profit"].includes(
              result.type,
            ) && renderResultGrid()}

            {/* HASIL UNIT ANALYSIS */}
            {result.type === "unit-analysis" && (
              <>
                <View
                  style={{
                    backgroundColor: result.isProfitable
                      ? "#f0fdf4"
                      : "#fef2f2",
                    borderRadius: 12,
                    padding: 20,
                    marginBottom: 20,
                    borderWidth: 1,
                    borderColor: result.isProfitable ? "#dcfce7" : "#fee2e2",
                  }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      marginBottom: 16,
                    }}
                  >
                    <Icon
                      name={
                        result.isProfitable ? "check-circle" : "alert-circle"
                      }
                      size={24}
                      color={result.isProfitable ? "#059669" : "#dc2626"}
                      style={{ marginRight: 12 }}
                    />
                    <Text
                      style={{
                        fontWeight: "700",
                        fontSize: 18,
                        color: result.isProfitable ? "#059669" : "#dc2626",
                      }}
                    >
                      {result.isProfitable
                        ? "PRODUK MENGUNTUNGKAN"
                        : "PRODUK RUGI"}
                    </Text>
                  </View>
                  <Text
                    style={{
                      color: result.isProfitable ? "#065f46" : "#7f1d1d",
                      fontSize: 16,
                      lineHeight: 24,
                    }}
                  >
                    {result.isProfitable
                      ? `Setiap unit memberi profit Rp ${formatCurrency(result.profitPerUnit)}`
                      : `Setiap unit rugi Rp ${formatCurrency(Math.abs(result.profitPerUnit))}`}
                  </Text>
                </View>

                <View
                  style={{
                    flexDirection: "row",
                    flexWrap: "wrap",
                    marginHorizontal: -8,
                  }}
                >
                  {[
                    {
                      label: "Jumlah Unit",
                      value: result.unit,
                      suffix: "unit",
                      icon: "package-variant",
                    },
                    {
                      label: "Profit per Unit",
                      value: result.profitPerUnit,
                      suffix: "",
                      icon: "trending-up",
                    },
                    {
                      label: "Total Profit",
                      value: result.totalProfit,
                      suffix: "",
                      icon: "chart-line",
                    },
                    {
                      label: "Margin",
                      value: result.margin,
                      suffix: "%",
                      icon: "percent",
                    },
                    {
                      label: "Modal per Unit",
                      value: result.modalPerUnit,
                      suffix: "",
                      icon: "cash",
                    },
                    {
                      label: "Harga Jual",
                      value: result.hargaJual,
                      suffix: "",
                      icon: "tag",
                    },
                  ].map((item, index) => (
                    <View
                      key={index}
                      style={{
                        width: "50%",
                        paddingHorizontal: 8,
                        marginBottom: 16,
                      }}
                    >
                      <View
                        style={{
                          backgroundColor: "#f8fafc",
                          borderRadius: 12,
                          padding: 16,
                          height: 100,
                          justifyContent: "space-between",
                          borderWidth: 1,
                          borderColor: "#e5e7eb",
                        }}
                      >
                        <View
                          style={{ flexDirection: "row", alignItems: "center" }}
                        >
                          <Icon
                            name={item.icon}
                            size={16}
                            color="#4b5563"
                            style={{ marginRight: 8 }}
                          />
                          <Text
                            style={{
                              fontSize: 12,
                              fontWeight: "500",
                              color: "#6b7280",
                            }}
                          >
                            {item.label}
                          </Text>
                        </View>
                        <Text
                          style={{
                            fontSize: 18,
                            fontWeight: "600",
                            color: "#0a0a0a",
                          }}
                        >
                          {typeof item.value === "number"
                            ? formatCurrency(item.value)
                            : item.value}
                          {item.suffix && (
                            <Text
                              style={{
                                fontSize: 12,
                                color: "#6b7280",
                                fontWeight: "500",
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

            {/* HASIL GENERATE PRICE */}
            {result.type === "unit-generate-price" && (
              <>
                <View
                  style={{
                    backgroundColor: "#f8fafc",
                    borderRadius: 12,
                    padding: 24,
                    marginBottom: 20,
                    borderWidth: 1,
                    borderColor: "#e5e7eb",
                    alignItems: "center",
                  }}
                >
                  <Icon
                    name="lightbulb-on"
                    size={32}
                    color="#0a0a0a"
                    style={{ marginBottom: 12 }}
                  />
                  <Text
                    style={{
                      fontWeight: "700",
                      fontSize: 20,
                      color: "#0a0a0a",
                      marginBottom: 8,
                      textAlign: "center",
                    }}
                  >
                    REKOMENDASI HARGA
                  </Text>
                  <Text
                    style={{
                      textAlign: "center",
                      color: "#0a0a0a",
                      fontSize: 32,
                      fontWeight: "700",
                      marginBottom: 12,
                    }}
                  >
                    Rp {formatCurrency(result.hargaJual)}
                  </Text>
                  <Text
                    style={{
                      textAlign: "center",
                      color: "#6b7280",
                      fontSize: 16,
                    }}
                  >
                    per unit
                  </Text>
                  <Text
                    style={{
                      textAlign: "center",
                      color: "#9ca3af",
                      fontSize: 14,
                      marginTop: 8,
                    }}
                  >
                    Target margin {result.targetMargin}% • {result.unit} unit
                  </Text>
                </View>

                <View
                  style={{
                    flexDirection: "row",
                    flexWrap: "wrap",
                    marginHorizontal: -8,
                  }}
                >
                  {[
                    {
                      label: "Profit per Unit",
                      value: result.profitPerUnit,
                      suffix: "",
                      icon: "trending-up",
                    },
                    {
                      label: "Total Profit",
                      value: result.totalProfit,
                      suffix: "",
                      icon: "chart-line",
                    },
                    {
                      label: "Modal per Unit",
                      value: result.modalPerUnit,
                      suffix: "",
                      icon: "cash",
                    },
                    {
                      label: "Total Modal",
                      value: result.totalModal,
                      suffix: "",
                      icon: "wallet",
                    },
                  ].map((item, index) => (
                    <View
                      key={index}
                      style={{
                        width: "50%",
                        paddingHorizontal: 8,
                        marginBottom: 16,
                      }}
                    >
                      <View
                        style={{
                          backgroundColor: "#f8fafc",
                          borderRadius: 12,
                          padding: 16,
                          height: 100,
                          justifyContent: "space-between",
                          borderWidth: 1,
                          borderColor: "#e5e7eb",
                        }}
                      >
                        <View
                          style={{ flexDirection: "row", alignItems: "center" }}
                        >
                          <Icon
                            name={item.icon}
                            size={16}
                            color="#4b5563"
                            style={{ marginRight: 8 }}
                          />
                          <Text
                            style={{
                              fontSize: 12,
                              fontWeight: "500",
                              color: "#6b7280",
                            }}
                          >
                            {item.label}
                          </Text>
                        </View>
                        <Text
                          style={{
                            fontSize: 18,
                            fontWeight: "600",
                            color: "#0a0a0a",
                          }}
                        >
                          {typeof item.value === "number"
                            ? formatCurrency(item.value)
                            : item.value}
                          {item.suffix && (
                            <Text
                              style={{
                                fontSize: 12,
                                color: "#6b7280",
                                fontWeight: "500",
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

          <View style={{ flexDirection: "row", gap: 12 }}>
            <TouchableOpacity
              onPress={applyToProduct}
              style={{
                flex: 1,
                paddingVertical: 16,
                backgroundColor: "#0a0a0a",
                borderRadius: 12,
                alignItems: "center",
                justifyContent: "center",
                flexDirection: "row",
              }}
            >
              <Icon
                name="content-save"
                size={22}
                color="#ffffff"
                style={{ marginRight: 12 }}
              />
              <Text
                style={{ color: "#ffffff", fontWeight: "600", fontSize: 16 }}
              >
                Simpan ke Produk
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={resetQuickCalculator}
              style={{
                flex: 1,
                paddingVertical: 16,
                backgroundColor: "#f8fafc",
                borderRadius: 12,
                alignItems: "center",
                justifyContent: "center",
                flexDirection: "row",
                borderWidth: 1,
                borderColor: "#e5e7eb",
              }}
            >
              <Icon
                name="refresh"
                size={22}
                color="#374151"
                style={{ marginRight: 12 }}
              />
              <Text
                style={{ color: "#374151", fontWeight: "600", fontSize: 16 }}
              >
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

        {/* Grid Examples - Ultra Compact */}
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
              icon: "currency-usd",
              desc: "Tentukan modal dari harga",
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
              title: "Analisis",
              icon: "chart-bar",
              desc: "Analisis profitabilitas",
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
              title: "Generate",
              icon: "calculator",
              desc: "Generate harga optimal",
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
                    name="rocket"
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
                      Tips Bisnis Hari Ini
                    </Text>
                    <Text style={{ color: "#6b7280", fontSize: 14 }}>
                      Target margin optimal 50% untuk balance profit dan harga
                      kompetitif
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
