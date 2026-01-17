import React, { useState } from "react";
import { View, Text, Modal, ScrollView } from "react-native";
import {
  TextInput,
  Button,
  SegmentedButtons,
  Card,
  HelperText,
} from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

import { tw } from "../utils/twConfig";
import { businessCalculations } from "../utils/businessCalculations";

interface CalculatorModalProps {
  visible: boolean;
  onClose: () => void;
  initialType?: "margin" | "markup" | "bep" | "target" | "simulation";
}

export default function CalculatorModal({
  visible,
  onClose,
  initialType = "margin",
}: CalculatorModalProps) {
  const [calculatorType, setCalculatorType] = useState(initialType);
  const [inputs, setInputs] = useState({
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

  const [results, setResults] = useState<any>(null);

  const handleCalculate = () => {
    const cost = parseFloat(inputs.cost) || 0;
    const sellingPrice = parseFloat(inputs.sellingPrice) || 0;

    switch (calculatorType) {
      case "margin":
        const targetMargin = parseFloat(inputs.targetMargin) || 0;
        if (targetMargin > 0 && cost > 0) {
          const requiredPrice = cost / (1 - targetMargin / 100);
          setResults({
            requiredPrice,
            markup: businessCalculations.calculateMarkup(cost, requiredPrice),
            profitPerUnit: requiredPrice - cost,
          });
        }
        break;

      case "markup":
        const targetMarkup = parseFloat(inputs.targetMarkup) || 0;
        if (targetMarkup > 0 && cost > 0) {
          const requiredPrice = cost * (1 + targetMarkup / 100);
          setResults({
            requiredPrice,
            margin: businessCalculations.calculateMargin(cost, requiredPrice),
            profitPerUnit: requiredPrice - cost,
          });
        }
        break;

      case "bep":
        const fixedCost = parseFloat(inputs.fixedCost) || 0;
        const variableCost = parseFloat(inputs.variableCost) || 0;
        if (fixedCost > 0 && sellingPrice > 0) {
          const bep = businessCalculations.calculateBEP(
            fixedCost,
            sellingPrice,
            variableCost,
          );
          setResults({
            bep,
            totalRevenueAtBEP: bep * sellingPrice,
            totalCostAtBEP: fixedCost + bep * variableCost,
          });
        }
        break;

      case "target":
        const fixedCostTarget = parseFloat(inputs.fixedCost) || 0;
        const variableCostTarget = parseFloat(inputs.variableCost) || 0;
        const targetProfit = parseFloat(inputs.targetProfit) || 0;
        if (fixedCostTarget > 0 && sellingPrice > 0) {
          const requiredSales = businessCalculations.calculateRequiredSales(
            fixedCostTarget,
            variableCostTarget,
            sellingPrice,
            targetProfit,
          );
          setResults({
            requiredSales,
            totalRevenue: requiredSales * sellingPrice,
            totalCost: fixedCostTarget + requiredSales * variableCostTarget,
            totalProfit: targetProfit,
          });
        }
        break;

      case "simulation":
        const currentPrice = sellingPrice;
        const newPrice = parseFloat(inputs.newPrice) || 0;
        const currentSales = parseFloat(inputs.currentSales) || 0;
        const priceElasticity = parseFloat(inputs.priceElasticity) || 1.5;

        if (currentPrice > 0 && newPrice > 0 && currentSales > 0) {
          const simulation = businessCalculations.simulatePriceChange(
            currentPrice,
            newPrice,
            currentSales,
            priceElasticity,
          );
          setResults(simulation);
        }
        break;
    }
  };

  const renderInputs = () => {
    switch (calculatorType) {
      case "margin":
        return (
          <>
            <TextInput
              label="Modal per Unit (Rp)"
              value={inputs.cost}
              onChangeText={(text) => setInputs({ ...inputs, cost: text })}
              style={tw`mb-4`}
              keyboardType="numeric"
              left={<TextInput.Affix text="Rp" />}
            />
            <TextInput
              label="Target Margin (%)"
              value={inputs.targetMargin}
              onChangeText={(text) =>
                setInputs({ ...inputs, targetMargin: text })
              }
              style={tw`mb-4`}
              keyboardType="numeric"
              left={<TextInput.Affix text="%" />}
            />
          </>
        );

      case "markup":
        return (
          <>
            <TextInput
              label="Modal per Unit (Rp)"
              value={inputs.cost}
              onChangeText={(text) => setInputs({ ...inputs, cost: text })}
              style={tw`mb-4`}
              keyboardType="numeric"
              left={<TextInput.Affix text="Rp" />}
            />
            <TextInput
              label="Target Markup (%)"
              value={inputs.targetMarkup}
              onChangeText={(text) =>
                setInputs({ ...inputs, targetMarkup: text })
              }
              style={tw`mb-4`}
              keyboardType="numeric"
              left={<TextInput.Affix text="%" />}
            />
          </>
        );

      case "bep":
        return (
          <>
            <TextInput
              label="Biaya Tetap (Rp)"
              value={inputs.fixedCost}
              onChangeText={(text) => setInputs({ ...inputs, fixedCost: text })}
              style={tw`mb-2`}
              keyboardType="numeric"
              left={<TextInput.Affix text="Rp" />}
            />
            <HelperText type="info" style={tw`mb-4`}>
              Contoh: sewa, gaji, utilities
            </HelperText>

            <TextInput
              label="Harga Jual per Unit (Rp)"
              value={inputs.sellingPrice}
              onChangeText={(text) =>
                setInputs({ ...inputs, sellingPrice: text })
              }
              style={tw`mb-4`}
              keyboardType="numeric"
              left={<TextInput.Affix text="Rp" />}
            />

            <TextInput
              label="Biaya Variabel per Unit (Rp)"
              value={inputs.variableCost}
              onChangeText={(text) =>
                setInputs({ ...inputs, variableCost: text })
              }
              style={tw`mb-2`}
              keyboardType="numeric"
              left={<TextInput.Affix text="Rp" />}
            />
            <HelperText type="info" style={tw`mb-4`}>
              Contoh: bahan baku, packaging
            </HelperText>
          </>
        );

      case "target":
        return (
          <>
            <TextInput
              label="Biaya Tetap (Rp)"
              value={inputs.fixedCost}
              onChangeText={(text) => setInputs({ ...inputs, fixedCost: text })}
              style={tw`mb-4`}
              keyboardType="numeric"
              left={<TextInput.Affix text="Rp" />}
            />
            <TextInput
              label="Biaya Variabel per Unit (Rp)"
              value={inputs.variableCost}
              onChangeText={(text) =>
                setInputs({ ...inputs, variableCost: text })
              }
              style={tw`mb-4`}
              keyboardType="numeric"
              left={<TextInput.Affix text="Rp" />}
            />
            <TextInput
              label="Harga Jual per Unit (Rp)"
              value={inputs.sellingPrice}
              onChangeText={(text) =>
                setInputs({ ...inputs, sellingPrice: text })
              }
              style={tw`mb-4`}
              keyboardType="numeric"
              left={<TextInput.Affix text="Rp" />}
            />
            <TextInput
              label="Target Profit (Rp)"
              value={inputs.targetProfit}
              onChangeText={(text) =>
                setInputs({ ...inputs, targetProfit: text })
              }
              style={tw`mb-4`}
              keyboardType="numeric"
              left={<TextInput.Affix text="Rp" />}
            />
          </>
        );

      case "simulation":
        return (
          <>
            <TextInput
              label="Harga Sekarang (Rp)"
              value={inputs.sellingPrice}
              onChangeText={(text) =>
                setInputs({ ...inputs, sellingPrice: text })
              }
              style={tw`mb-4`}
              keyboardType="numeric"
              left={<TextInput.Affix text="Rp" />}
            />
            <TextInput
              label="Harga Baru (Rp)"
              value={inputs.newPrice}
              onChangeText={(text) => setInputs({ ...inputs, newPrice: text })}
              style={tw`mb-4`}
              keyboardType="numeric"
              left={<TextInput.Affix text="Rp" />}
            />
            <TextInput
              label="Penjualan Sekarang (unit)"
              value={inputs.currentSales}
              onChangeText={(text) =>
                setInputs({ ...inputs, currentSales: text })
              }
              style={tw`mb-2`}
              keyboardType="numeric"
              left={<TextInput.Affix text="Unit" />}
            />
            <HelperText type="info" style={tw`mb-4`}>
              1.0 = elastis normal (rekomendasi 1.2-1.8)
            </HelperText>

            <TextInput
              label="Price Elasticity"
              value={inputs.priceElasticity}
              onChangeText={(text) =>
                setInputs({ ...inputs, priceElasticity: text })
              }
              style={tw`mb-4`}
              keyboardType="numeric"
            />
          </>
        );
    }
  };

  const renderResults = () => {
    if (!results) return null;

    switch (calculatorType) {
      case "margin":
      case "markup":
        return (
          <Card style={tw`mt-4 bg-rachel-green/10`}>
            <Card.Content>
              <Text style={tw`font-bold text-lg mb-2 text-rachel-green`}>
                Hasil Perhitungan
              </Text>
              <View style={tw`mb-2`}>
                <Text style={tw`font-bold`}>Harga Jual yang Dibutuhkan:</Text>
                <Text style={tw`text-xl font-bold text-rachel-purple`}>
                  Rp {results.requiredPrice?.toLocaleString("id-ID")}
                </Text>
              </View>
              <View style={tw`flex-row justify-between mb-1`}>
                <Text>Markup:</Text>
                <Text style={tw`font-bold`}>{results.markup?.toFixed(1)}%</Text>
              </View>
              <View style={tw`flex-row justify-between mb-1`}>
                <Text>Margin:</Text>
                <Text style={tw`font-bold`}>{results.margin?.toFixed(1)}%</Text>
              </View>
              <View style={tw`flex-row justify-between`}>
                <Text>Profit per Unit:</Text>
                <Text style={tw`font-bold text-rachel-green`}>
                  Rp {results.profitPerUnit?.toLocaleString("id-ID")}
                </Text>
              </View>
            </Card.Content>
          </Card>
        );

      case "bep":
        return (
          <Card style={tw`mt-4 bg-rachel-blue/10`}>
            <Card.Content>
              <Text style={tw`font-bold text-lg mb-2 text-rachel-blue`}>
                Break Even Analysis
              </Text>
              <View style={tw`mb-2`}>
                <Text style={tw`font-bold`}>Break Even Point (BEP):</Text>
                <Text style={tw`text-xl font-bold text-rachel-purple`}>
                  {results.bep?.toLocaleString("id-ID")} Unit
                </Text>
              </View>
              <View style={tw`mb-1`}>
                <Text>Total Revenue di BEP:</Text>
                <Text style={tw`font-bold`}>
                  Rp {results.totalRevenueAtBEP?.toLocaleString("id-ID")}
                </Text>
              </View>
              <View style={tw`mb-1`}>
                <Text>Total Cost di BEP:</Text>
                <Text style={tw`font-bold`}>
                  Rp {results.totalCostAtBEP?.toLocaleString("id-ID")}
                </Text>
              </View>
              <Text style={tw`text-sm text-gray-500 mt-2`}>
                * Jual di atas {results.bep} unit untuk mulai untung
              </Text>
            </Card.Content>
          </Card>
        );

      case "target":
        return (
          <Card style={tw`mt-4 bg-rachel-orange/10`}>
            <Card.Content>
              <Text style={tw`font-bold text-lg mb-2 text-rachel-orange`}>
                Target Calculator
              </Text>
              <View style={tw`mb-2`}>
                <Text style={tw`font-bold`}>Unit yang Harus Dijual:</Text>
                <Text style={tw`text-xl font-bold text-rachel-purple`}>
                  {results.requiredSales?.toLocaleString("id-ID")} Unit
                </Text>
              </View>
              <View style={tw`mb-1`}>
                <Text>Total Revenue:</Text>
                <Text style={tw`font-bold`}>
                  Rp {results.totalRevenue?.toLocaleString("id-ID")}
                </Text>
              </View>
              <View style={tw`mb-1`}>
                <Text>Total Cost:</Text>
                <Text style={tw`font-bold`}>
                  Rp {results.totalCost?.toLocaleString("id-ID")}
                </Text>
              </View>
              <View style={tw`mb-1`}>
                <Text>Total Profit:</Text>
                <Text style={tw`font-bold text-rachel-green`}>
                  Rp {results.totalProfit?.toLocaleString("id-ID")}
                </Text>
              </View>
            </Card.Content>
          </Card>
        );

      case "simulation":
        return (
          <Card style={tw`mt-4 bg-rachel-peach/10`}>
            <Card.Content>
              <Text style={tw`font-bold text-lg mb-2 text-rachel-peach`}>
                Price Change Simulation
              </Text>
              <View style={tw`mb-2`}>
                <Text style={tw`font-bold`}>Prediksi Penjualan Baru:</Text>
                <Text style={tw`text-xl font-bold`}>
                  {results.newSales?.toLocaleString("id-ID")} Unit
                </Text>
              </View>
              <View style={tw`mb-1`}>
                <Text>Perubahan Revenue:</Text>
                <Text
                  style={tw.style(
                    `font-bold`,
                    (results.revenueChange || 0) > 0
                      ? "text-rachel-green"
                      : "text-rachel-pink",
                  )}
                >
                  {(results.revenueChange || 0) > 0 ? "+" : ""}
                  {results.revenueChange || 0}%
                </Text>
              </View>
              <View style={tw`mb-1`}>
                <Text>Perubahan Profit:</Text>
                <Text
                  style={tw.style(
                    `font-bold`,
                    (results.profitChange || 0) > 0
                      ? "text-rachel-green"
                      : "text-rachel-pink",
                  )}
                >
                  {(results.profitChange || 0) > 0 ? "+" : ""}
                  {results.profitChange || 0}%
                </Text>
              </View>
              <View style={tw`mb-1`}>
                <Text>Perubahan Margin:</Text>
                <Text
                  style={tw.style(
                    `font-bold`,
                    (results.marginChange || 0) > 0
                      ? "text-rachel-green"
                      : "text-rachel-pink",
                  )}
                >
                  {(results.marginChange || 0) > 0 ? "+" : ""}
                  {results.marginChange || 0}%
                </Text>
              </View>
            </Card.Content>
          </Card>
        );
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={tw`flex-1 bg-white`}>
        {/* Header */}
        <View style={tw`p-4 border-b border-gray-200`}>
          <View style={tw`flex-row justify-between items-center`}>
            <Text style={tw`text-xl font-bold text-rachel-purple`}>
              Business Calculator
            </Text>
            <Button onPress={onClose} textColor="#7B61FF">
              Tutup
            </Button>
          </View>
        </View>

        <ScrollView style={tw`flex-1 p-4`}>
          {/* Calculator Type Selector */}
          <SegmentedButtons
            value={calculatorType}
            onValueChange={setCalculatorType}
            buttons={[
              { value: "margin", label: "Margin" },
              { value: "markup", label: "Markup" },
              { value: "bep", label: "BEP" },
              { value: "target", label: "Target" },
              { value: "simulation", label: "Simulation" },
            ]}
            style={tw`mb-6`}
          />

          {/* Inputs */}
          {renderInputs()}

          {/* Calculate Button */}
          <Button
            mode="contained"
            onPress={handleCalculate}
            style={tw`mt-4`}
            buttonColor="#7B61FF"
          >
            Hitung
          </Button>

          {/* Results */}
          {renderResults()}

          {/* Explanation */}
          <Card style={tw`mt-6`}>
            <Card.Content>
              <Text style={tw`font-bold mb-2`}>
                {calculatorType === "margin" && "Apa itu Margin?"}
                {calculatorType === "markup" && "Apa itu Markup?"}
                {calculatorType === "bep" && "Apa itu BEP?"}
                {calculatorType === "target" && "Target Calculator"}
                {calculatorType === "simulation" && "Price Simulation"}
              </Text>
              <Text style={tw`text-gray-600`}>
                {calculatorType === "margin" &&
                  "Margin adalah persentase keuntungan dari harga jual. Margin 50% berarti 50% dari harga jual adalah keuntungan bersih."}
                {calculatorType === "markup" &&
                  "Markup adalah persentase keuntungan dari modal. Markup 100% berarti harga jual dua kali modal."}
                {calculatorType === "bep" &&
                  "Break Even Point (BEP) adalah jumlah penjualan minimal agar bisnis tidak rugi. Di atas BEP, bisnis mulai untung."}
                {calculatorType === "target" &&
                  "Menghitung berapa unit yang harus dijual untuk mencapai target profit tertentu. Penting untuk goal setting."}
                {calculatorType === "simulation" &&
                  "Simulasi efek perubahan harga terhadap penjualan, revenue, dan profit. Menggunakan konsep price elasticity."}
              </Text>
            </Card.Content>
          </Card>
        </ScrollView>
      </View>
    </Modal>
  );
}
