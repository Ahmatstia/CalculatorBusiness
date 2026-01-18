import React, { useState } from "react";
import {
  View,
  ScrollView,
  Text,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Modal,
} from "react-native";
import {
  TextInput,
  Card,
  Snackbar,
  SegmentedButtons,
  HelperText,
} from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { Slider } from "@miblanchard/react-native-slider";
import Animated, { FadeIn } from "react-native-reanimated";

import { tw } from "../utils/twConfig";
import { businessCalculations } from "../utils/businessCalculations";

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
  const [targetMarginGen, setTargetMarginGen] = useState<string>("50"); // khusus untuk generate price
  const [result, setResult] = useState<any>(null);

  // === STATE UNTUK BUSINESS CALCULATOR LANJUTAN ===
  const [businessCalculatorType, setBusinessCalculatorType] = useState<
    "margin" | "markup" | "bep" | "target" | "simulation"
  >("margin");

  const [businessInputs, setBusinessInputs] = useState({
    cost: "",
    sellingPrice: "",
    targetMargin: "",
    targetMarkup: "",
    fixedCost: "",
    variableCost: "",
    targetProfit: "",
    currentSales: "",
    priceElasticity: "1.5",
    newPrice: "",
  });

  const [businessCalculatorVisible, setBusinessCalculatorVisible] =
    useState(false);
  const [businessCalculatorResult, setBusinessCalculatorResult] =
    useState<any>(null);

  // UI State
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState("");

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
  const calculate = () => {
    // Handle unit calculation berdasarkan sub-mode
    if (calculatorMode === "unit-calculation") {
      if (unitCalculationSubMode === "analyze") {
        calculateUnitAnalysis();
      } else if (unitCalculationSubMode === "generate-price") {
        calculateUnitGeneratePrice();
      }
      return;
    }

    // Untuk mode lainnya, validasi margin
    const margin = parseFloat(targetMargin) || 50;
    if (margin <= 0 || margin >= 100) {
      showSnackbar("Margin harus antara 1-99%");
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

  // === FUNGSI BARU: ANALISIS UNIT ===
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

  // === FUNGSI BARU: GENERATE HARGA JUAL ===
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

  // === PERHITUNGAN BUSINESS CALCULATOR LANJUTAN ===
  const handleBusinessCalculate = () => {
    switch (businessCalculatorType) {
      case "margin":
        calculateMargin();
        break;
      case "markup":
        calculateMarkup();
        break;
      case "bep":
        calculateBEP();
        break;
      case "target":
        calculateTarget();
        break;
      case "simulation":
        calculateSimulation();
        break;
    }
  };

  const calculateMargin = () => {
    const cost = parseFloat(businessInputs.cost) || 0;
    const targetMargin = parseFloat(businessInputs.targetMargin) || 0;

    if (cost <= 0 || targetMargin <= 0 || targetMargin >= 100) {
      showSnackbar("Masukkan cost > 0 dan margin 1-99%");
      return;
    }

    const sellingPrice = cost / (1 - targetMargin / 100);
    const profitPerUnit = sellingPrice - cost;
    const markup = businessCalculations.calculateMarkup(cost, sellingPrice);

    setBusinessCalculatorResult({
      sellingPrice,
      profitPerUnit,
      markup,
      margin: targetMargin,
    });
  };

  const calculateMarkup = () => {
    const cost = parseFloat(businessInputs.cost) || 0;
    const targetMarkup = parseFloat(businessInputs.targetMarkup) || 0;

    if (cost <= 0 || targetMarkup <= 0) {
      showSnackbar("Masukkan cost > 0 dan markup > 0");
      return;
    }

    const sellingPrice = cost * (1 + targetMarkup / 100);
    const profitPerUnit = sellingPrice - cost;
    const margin = businessCalculations.calculateMargin(cost, sellingPrice);

    setBusinessCalculatorResult({
      sellingPrice,
      profitPerUnit,
      markup: targetMarkup,
      margin,
    });
  };

  const calculateBEP = () => {
    const fixedCost = parseFloat(businessInputs.fixedCost) || 0;
    const sellingPrice = parseFloat(businessInputs.sellingPrice) || 0;
    const variableCost = parseFloat(businessInputs.variableCost) || 0;

    if (fixedCost <= 0 || sellingPrice <= 0) {
      showSnackbar("Masukkan biaya tetap dan harga jual yang valid");
      return;
    }

    if (sellingPrice <= variableCost) {
      showSnackbar("Harga jual harus lebih besar dari biaya variabel");
      return;
    }

    const bepUnits = Math.ceil(fixedCost / (sellingPrice - variableCost));
    const bepRevenue = bepUnits * sellingPrice;
    const totalCostAtBEP = fixedCost + bepUnits * variableCost;

    setBusinessCalculatorResult({
      bepUnits,
      bepRevenue,
      totalCostAtBEP,
      sellingPrice,
      contributionMargin: sellingPrice - variableCost,
    });
  };

  const calculateTarget = () => {
    const fixedCost = parseFloat(businessInputs.fixedCost) || 0;
    const variableCost = parseFloat(businessInputs.variableCost) || 0;
    const sellingPrice = parseFloat(businessInputs.sellingPrice) || 0;
    const targetProfit = parseFloat(businessInputs.targetProfit) || 0;

    if (fixedCost <= 0 || sellingPrice <= 0) {
      showSnackbar("Masukkan biaya tetap dan harga jual yang valid");
      return;
    }

    if (sellingPrice <= variableCost) {
      showSnackbar("Harga jual harus lebih besar dari biaya variabel");
      return;
    }

    const requiredUnits = Math.ceil(
      (fixedCost + targetProfit) / (sellingPrice - variableCost),
    );
    const totalRevenue = requiredUnits * sellingPrice;
    const totalCost = fixedCost + requiredUnits * variableCost;
    const actualProfit = totalRevenue - totalCost;

    setBusinessCalculatorResult({
      requiredUnits,
      totalRevenue,
      totalCost,
      actualProfit,
      sellingPrice,
      contributionMargin: sellingPrice - variableCost,
    });
  };

  const calculateSimulation = () => {
    const currentPrice = parseFloat(businessInputs.sellingPrice) || 0;
    const newPrice = parseFloat(businessInputs.newPrice) || 0;
    const currentSales = parseFloat(businessInputs.currentSales) || 0;
    const priceElasticity = parseFloat(businessInputs.priceElasticity) || 1.5;

    if (
      currentPrice <= 0 ||
      newPrice <= 0 ||
      currentSales <= 0 ||
      priceElasticity <= 0
    ) {
      showSnackbar("Masukkan semua nilai yang valid");
      return;
    }

    const priceChangePercent = ((newPrice - currentPrice) / currentPrice) * 100;
    const salesChangePercent = -priceElasticity * (priceChangePercent / 100);

    const newSales = currentSales * (1 + salesChangePercent);
    const currentRevenue = currentPrice * currentSales;
    const newRevenue = newPrice * newSales;
    const revenueChange =
      ((newRevenue - currentRevenue) / currentRevenue) * 100;

    const costPerUnit = currentPrice * 0.6;
    const currentProfit = (currentPrice - costPerUnit) * currentSales;
    const newProfit = (newPrice - costPerUnit) * newSales;
    const profitChange = ((newProfit - currentProfit) / currentProfit) * 100;

    const currentMargin = ((currentPrice - costPerUnit) / currentPrice) * 100;
    const newMargin = ((newPrice - costPerUnit) / newPrice) * 100;
    const marginChange = newMargin - currentMargin;

    setBusinessCalculatorResult({
      newSales: Math.max(0, Math.round(newSales)),
      revenueChange: parseFloat(revenueChange.toFixed(2)),
      profitChange: parseFloat(profitChange.toFixed(2)),
      marginChange: parseFloat(marginChange.toFixed(2)),
      currentRevenue,
      newRevenue,
      currentProfit,
      newProfit,
      priceChangePercent,
      salesChangePercent,
    });
  };

  const showSnackbar = (message: string) => {
    setSnackbarMessage(message);
    setSnackbarVisible(true);
  };

  const resetQuickCalculator = () => {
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

  const resetBusinessCalculator = () => {
    setBusinessInputs({
      cost: "",
      sellingPrice: "",
      targetMargin: "",
      targetMarkup: "",
      fixedCost: "",
      variableCost: "",
      targetProfit: "",
      currentSales: "",
      priceElasticity: "1.5",
      newPrice: "",
    });
    setBusinessCalculatorResult(null);
  };

  const applyToProduct = () => {
    if (result) {
      navigation.navigate("AddProductTab", {
        calculatorData: result,
        mode: calculatorMode,
      });
    }
  };

  // === RENDER FUNCTIONS ===
  const renderHeader = () => (
    <View style={tw`px-4 pt-12 pb-4 bg-white border-b border-gray-100`}>
      <View style={tw`flex-row items-center`}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={tw`mr-3 p-2 rounded-full bg-gray-100`}
        >
          <Icon name="arrow-left" size={20} color="#374151" />
        </TouchableOpacity>
        <View style={tw`flex-1`}>
          <Text style={tw`text-xl font-semibold text-gray-900`}>
            Kalkulator Bisnis
          </Text>
          <Text style={tw`text-gray-500 text-sm mt-1`}>
            Hitung modal, harga, dan profit dengan akurat
          </Text>
        </View>
      </View>
    </View>
  );

  const renderModeSelector = () => (
    <View style={tw`mb-4`}>
      <SegmentedButtons
        value={calculatorMode}
        onValueChange={(value: any) => {
          setCalculatorMode(value);
          resetQuickCalculator();
          if (value === "unit-calculation") {
            setUnitCalculationSubMode("analyze");
          }
        }}
        buttons={[
          { value: "modal-to-unit", label: "Modal → Unit", icon: "cash" },
          {
            value: "harga-to-modal",
            label: "Harga → Modal",
            icon: "currency-usd",
          },
          { value: "target-profit", label: "Target Profit", icon: "target" },
          {
            value: "unit-calculation",
            label: "Unit Calculation",
            icon: "package-variant",
          },
        ]}
        style={tw`mb-4`}
        theme={{ colors: { secondary: "#7B61FF" } }}
      />

      {/* Sub-mode untuk Unit Calculation */}
      {calculatorMode === "unit-calculation" && (
        <View style={tw`mb-4`}>
          <SegmentedButtons
            value={unitCalculationSubMode}
            onValueChange={setUnitCalculationSubMode}
            buttons={[
              { value: "analyze", label: "Analisis Produk", icon: "chart-bar" },
              {
                value: "generate-price",
                label: "Generate Harga",
                icon: "calculator",
              },
            ]}
            style={tw`mb-4`}
            theme={{ colors: { secondary: "#7B61FF" } }}
          />
        </View>
      )}
    </View>
  );

  const renderInputField = (
    label: string,
    value: string,
    onChange: (text: string) => void,
    prefix: string,
    placeholder: string,
    helperText?: string,
  ) => (
    <View style={tw`mb-4`}>
      <Text style={tw`text-sm font-medium text-gray-700 mb-2`}>{label}</Text>
      <View
        style={tw`flex-row items-center bg-gray-50 rounded-lg border border-gray-200 px-3`}
      >
        <Text style={tw`text-gray-500 mr-2`}>{prefix}</Text>
        <TextInput
          value={value}
          onChangeText={(text) => {
            const formatted = formatInput(text);
            onChange(formatted);
          }}
          keyboardType="numeric"
          placeholder={placeholder}
          style={tw`flex-1 py-3 bg-transparent`}
          placeholderTextColor="#9CA3AF"
        />
      </View>
      {helperText && (
        <HelperText type="info" style={tw`mt-1`}>
          {helperText}
        </HelperText>
      )}
    </View>
  );

  const renderQuickCalculator = () => (
    <Card style={tw`bg-white border border-gray-200 rounded-xl mb-4`}>
      <Card.Content style={tw`p-4`}>
        <Text style={tw`text-lg font-semibold text-gray-900 mb-4`}>
          {calculatorMode === "unit-calculation" &&
          unitCalculationSubMode === "analyze"
            ? "Analisis Produk"
            : calculatorMode === "unit-calculation" &&
                unitCalculationSubMode === "generate-price"
              ? "Generate Harga Jual"
              : "Kalkulator Modal Cepat"}
        </Text>

        <View style={tw`space-y-4`}>
          {calculatorMode === "modal-to-unit" && (
            <>
              {renderInputField(
                "Modal Total yang Tersedia",
                inputs.modalTotal,
                (text) => setInputs({ ...inputs, modalTotal: text }),
                "Rp",
                "500.000",
                "Total uang yang siap diinvestasikan",
              )}

              {renderInputField(
                "Harga Jual per Unit",
                inputs.hargaJual,
                (text) => setInputs({ ...inputs, hargaJual: text }),
                "Rp",
                "10.000",
                "Harga yang akan dijual ke customer",
              )}
            </>
          )}

          {calculatorMode === "harga-to-modal" && (
            <>
              {renderInputField(
                "Harga Jual yang Diinginkan",
                inputs.hargaJual,
                (text) => setInputs({ ...inputs, hargaJual: text }),
                "Rp",
                "15.000",
                "Harga jual ke customer",
              )}

              {renderInputField(
                "Modal yang Tersedia (Opsional)",
                inputs.modalPerUnit,
                (text) => setInputs({ ...inputs, modalPerUnit: text }),
                "Rp",
                "300.000",
                "Kosongkan jika hanya ingin tahu modal per unit",
              )}
            </>
          )}

          {calculatorMode === "target-profit" && (
            <>
              {renderInputField(
                "Target Total Profit",
                inputs.targetProfit,
                (text) => setInputs({ ...inputs, targetProfit: text }),
                "Rp",
                "1.000.000",
                "Profit total yang ingin dicapai",
              )}

              {renderInputField(
                "Target Jumlah Unit",
                inputs.targetUnit,
                (text) =>
                  setInputs({
                    ...inputs,
                    targetUnit: text.replace(/[^0-9]/g, ""),
                  }),
                "Unit",
                "100",
                "Jumlah unit yang ingin dijual",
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
                  "Unit",
                  "100",
                  "Jumlah unit yang akan dibeli/dijual",
                )}

                <View style={tw`mb-4`}>
                  <Text style={tw`text-sm font-medium text-gray-700 mb-2`}>
                    Input Modal (Pilih Salah Satu)
                  </Text>

                  {renderInputField(
                    "Modal Total",
                    inputs.modalTotal,
                    (text) => setInputs({ ...inputs, modalTotal: text }),
                    "Rp",
                    "500.000",
                    "Total modal yang dikeluarkan",
                  )}

                  <Text style={tw`text-center text-gray-500 text-sm my-2`}>
                    ATAU
                  </Text>

                  {renderInputField(
                    "Modal per Unit",
                    inputs.modalPerUnit,
                    (text) => setInputs({ ...inputs, modalPerUnit: text }),
                    "Rp",
                    "5.000",
                    "Modal untuk 1 unit",
                  )}
                </View>

                {renderInputField(
                  "Harga Jual per Unit",
                  inputs.hargaJual,
                  (text) => setInputs({ ...inputs, hargaJual: text }),
                  "Rp",
                  "10.000",
                  "Harga jual ke customer (existing atau rencana)",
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
                  "Unit",
                  "100",
                  "Jumlah unit yang akan diproduksi/dijual",
                )}

                {renderInputField(
                  "Modal Total",
                  inputs.modalTotal,
                  (text) => setInputs({ ...inputs, modalTotal: text }),
                  "Rp",
                  "500.000",
                  "Total modal yang dikeluarkan",
                )}

                <HelperText type="info" style={tw`mt-1 mb-4`}>
                  Sistem akan menghitung harga jual optimal berdasarkan target
                  margin
                </HelperText>
              </>
            )}

          {/* Slider Margin untuk mode selain unit-generate-price */}
          {(calculatorMode === "modal-to-unit" ||
            calculatorMode === "harga-to-modal" ||
            calculatorMode === "target-profit") && (
            <View style={tw`mt-4`}>
              <View style={tw`flex-row justify-between items-center mb-2`}>
                <Text style={tw`text-sm font-medium text-gray-700`}>
                  Target Margin Profit
                </Text>
                <Text style={tw`font-semibold text-rachel-purple`}>
                  {targetMargin}%
                </Text>
              </View>
              <Slider
                value={parseFloat(targetMargin)}
                onValueChange={(value) =>
                  setTargetMargin(Math.round(value[0]).toString())
                }
                minimumValue={10}
                maximumValue={90}
                step={5}
                minimumTrackTintColor="#7B61FF"
                maximumTrackTintColor="#E5E7EB"
                thumbTintColor="#7B61FF"
                containerStyle={tw`h-6`}
              />
              <View style={tw`flex-row justify-between mt-1 px-1`}>
                <Text style={tw`text-xs text-gray-500`}>Min 10%</Text>
                <Text style={tw`text-xs text-gray-500`}>Optimal 50%</Text>
                <Text style={tw`text-xs text-gray-500`}>Max 90%</Text>
              </View>
              <HelperText type="info" style={tw`mt-2`}>
                Persentase profit dari harga jual. Margin 50% artinya profit =
                50% dari harga jual.
              </HelperText>
            </View>
          )}

          {/* Slider Margin untuk unit-generate-price */}
          {calculatorMode === "unit-calculation" &&
            unitCalculationSubMode === "generate-price" && (
              <View style={tw`mt-4`}>
                <View style={tw`flex-row justify-between items-center mb-2`}>
                  <Text style={tw`text-sm font-medium text-gray-700`}>
                    Target Margin Profit
                  </Text>
                  <Text style={tw`font-semibold text-rachel-purple`}>
                    {targetMarginGen}%
                  </Text>
                </View>
                <Slider
                  value={parseFloat(targetMarginGen)}
                  onValueChange={(value) =>
                    setTargetMarginGen(Math.round(value[0]).toString())
                  }
                  minimumValue={10}
                  maximumValue={90}
                  step={5}
                  minimumTrackTintColor="#7B61FF"
                  maximumTrackTintColor="#E5E7EB"
                  thumbTintColor="#7B61FF"
                  containerStyle={tw`h-6`}
                />
                <View style={tw`flex-row justify-between mt-1 px-1`}>
                  <Text style={tw`text-xs text-gray-500`}>Min 10%</Text>
                  <Text style={tw`text-xs text-gray-500`}>Optimal 50%</Text>
                  <Text style={tw`text-xs text-gray-500`}>Max 90%</Text>
                </View>
                <HelperText type="info" style={tw`mt-2`}>
                  Margin yang ingin Anda capai. Sistem akan menghitung harga
                  jual yang diperlukan.
                </HelperText>
              </View>
            )}
        </View>

        <TouchableOpacity
          onPress={calculate}
          disabled={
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
          style={[
            tw`mt-6 py-3 rounded-lg items-center`,
            (calculatorMode === "modal-to-unit" &&
              inputs.modalTotal &&
              inputs.hargaJual) ||
            (calculatorMode === "harga-to-modal" && inputs.hargaJual) ||
            (calculatorMode === "target-profit" &&
              inputs.targetProfit &&
              inputs.targetUnit) ||
            (calculatorMode === "unit-calculation" &&
              unitCalculationSubMode === "analyze" &&
              inputs.targetUnit &&
              inputs.hargaJual &&
              (inputs.modalTotal || inputs.modalPerUnit)) ||
            (calculatorMode === "unit-calculation" &&
              unitCalculationSubMode === "generate-price" &&
              inputs.targetUnit &&
              inputs.modalTotal)
              ? tw`bg-rachel-purple`
              : tw`bg-gray-300`,
          ]}
        >
          <Text
            style={[
              tw`font-medium text-base`,
              (calculatorMode === "modal-to-unit" &&
                inputs.modalTotal &&
                inputs.hargaJual) ||
              (calculatorMode === "harga-to-modal" && inputs.hargaJual) ||
              (calculatorMode === "target-profit" &&
                inputs.targetProfit &&
                inputs.targetUnit) ||
              (calculatorMode === "unit-calculation" &&
                unitCalculationSubMode === "analyze" &&
                inputs.targetUnit &&
                inputs.hargaJual &&
                (inputs.modalTotal || inputs.modalPerUnit)) ||
              (calculatorMode === "unit-calculation" &&
                unitCalculationSubMode === "generate-price" &&
                inputs.targetUnit &&
                inputs.modalTotal)
                ? tw`text-white`
                : tw`text-gray-500`,
            ]}
          >
            {calculatorMode === "unit-calculation" &&
            unitCalculationSubMode === "generate-price"
              ? "Generate Harga Jual"
              : "Hitung Sekarang"}
          </Text>
        </TouchableOpacity>
      </Card.Content>
    </Card>
  );

  const renderQuickCalculatorResult = () => {
    if (!result) return null;

    const renderResultItem = (
      label: string,
      value: string | number,
      color = "gray",
      highlight = false,
    ) => (
      <View
        style={tw`flex-row justify-between items-center py-3 border-b border-gray-100`}
      >
        <Text style={tw`text-gray-600`}>{label}</Text>
        <Text
          style={[
            tw`font-medium`,
            highlight ? tw`text-lg` : tw`text-base`,
            color === "green"
              ? tw`text-rachel-green`
              : color === "purple"
                ? tw`text-rachel-purple`
                : color === "red"
                  ? tw`text-rachel-pink`
                  : tw`text-gray-900`,
          ]}
        >
          {typeof value === "number" ? formatCurrency(value) : value}
        </Text>
      </View>
    );

    return (
      <Animated.View entering={FadeIn.duration(300)} style={tw`mb-4`}>
        <Card style={tw`bg-white border border-gray-200 rounded-xl`}>
          <Card.Content style={tw`p-4`}>
            <View style={tw`flex-row justify-between items-center mb-4`}>
              <Text style={tw`text-lg font-semibold text-gray-900`}>
                Hasil Perhitungan
              </Text>
              <View style={tw`px-2 py-1 bg-rachel-purple/10 rounded-full`}>
                <Text style={tw`text-xs font-medium text-rachel-purple`}>
                  {result.type === "modal-to-unit"
                    ? "MODAL → UNIT"
                    : result.type === "harga-to-modal"
                      ? "HARGA → MODAL"
                      : result.type === "target-profit"
                        ? "TARGET PROFIT"
                        : result.type === "unit-analysis"
                          ? "ANALISIS UNIT"
                          : "GENERATE HARGA"}
                </Text>
              </View>
            </View>

            <View style={tw`space-y-1`}>
              {result.type === "modal-to-unit" && (
                <>
                  {renderResultItem(
                    "Unit yang didapat",
                    `${result.unitDapat} unit`,
                    "purple",
                    true,
                  )}
                  {renderResultItem("Modal per unit", result.modalPerUnit)}
                  {renderResultItem("Harga jual per unit", result.hargaJual)}
                  {renderResultItem(
                    "Profit per unit",
                    result.profitPerUnit,
                    "green",
                  )}
                  {renderResultItem(
                    "Total profit",
                    result.totalProfit,
                    "green",
                    true,
                  )}
                  {renderResultItem(
                    "Total modal digunakan",
                    result.totalModalDigunakan,
                  )}
                  {result.sisaModal > 0 &&
                    renderResultItem("Sisa modal", result.sisaModal)}
                </>
              )}

              {result.type === "harga-to-modal" && (
                <>
                  {renderResultItem(
                    "Modal maksimal per unit",
                    result.modalPerUnit,
                    "purple",
                    true,
                  )}
                  {renderResultItem("Harga jual", result.hargaJual)}
                  {renderResultItem(
                    "Profit per unit",
                    result.profitPerUnit,
                    "green",
                  )}
                  {renderResultItem("Margin", `${result.margin}%`)}
                  {result.unitDapat > 0 && (
                    <>
                      {renderResultItem(
                        "Unit yang didapat",
                        `${result.unitDapat} unit`,
                      )}
                      {renderResultItem(
                        "Total profit",
                        result.totalProfit,
                        "green",
                        true,
                      )}
                      {renderResultItem(
                        "Total modal digunakan",
                        result.totalModalDigunakan,
                      )}
                      {result.sisaModal > 0 &&
                        renderResultItem("Sisa modal", result.sisaModal)}
                    </>
                  )}
                </>
              )}

              {result.type === "target-profit" && (
                <>
                  {renderResultItem(
                    "Harga jual per unit",
                    result.hargaJual,
                    "purple",
                    true,
                  )}
                  {renderResultItem("Modal per unit", result.modalPerUnit)}
                  {renderResultItem(
                    "Profit per unit",
                    result.profitPerUnit,
                    "green",
                  )}
                  {renderResultItem(
                    "Total modal dibutuhkan",
                    result.totalModal,
                    "purple",
                    true,
                  )}
                  {renderResultItem("Target unit", `${result.unitTarget} unit`)}
                  {renderResultItem(
                    "Target profit",
                    result.targetProfit,
                    "green",
                  )}
                  {renderResultItem("Margin", `${result.margin}%`)}
                </>
              )}

              {/* HASIL UNIT ANALYSIS */}
              {result.type === "unit-analysis" && (
                <>
                  {renderResultItem(
                    "Jumlah Unit",
                    `${result.unit} unit`,
                    "purple",
                    true,
                  )}
                  {renderResultItem("Modal per Unit", result.modalPerUnit)}
                  {renderResultItem("Harga Jual per Unit", result.hargaJual)}
                  {renderResultItem(
                    "Total Modal Digunakan",
                    result.totalModalDigunakan,
                    "purple",
                  )}
                  {renderResultItem(
                    "Profit per Unit",
                    result.profitPerUnit,
                    result.isProfitable ? "green" : "red",
                  )}
                  {renderResultItem(
                    "Total Profit",
                    result.totalProfit,
                    result.isProfitable ? "green" : "red",
                    true,
                  )}
                  {renderResultItem(
                    "Margin",
                    `${result.margin}%`,
                    result.margin > 0 ? "green" : "red",
                  )}
                  {renderResultItem(
                    "Markup",
                    `${result.markup}%`,
                    result.markup > 0 ? "green" : "red",
                  )}
                  <View style={tw`mt-4 p-3 bg-gray-50 rounded-lg`}>
                    <Text style={tw`text-center font-medium text-gray-700`}>
                      {result.isProfitable
                        ? "✅ PRODUK MENGUNTUNGKAN"
                        : "⚠️ PRODUK RUGI"}
                    </Text>
                    <Text style={tw`text-center text-sm text-gray-600 mt-1`}>
                      {result.isProfitable
                        ? `Setiap unit memberi profit Rp ${formatCurrency(result.profitPerUnit)}`
                        : `Setiap unit rugi Rp ${formatCurrency(Math.abs(result.profitPerUnit))}`}
                    </Text>
                  </View>
                </>
              )}

              {/* HASIL GENERATE PRICE */}
              {result.type === "unit-generate-price" && (
                <>
                  {renderResultItem(
                    "Harga Jual yang Disarankan",
                    result.hargaJual,
                    "purple",
                    true,
                  )}
                  {renderResultItem("Jumlah Unit", `${result.unit} unit`)}
                  {renderResultItem("Modal per Unit", result.modalPerUnit)}
                  {renderResultItem("Total Modal", result.totalModal)}
                  {renderResultItem(
                    "Profit per Unit",
                    result.profitPerUnit,
                    "green",
                  )}
                  {renderResultItem(
                    "Total Profit",
                    result.totalProfit,
                    "green",
                    true,
                  )}
                  {renderResultItem(
                    "Target Margin",
                    `${result.targetMargin}%`,
                    "purple",
                  )}
                  {renderResultItem(
                    "Actual Margin",
                    `${result.actualMargin}%`,
                    result.actualMargin >= result.targetMargin
                      ? "green"
                      : "red",
                  )}
                  {renderResultItem(
                    "Markup",
                    `${result.markup}%`,
                    result.markup > 0 ? "green" : "red",
                  )}
                  <View style={tw`mt-4 p-3 bg-rachel-purple/10 rounded-lg`}>
                    <Text
                      style={tw`text-center font-semibold text-rachel-purple`}
                    >
                      🎯 REKOMENDASI HARGA
                    </Text>
                    <Text style={tw`text-center text-gray-700 mt-1`}>
                      Jual dengan harga{" "}
                      <Text style={tw`font-bold`}>
                        Rp {formatCurrency(result.hargaJual)}
                      </Text>{" "}
                      per unit
                    </Text>
                    <Text style={tw`text-center text-sm text-gray-600 mt-1`}>
                      Untuk mencapai margin {result.targetMargin}% dengan{" "}
                      {result.unit} unit
                    </Text>
                  </View>
                </>
              )}
            </View>

            <View style={tw`flex-row mt-6 space-x-2`}>
              <TouchableOpacity
                onPress={applyToProduct}
                style={tw`flex-1 py-3 bg-rachel-purple rounded-lg items-center`}
              >
                <Text style={tw`text-white font-medium`}>Simpan ke Produk</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={resetQuickCalculator}
                style={tw`flex-1 py-3 border border-gray-300 rounded-lg items-center`}
              >
                <Text style={tw`text-gray-700 font-medium`}>Hitung Lagi</Text>
              </TouchableOpacity>
            </View>
          </Card.Content>
        </Card>
      </Animated.View>
    );
  };

  const renderBusinessCalculatorModal = () => (
    <Modal
      visible={businessCalculatorVisible}
      animationType="slide"
      onRequestClose={() => setBusinessCalculatorVisible(false)}
    >
      <View style={tw`flex-1 bg-gray-50`}>
        {/* Header */}
        <View style={tw`px-4 pt-12 pb-4 bg-white border-b border-gray-200`}>
          <View style={tw`flex-row justify-between items-center`}>
            <View>
              <Text style={tw`text-xl font-semibold text-gray-900`}>
                Kalkulator Lanjutan
              </Text>
              <Text style={tw`text-gray-500 text-sm mt-1`}>
                Analisis bisnis mendalam
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setBusinessCalculatorVisible(false)}
              style={tw`p-2 rounded-full bg-gray-100`}
            >
              <Icon name="close" size={20} color="#374151" />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView style={tw`flex-1`} showsVerticalScrollIndicator={false}>
          <View style={tw`p-4`}>
            {/* Calculator Type Selector */}
            <View style={tw`mb-4`}>
              <SegmentedButtons
                value={businessCalculatorType}
                onValueChange={setBusinessCalculatorType}
                buttons={[
                  { value: "margin", label: "Margin", icon: "percent" },
                  { value: "markup", label: "Markup", icon: "trending-up" },
                  { value: "bep", label: "BEP", icon: "chart-line" },
                  { value: "target", label: "Target", icon: "target" },
                  {
                    value: "simulation",
                    label: "Simulasi",
                    icon: "chart-bell-curve",
                  },
                ]}
                style={tw`mb-4`}
                theme={{ colors: { secondary: "#7B61FF" } }}
              />
            </View>

            {/* Input Form */}
            <Card style={tw`mb-4 border border-gray-200 rounded-xl`}>
              <Card.Content style={tw`p-4`}>
                <Text style={tw`text-lg font-semibold text-gray-900 mb-4`}>
                  {businessCalculatorType === "margin" &&
                    "Hitung Harga dari Margin"}
                  {businessCalculatorType === "markup" &&
                    "Hitung Harga dari Markup"}
                  {businessCalculatorType === "bep" && "Break Even Point (BEP)"}
                  {businessCalculatorType === "target" && "Target Profit"}
                  {businessCalculatorType === "simulation" &&
                    "Simulasi Perubahan Harga"}
                </Text>

                <View style={tw`space-y-4`}>
                  {businessCalculatorType === "margin" && (
                    <>
                      <View>
                        <Text
                          style={tw`text-sm font-medium text-gray-700 mb-2`}
                        >
                          Modal per Unit
                        </Text>
                        <View
                          style={tw`flex-row items-center bg-gray-50 rounded-lg border border-gray-200 px-3`}
                        >
                          <Text style={tw`text-gray-500 mr-2`}>Rp</Text>
                          <TextInput
                            value={businessInputs.cost}
                            onChangeText={(text) => {
                              const formatted = formatInput(text);
                              setBusinessInputs({
                                ...businessInputs,
                                cost: formatted,
                              });
                            }}
                            keyboardType="numeric"
                            placeholder="0"
                            style={tw`flex-1 py-3 bg-transparent`}
                            placeholderTextColor="#9CA3AF"
                          />
                        </View>
                        <HelperText type="info" style={tw`mt-1`}>
                          Biaya per unit (harga beli/bahan)
                        </HelperText>
                      </View>

                      <View>
                        <Text
                          style={tw`text-sm font-medium text-gray-700 mb-2`}
                        >
                          Target Margin (%)
                        </Text>
                        <View
                          style={tw`flex-row items-center bg-gray-50 rounded-lg border border-gray-200 px-3`}
                        >
                          <Text style={tw`text-gray-500 mr-2`}>%</Text>
                          <TextInput
                            value={businessInputs.targetMargin}
                            onChangeText={(text) => {
                              const formatted = formatInput(text);
                              setBusinessInputs({
                                ...businessInputs,
                                targetMargin: formatted,
                              });
                            }}
                            keyboardType="numeric"
                            placeholder="50"
                            style={tw`flex-1 py-3 bg-transparent`}
                            placeholderTextColor="#9CA3AF"
                          />
                        </View>
                        <HelperText type="info" style={tw`mt-1`}>
                          Persentase profit dari harga jual (1-99%)
                        </HelperText>
                      </View>
                    </>
                  )}

                  {businessCalculatorType === "markup" && (
                    <>
                      <View>
                        <Text
                          style={tw`text-sm font-medium text-gray-700 mb-2`}
                        >
                          Modal per Unit
                        </Text>
                        <View
                          style={tw`flex-row items-center bg-gray-50 rounded-lg border border-gray-200 px-3`}
                        >
                          <Text style={tw`text-gray-500 mr-2`}>Rp</Text>
                          <TextInput
                            value={businessInputs.cost}
                            onChangeText={(text) => {
                              const formatted = formatInput(text);
                              setBusinessInputs({
                                ...businessInputs,
                                cost: formatted,
                              });
                            }}
                            keyboardType="numeric"
                            placeholder="0"
                            style={tw`flex-1 py-3 bg-transparent`}
                            placeholderTextColor="#9CA3AF"
                          />
                        </View>
                        <HelperText type="info" style={tw`mt-1`}>
                          Biaya per unit (harga beli/bahan)
                        </HelperText>
                      </View>

                      <View>
                        <Text
                          style={tw`text-sm font-medium text-gray-700 mb-2`}
                        >
                          Target Markup (%)
                        </Text>
                        <View
                          style={tw`flex-row items-center bg-gray-50 rounded-lg border border-gray-200 px-3`}
                        >
                          <Text style={tw`text-gray-500 mr-2`}>%</Text>
                          <TextInput
                            value={businessInputs.targetMarkup}
                            onChangeText={(text) => {
                              const formatted = formatInput(text);
                              setBusinessInputs({
                                ...businessInputs,
                                targetMarkup: formatted,
                              });
                            }}
                            keyboardType="numeric"
                            placeholder="50"
                            style={tw`flex-1 py-3 bg-transparent`}
                            placeholderTextColor="#9CA3AF"
                          />
                        </View>
                        <HelperText type="info" style={tw`mt-1`}>
                          Persentase penambahan dari modal
                        </HelperText>
                      </View>
                    </>
                  )}

                  {businessCalculatorType === "bep" && (
                    <>
                      <View>
                        <Text
                          style={tw`text-sm font-medium text-gray-700 mb-2`}
                        >
                          Biaya Tetap
                        </Text>
                        <View
                          style={tw`flex-row items-center bg-gray-50 rounded-lg border border-gray-200 px-3`}
                        >
                          <Text style={tw`text-gray-500 mr-2`}>Rp</Text>
                          <TextInput
                            value={businessInputs.fixedCost}
                            onChangeText={(text) => {
                              const formatted = formatInput(text);
                              setBusinessInputs({
                                ...businessInputs,
                                fixedCost: formatted,
                              });
                            }}
                            keyboardType="numeric"
                            placeholder="0"
                            style={tw`flex-1 py-3 bg-transparent`}
                            placeholderTextColor="#9CA3AF"
                          />
                        </View>
                        <HelperText type="info" style={tw`mt-1`}>
                          Biaya tetap bulanan (sewa, gaji, dll)
                        </HelperText>
                      </View>

                      <View>
                        <Text
                          style={tw`text-sm font-medium text-gray-700 mb-2`}
                        >
                          Harga Jual per Unit
                        </Text>
                        <View
                          style={tw`flex-row items-center bg-gray-50 rounded-lg border border-gray-200 px-3`}
                        >
                          <Text style={tw`text-gray-500 mr-2`}>Rp</Text>
                          <TextInput
                            value={businessInputs.sellingPrice}
                            onChangeText={(text) => {
                              const formatted = formatInput(text);
                              setBusinessInputs({
                                ...businessInputs,
                                sellingPrice: formatted,
                              });
                            }}
                            keyboardType="numeric"
                            placeholder="0"
                            style={tw`flex-1 py-3 bg-transparent`}
                            placeholderTextColor="#9CA3AF"
                          />
                        </View>
                        <HelperText type="info" style={tw`mt-1`}>
                          Harga jual produk
                        </HelperText>
                      </View>

                      <View>
                        <Text
                          style={tw`text-sm font-medium text-gray-700 mb-2`}
                        >
                          Biaya Variabel per Unit
                        </Text>
                        <View
                          style={tw`flex-row items-center bg-gray-50 rounded-lg border border-gray-200 px-3`}
                        >
                          <Text style={tw`text-gray-500 mr-2`}>Rp</Text>
                          <TextInput
                            value={businessInputs.variableCost}
                            onChangeText={(text) => {
                              const formatted = formatInput(text);
                              setBusinessInputs({
                                ...businessInputs,
                                variableCost: formatted,
                              });
                            }}
                            keyboardType="numeric"
                            placeholder="0"
                            style={tw`flex-1 py-3 bg-transparent`}
                            placeholderTextColor="#9CA3AF"
                          />
                        </View>
                        <HelperText type="info" style={tw`mt-1`}>
                          Biaya per unit (bahan, packaging)
                        </HelperText>
                      </View>
                    </>
                  )}

                  {businessCalculatorType === "target" && (
                    <>
                      <View>
                        <Text
                          style={tw`text-sm font-medium text-gray-700 mb-2`}
                        >
                          Biaya Tetap
                        </Text>
                        <View
                          style={tw`flex-row items-center bg-gray-50 rounded-lg border border-gray-200 px-3`}
                        >
                          <Text style={tw`text-gray-500 mr-2`}>Rp</Text>
                          <TextInput
                            value={businessInputs.fixedCost}
                            onChangeText={(text) => {
                              const formatted = formatInput(text);
                              setBusinessInputs({
                                ...businessInputs,
                                fixedCost: formatted,
                              });
                            }}
                            keyboardType="numeric"
                            placeholder="0"
                            style={tw`flex-1 py-3 bg-transparent`}
                            placeholderTextColor="#9CA3AF"
                          />
                        </View>
                      </View>

                      <View>
                        <Text
                          style={tw`text-sm font-medium text-gray-700 mb-2`}
                        >
                          Biaya Variabel per Unit
                        </Text>
                        <View
                          style={tw`flex-row items-center bg-gray-50 rounded-lg border border-gray-200 px-3`}
                        >
                          <Text style={tw`text-gray-500 mr-2`}>Rp</Text>
                          <TextInput
                            value={businessInputs.variableCost}
                            onChangeText={(text) => {
                              const formatted = formatInput(text);
                              setBusinessInputs({
                                ...businessInputs,
                                variableCost: formatted,
                              });
                            }}
                            keyboardType="numeric"
                            placeholder="0"
                            style={tw`flex-1 py-3 bg-transparent`}
                            placeholderTextColor="#9CA3AF"
                          />
                        </View>
                      </View>

                      <View>
                        <Text
                          style={tw`text-sm font-medium text-gray-700 mb-2`}
                        >
                          Harga Jual per Unit
                        </Text>
                        <View
                          style={tw`flex-row items-center bg-gray-50 rounded-lg border border-gray-200 px-3`}
                        >
                          <Text style={tw`text-gray-500 mr-2`}>Rp</Text>
                          <TextInput
                            value={businessInputs.sellingPrice}
                            onChangeText={(text) => {
                              const formatted = formatInput(text);
                              setBusinessInputs({
                                ...businessInputs,
                                sellingPrice: formatted,
                              });
                            }}
                            keyboardType="numeric"
                            placeholder="0"
                            style={tw`flex-1 py-3 bg-transparent`}
                            placeholderTextColor="#9CA3AF"
                          />
                        </View>
                      </View>

                      <View>
                        <Text
                          style={tw`text-sm font-medium text-gray-700 mb-2`}
                        >
                          Target Profit
                        </Text>
                        <View
                          style={tw`flex-row items-center bg-gray-50 rounded-lg border border-gray-200 px-3`}
                        >
                          <Text style={tw`text-gray-500 mr-2`}>Rp</Text>
                          <TextInput
                            value={businessInputs.targetProfit}
                            onChangeText={(text) => {
                              const formatted = formatInput(text);
                              setBusinessInputs({
                                ...businessInputs,
                                targetProfit: formatted,
                              });
                            }}
                            keyboardType="numeric"
                            placeholder="0"
                            style={tw`flex-1 py-3 bg-transparent`}
                            placeholderTextColor="#9CA3AF"
                          />
                        </View>
                        <HelperText type="info" style={tw`mt-1`}>
                          Profit yang ingin dicapai
                        </HelperText>
                      </View>
                    </>
                  )}

                  {businessCalculatorType === "simulation" && (
                    <>
                      <View>
                        <Text
                          style={tw`text-sm font-medium text-gray-700 mb-2`}
                        >
                          Harga Sekarang
                        </Text>
                        <View
                          style={tw`flex-row items-center bg-gray-50 rounded-lg border border-gray-200 px-3`}
                        >
                          <Text style={tw`text-gray-500 mr-2`}>Rp</Text>
                          <TextInput
                            value={businessInputs.sellingPrice}
                            onChangeText={(text) => {
                              const formatted = formatInput(text);
                              setBusinessInputs({
                                ...businessInputs,
                                sellingPrice: formatted,
                              });
                            }}
                            keyboardType="numeric"
                            placeholder="0"
                            style={tw`flex-1 py-3 bg-transparent`}
                            placeholderTextColor="#9CA3AF"
                          />
                        </View>
                      </View>

                      <View>
                        <Text
                          style={tw`text-sm font-medium text-gray-700 mb-2`}
                        >
                          Harga Baru
                        </Text>
                        <View
                          style={tw`flex-row items-center bg-gray-50 rounded-lg border border-gray-200 px-3`}
                        >
                          <Text style={tw`text-gray-500 mr-2`}>Rp</Text>
                          <TextInput
                            value={businessInputs.newPrice}
                            onChangeText={(text) => {
                              const formatted = formatInput(text);
                              setBusinessInputs({
                                ...businessInputs,
                                newPrice: formatted,
                              });
                            }}
                            keyboardType="numeric"
                            placeholder="0"
                            style={tw`flex-1 py-3 bg-transparent`}
                            placeholderTextColor="#9CA3AF"
                          />
                        </View>
                      </View>

                      <View>
                        <Text
                          style={tw`text-sm font-medium text-gray-700 mb-2`}
                        >
                          Penjualan Sekarang (unit)
                        </Text>
                        <View
                          style={tw`flex-row items-center bg-gray-50 rounded-lg border border-gray-200 px-3`}
                        >
                          <TextInput
                            value={businessInputs.currentSales}
                            onChangeText={(text) => {
                              const formatted = text.replace(/[^0-9]/g, "");
                              setBusinessInputs({
                                ...businessInputs,
                                currentSales: formatted,
                              });
                            }}
                            keyboardType="numeric"
                            placeholder="0"
                            style={tw`flex-1 py-3 bg-transparent`}
                            placeholderTextColor="#9CA3AF"
                          />
                        </View>
                        <HelperText type="info" style={tw`mt-1`}>
                          Jumlah unit yang terjual saat ini
                        </HelperText>
                      </View>

                      <View>
                        <Text
                          style={tw`text-sm font-medium text-gray-700 mb-2`}
                        >
                          Price Elasticity
                        </Text>
                        <View
                          style={tw`flex-row items-center bg-gray-50 rounded-lg border border-gray-200 px-3`}
                        >
                          <TextInput
                            value={businessInputs.priceElasticity}
                            onChangeText={(text) => {
                              setBusinessInputs({
                                ...businessInputs,
                                priceElasticity: text,
                              });
                            }}
                            keyboardType="decimal-pad"
                            placeholder="1.5"
                            style={tw`flex-1 py-3 bg-transparent`}
                            placeholderTextColor="#9CA3AF"
                          />
                        </View>
                        <HelperText type="info" style={tw`mt-1`}>
                          Sensitivitas permintaan terhadap harga (1.0-2.0)
                        </HelperText>
                      </View>
                    </>
                  )}
                </View>

                <TouchableOpacity
                  onPress={handleBusinessCalculate}
                  style={tw`mt-6 py-3 bg-rachel-purple rounded-lg items-center`}
                >
                  <Text style={tw`text-white font-medium`}>Hitung</Text>
                </TouchableOpacity>
              </Card.Content>
            </Card>

            {/* Results */}
            {businessCalculatorResult && (
              <Animated.View entering={FadeIn.duration(300)}>
                <Card style={tw`border border-gray-200 rounded-xl`}>
                  <Card.Content style={tw`p-4`}>
                    <Text style={tw`text-lg font-semibold text-gray-900 mb-4`}>
                      Hasil
                    </Text>

                    {renderBusinessResult()}

                    <TouchableOpacity
                      onPress={resetBusinessCalculator}
                      style={tw`mt-6 py-3 border border-gray-300 rounded-lg items-center`}
                    >
                      <Text style={tw`text-gray-700 font-medium`}>
                        Hitung Ulang
                      </Text>
                    </TouchableOpacity>
                  </Card.Content>
                </Card>
              </Animated.View>
            )}
          </View>
        </ScrollView>
      </View>
    </Modal>
  );

  const renderBusinessResult = () => {
    const formatNumber = (num: number, decimals: number = 0) => {
      if (isNaN(num) || !isFinite(num)) return "0";
      return num.toLocaleString("id-ID", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      });
    };

    switch (businessCalculatorType) {
      case "margin":
        return (
          <View style={tw`space-y-2`}>
            <BusinessResultRow
              label="Harga Jual yang Dibutuhkan"
              value={`Rp ${formatNumber(businessCalculatorResult.sellingPrice)}`}
              highlight
            />
            <BusinessResultRow
              label="Profit per Unit"
              value={`Rp ${formatNumber(businessCalculatorResult.profitPerUnit)}`}
              color="green"
            />
            <BusinessResultRow
              label="Margin"
              value={`${formatNumber(businessCalculatorResult.margin, 1)}%`}
            />
            <BusinessResultRow
              label="Markup"
              value={`${formatNumber(businessCalculatorResult.markup, 1)}%`}
            />
          </View>
        );

      case "markup":
        return (
          <View style={tw`space-y-2`}>
            <BusinessResultRow
              label="Harga Jual yang Dibutuhkan"
              value={`Rp ${formatNumber(businessCalculatorResult.sellingPrice)}`}
              highlight
            />
            <BusinessResultRow
              label="Profit per Unit"
              value={`Rp ${formatNumber(businessCalculatorResult.profitPerUnit)}`}
              color="green"
            />
            <BusinessResultRow
              label="Markup"
              value={`${formatNumber(businessCalculatorResult.markup, 1)}%`}
            />
            <BusinessResultRow
              label="Margin"
              value={`${formatNumber(businessCalculatorResult.margin, 1)}%`}
            />
          </View>
        );

      case "bep":
        return (
          <View style={tw`space-y-2`}>
            <BusinessResultRow
              label="Break Even Point (Unit)"
              value={`${formatNumber(businessCalculatorResult.bepUnits)} Unit`}
              highlight
            />
            <BusinessResultRow
              label="BEP Revenue"
              value={`Rp ${formatNumber(businessCalculatorResult.bepRevenue)}`}
            />
            <BusinessResultRow
              label="Total Cost di BEP"
              value={`Rp ${formatNumber(businessCalculatorResult.totalCostAtBEP)}`}
            />
            <BusinessResultRow
              label="Contribution Margin per Unit"
              value={`Rp ${formatNumber(businessCalculatorResult.contributionMargin)}`}
            />
          </View>
        );

      case "target":
        return (
          <View style={tw`space-y-2`}>
            <BusinessResultRow
              label="Unit yang Harus Dijual"
              value={`${formatNumber(businessCalculatorResult.requiredUnits)} Unit`}
              highlight
            />
            <BusinessResultRow
              label="Total Revenue"
              value={`Rp ${formatNumber(businessCalculatorResult.totalRevenue)}`}
            />
            <BusinessResultRow
              label="Total Cost"
              value={`Rp ${formatNumber(businessCalculatorResult.totalCost)}`}
            />
            <BusinessResultRow
              label="Actual Profit"
              value={`Rp ${formatNumber(businessCalculatorResult.actualProfit)}`}
              color="green"
              highlight
            />
            <BusinessResultRow
              label="Contribution Margin per Unit"
              value={`Rp ${formatNumber(businessCalculatorResult.contributionMargin)}`}
            />
          </View>
        );

      case "simulation":
        return (
          <View style={tw`space-y-2`}>
            <BusinessResultRow
              label="Prediksi Penjualan Baru"
              value={`${formatNumber(businessCalculatorResult.newSales)} Unit`}
            />
            <BusinessResultRow
              label="Perubahan Penjualan"
              value={`${businessCalculatorResult.salesChangePercent > 0 ? "+" : ""}${formatNumber(businessCalculatorResult.salesChangePercent, 1)}%`}
              color={
                businessCalculatorResult.salesChangePercent > 0
                  ? "green"
                  : "pink"
              }
            />
            <BusinessResultRow
              label="Perubahan Revenue"
              value={`${businessCalculatorResult.revenueChange > 0 ? "+" : ""}${formatNumber(businessCalculatorResult.revenueChange, 1)}%`}
              color={
                businessCalculatorResult.revenueChange > 0 ? "green" : "pink"
              }
            />
            <BusinessResultRow
              label="Perubahan Profit"
              value={`${businessCalculatorResult.profitChange > 0 ? "+" : ""}${formatNumber(businessCalculatorResult.profitChange, 1)}%`}
              color={
                businessCalculatorResult.profitChange > 0 ? "green" : "pink"
              }
              highlight
            />
            <BusinessResultRow
              label="Perubahan Margin"
              value={`${businessCalculatorResult.marginChange > 0 ? "+" : ""}${formatNumber(businessCalculatorResult.marginChange, 1)}%`}
              color={
                businessCalculatorResult.marginChange > 0 ? "green" : "pink"
              }
            />
          </View>
        );

      default:
        return null;
    }
  };

  const BusinessResultRow = ({
    label,
    value,
    color = "default",
    highlight = false,
  }: any) => (
    <View
      style={tw`flex-row justify-between items-center py-3 border-b border-gray-100`}
    >
      <Text style={tw`text-gray-600`}>{label}</Text>
      <Text
        style={[
          tw`font-medium`,
          highlight ? tw`text-lg` : tw`text-base`,
          color === "green"
            ? tw`text-rachel-green`
            : color === "pink"
              ? tw`text-rachel-pink`
              : color === "purple"
                ? tw`text-rachel-purple`
                : tw`text-gray-900`,
        ]}
      >
        {value}
      </Text>
    </View>
  );

  const renderBusinessCalculatorButton = () => (
    <TouchableOpacity
      onPress={() => setBusinessCalculatorVisible(true)}
      style={tw`flex-row items-center p-4 bg-white border border-gray-200 rounded-xl mb-4`}
    >
      <View
        style={tw`w-10 h-10 rounded-full bg-rachel-peach/20 items-center justify-center mr-3`}
      >
        <Icon name="calculator-variant" size={20} color="#FF9E7D" />
      </View>
      <View style={tw`flex-1`}>
        <Text style={tw`font-medium text-gray-900`}>
          Kalkulator Bisnis Lanjutan
        </Text>
        <Text style={tw`text-gray-500 text-sm mt-1`}>
          Margin, Markup, BEP, Target Profit, Price Simulation
        </Text>
      </View>
      <Icon name="chevron-right" size={20} color="#9CA3AF" />
    </TouchableOpacity>
  );

  const renderExamples = () => (
    <Card style={tw`bg-white border border-gray-200 rounded-xl mb-4`}>
      <Card.Content style={tw`p-4`}>
        <Text style={tw`text-lg font-semibold text-gray-900 mb-3`}>
          Contoh Penggunaan
        </Text>

        <View style={tw`space-y-3`}>
          <View style={tw`p-3 bg-gray-50 rounded-lg`}>
            <Text style={tw`font-medium text-gray-700 mb-1`}>
              💰 Modal → Unit
            </Text>
            <Text style={tw`text-gray-600 text-sm`}>
              Modal: <Text style={tw`font-bold`}>Rp 500.000</Text>
              {"\n"}Harga: <Text style={tw`font-bold`}>Rp 10.000</Text> (Margin:
              50%)
              {"\n"}Hasil: Dapat <Text style={tw`font-bold`}>100 unit</Text>
              {"\n"}Profit:{" "}
              <Text style={tw`font-bold text-rachel-green`}>Rp 250.000</Text>
            </Text>
          </View>

          <View style={tw`p-3 bg-gray-50 rounded-lg`}>
            <Text style={tw`font-medium text-gray-700 mb-1`}>
              🏷️ Harga → Modal
            </Text>
            <Text style={tw`text-gray-600 text-sm`}>
              Harga: <Text style={tw`font-bold`}>Rp 15.000</Text> (Margin: 50%)
              {"\n"}Hasil: Modal maksimal{" "}
              <Text style={tw`font-bold`}>Rp 7.500/unit</Text>
            </Text>
          </View>

          <View style={tw`p-3 bg-gray-50 rounded-lg`}>
            <Text style={tw`font-medium text-gray-700 mb-1`}>
              📦 Analisis Produk
            </Text>
            <Text style={tw`text-gray-600 text-sm`}>
              Unit: <Text style={tw`font-bold`}>100 unit</Text>
              {"\n"}Modal: <Text style={tw`font-bold`}>Rp 500.000</Text>
              {"\n"}Harga: <Text style={tw`font-bold`}>Rp 10.000</Text>
              {"\n"}Hasil: Profit{" "}
              <Text style={tw`font-bold text-rachel-green`}>Rp 5.000/unit</Text>
              {"\n"}Total:{" "}
              <Text style={tw`font-bold text-rachel-green`}>Rp 500.000</Text>
            </Text>
          </View>

          <View style={tw`p-3 bg-gray-50 rounded-lg`}>
            <Text style={tw`font-medium text-gray-700 mb-1`}>
              🎯 Generate Harga (FITUR BARU)
            </Text>
            <Text style={tw`text-gray-600 text-sm`}>
              Unit: <Text style={tw`font-bold`}>100 unit</Text>
              {"\n"}Modal: <Text style={tw`font-bold`}>Rp 500.000</Text>
              {"\n"}Target Margin: <Text style={tw`font-bold`}>50%</Text>
              {"\n"}Hasil: Harga jual{" "}
              <Text style={tw`font-bold`}>Rp 10.000/unit</Text>
              {"\n"}Profit:{" "}
              <Text style={tw`font-bold text-rachel-green`}>Rp 500.000</Text>
            </Text>
          </View>
        </View>
      </Card.Content>
    </Card>
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={tw`flex-1 bg-gray-50`}
    >
      {renderHeader()}

      <ScrollView
        style={tw`flex-1 px-4 pt-4`}
        showsVerticalScrollIndicator={false}
      >
        {renderModeSelector()}
        {renderQuickCalculator()}
        {renderQuickCalculatorResult()}
        {renderBusinessCalculatorButton()}
        {!result && renderExamples()}
      </ScrollView>

      {renderBusinessCalculatorModal()}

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
