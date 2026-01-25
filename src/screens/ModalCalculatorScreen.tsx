import React, { useState } from "react";
import {
  View,
  ScrollView,
  Text,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
} from "react-native";
import { TextInput, Snackbar } from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";

import { tw } from "../utils/twConfig";
import { shadowStyles } from "../utils/twConfig";
import { businessCalculations } from "../utils/businessCalculations";

export default function ModalCalculatorScreen({ navigation }: any) {
  // === STATE ===
  const [mode, setMode] = useState<
    "modal-to-unit" | "harga-to-modal" | "cek-untung" | "analisis"
  >("modal-to-unit");

  const [modalToUnitMode, setModalToUnitMode] = useState<
    "unit-didapat" | "modal-dibutuhkan"
  >("unit-didapat");

  const [inputs, setInputs] = useState({
    modalTotal: "",
    modalPerUnit: "",
    hargaJual: "",
    unit: "1",
  });

  const [targetUntung, setTargetUntung] = useState("50");
  const [caraHitung, setCaraHitung] = useState<"dari-modal" | "dari-harga">(
    "dari-modal",
  );
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [snackbar, setSnackbar] = useState({ visible: false, message: "" });

  // === FUNGSI BANTU ===
  const formatAngka = (angka: number): string => {
    if (isNaN(angka) || !isFinite(angka) || Math.abs(angka) === Infinity) {
      return "0";
    }
    return Math.round(angka).toLocaleString("id-ID");
  };

  const parseAngka = (text: string): number => {
    if (!text) return 0;
    const clean = text.replace(/\./g, "");
    return parseFloat(clean) || 0;
  };

  const formatInput = (text: string): string => {
    const numeric = text.replace(/[^0-9]/g, "");
    if (!numeric) return "";
    return parseInt(numeric).toLocaleString("id-ID");
  };

  // Validasi input
  const validateInputs = (): boolean => {
    const modalTotal = parseAngka(inputs.modalTotal);
    const modalPerUnit = parseAngka(inputs.modalPerUnit);
    const hargaJual = parseAngka(inputs.hargaJual);
    const unit = parseInt(inputs.unit) || 1;

    if (mode === "modal-to-unit" && modalToUnitMode === "unit-didapat") {
      if (modalTotal <= 0) {
        showSnackbar("Modal total harus lebih dari 0");
        return false;
      }
      if (hargaJual <= 0) {
        showSnackbar("Harga jual harus lebih dari 0");
        return false;
      }
    } else if (
      mode === "modal-to-unit" &&
      modalToUnitMode === "modal-dibutuhkan"
    ) {
      if (unit <= 0) {
        showSnackbar("Jumlah unit harus lebih dari 0");
        return false;
      }
      if (hargaJual <= 0) {
        showSnackbar("Harga jual harus lebih dari 0");
        return false;
      }
    } else if (mode === "harga-to-modal") {
      if (hargaJual <= 0) {
        showSnackbar("Harga jual harus lebih dari 0");
        return false;
      }
    } else if (mode === "cek-untung") {
      if (!modalTotal && !modalPerUnit) {
        showSnackbar("Isi modal total atau modal per unit");
        return false;
      }
      if (hargaJual <= 0) {
        showSnackbar("Harga jual harus lebih dari 0");
        return false;
      }
      if (unit <= 0) {
        showSnackbar("Unit harus lebih dari 0");
        return false;
      }
    } else if (mode === "analisis") {
      if (!modalTotal && !modalPerUnit) {
        showSnackbar("Isi modal total atau modal per unit");
        return false;
      }
      if (unit <= 0) {
        showSnackbar("Unit harus lebih dari 0");
        return false;
      }
    }

    // Validasi persentase
    const targetPersen = parseFloat(targetUntung);
    if (mode !== "cek-untung") {
      if (caraHitung === "dari-harga" && targetPersen >= 100) {
        showSnackbar("Target margin tidak boleh 100% atau lebih");
        return false;
      }
      if (isNaN(targetPersen) || targetPersen < 0) {
        showSnackbar("Target persentase tidak valid");
        return false;
      }
    }

    return true;
  };

  // === FUNGSI UTAMA ===
  const hitung = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (!validateInputs()) {
      return;
    }

    const validation = businessCalculations.validateCalculatorInputs(
      mode,
      inputs,
      modalToUnitMode,
    );

    if (!validation.isValid) {
      showSnackbar(validation.message || "Input tidak valid");
      return;
    }

    setLoading(true);

    try {
      await new Promise((resolve) => setTimeout(resolve, 200));

      const modalTotal = parseAngka(inputs.modalTotal);
      const modalPerUnit = parseAngka(inputs.modalPerUnit);
      const hargaJual = parseAngka(inputs.hargaJual);
      const unit = parseInt(inputs.unit) || 1;
      const targetPersen = parseFloat(targetUntung);

      if (mode === "modal-to-unit") {
        const resultCalc = businessCalculations.calculateModalToUnit(
          modalTotal,
          hargaJual,
          targetPersen,
          caraHitung,
          modalToUnitMode,
          modalToUnitMode === "modal-dibutuhkan" ? unit : undefined,
        );

        if (
          resultCalc.modalPerUnit <= 0 &&
          caraHitung === "dari-harga" &&
          targetPersen >= 100
        ) {
          showSnackbar("Target margin terlalu tinggi, coba kurangi");
          setLoading(false);
          return;
        }

        setResult({
          type: "modal-to-unit",
          mode: modalToUnitMode,
          ...resultCalc,
          targetPersen: targetUntung,
          caraHitung,
        });
      } else if (mode === "harga-to-modal") {
        const resultCalc = businessCalculations.calculateHargaToModal(
          hargaJual,
          targetPersen,
          caraHitung,
          modalTotal > 0 ? modalTotal : undefined,
        );

        setResult({
          type: "harga-to-modal",
          ...resultCalc,
          targetPersen: targetUntung,
          caraHitung,
        });
      } else if (mode === "cek-untung") {
        const modalInput = {
          total: modalTotal > 0 ? modalTotal : undefined,
          perUnit: modalPerUnit > 0 ? modalPerUnit : undefined,
        };

        const resultCalc = businessCalculations.calculateCekUntung(
          modalInput,
          hargaJual,
          unit,
        );

        setResult({
          type: "cek-untung",
          ...resultCalc,
        });
      } else if (mode === "analisis") {
        const modalInput = {
          total: modalTotal > 0 ? modalTotal : undefined,
          perUnit: modalPerUnit > 0 ? modalPerUnit : undefined,
        };

        const resultCalc = businessCalculations.calculateAnalisisHarga(
          modalInput,
          unit,
          targetPersen,
          caraHitung,
        );

        setResult({
          type: "analisis",
          ...resultCalc,
          targetPersen: targetUntung,
          caraHitung,
          unit,
        });
      }
    } catch (error) {
      console.error("Error dalam perhitungan:", error);
      showSnackbar("Terjadi kesalahan dalam perhitungan");
    } finally {
      setLoading(false);
    }
  };

  const showSnackbar = (message: string) => {
    setSnackbar({ visible: true, message });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  };

  const reset = () => {
    setInputs({
      modalTotal: "",
      modalPerUnit: "",
      hargaJual: "",
      unit: "1",
    });
    setResult(null);
  };

  const handleModalInput = (type: "total" | "perUnit", value: string) => {
    if (type === "total") {
      setInputs({
        ...inputs,
        modalTotal: formatInput(value),
        modalPerUnit: "",
      });
    } else {
      setInputs({
        ...inputs,
        modalPerUnit: formatInput(value),
        modalTotal: "",
      });
    }
  };

  // === KOMPONEN UI dengan TWRN ===
  const renderModeTabs = () => (
    <View style={tw`px-5 mt-4 mb-2`}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={tw`pb-1`}
      >
        <View style={tw`flex-row gap-4`}>
          {[
            {
              id: "modal-to-unit",
              icon: "cash",
              label: "Modal → Unit",
            },
            {
              id: "harga-to-modal",
              icon: "tag",
              label: "Harga → Modal",
            },
            {
              id: "cek-untung",
              icon: "chart-line",
              label: "Cek Untung",
            },
            {
              id: "analisis",
              icon: "calculator",
              label: "Cari Harga",
            },
          ].map((tab) => {
            const isActive = mode === tab.id;

            return (
              <TouchableOpacity
                key={tab.id}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setMode(tab.id as any);
                  reset();
                }}
                style={tw`items-center pb-2`}
              >
                <View style={tw`flex-row items-center mb-1.5`}>
                  <Icon
                    name={tab.icon}
                    size={16}
                    color={
                      isActive ? tw.color("primary-600") : tw.color("gray-500")
                    }
                    style={tw`mr-2`}
                  />
                  <Text
                    style={[
                      tw`text-sm font-semibold`,
                      isActive ? tw`text-primary-600` : tw`text-gray-600`,
                    ]}
                  >
                    {tab.label}
                  </Text>
                </View>

                {/* Underline indicator */}
                {isActive && (
                  <View style={tw`w-full h-1 bg-primary-500 rounded-full`} />
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );

  const renderModalToUnitModeSelector = () => (
    <View style={tw` mb-5`}>
      <Text style={tw`text-sm font-semibold text-gray-700 mb-3`}>
        Pilihan Hitung:
      </Text>
      <View style={tw`flex-row gap-3`}>
        <TouchableOpacity
          onPress={() => setModalToUnitMode("unit-didapat")}
          style={[
            tw`flex-1 p-4 rounded-2xl border`,
            modalToUnitMode === "unit-didapat"
              ? tw`bg-primary-50 border-primary-300`
              : tw`bg-white border-gray-200`,
          ]}
        >
          <Text
            style={[
              tw`text-sm font-semibold mb-1`,
              modalToUnitMode === "unit-didapat"
                ? tw`text-primary-700`
                : tw`text-gray-600`,
            ]}
          >
            Unit dari Modal
          </Text>
          <Text style={tw`text-xs text-gray-500`}>
            "Modal 500rb → Berapa unit?"
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setModalToUnitMode("modal-dibutuhkan")}
          style={[
            tw`flex-1 p-4 rounded-2xl border`,
            modalToUnitMode === "modal-dibutuhkan"
              ? tw`bg-primary-50 border-primary-300`
              : tw`bg-white border-gray-200`,
          ]}
        >
          <Text
            style={[
              tw`text-sm font-semibold mb-1`,
              modalToUnitMode === "modal-dibutuhkan"
                ? tw`text-primary-700`
                : tw`text-gray-600`,
            ]}
          >
            Modal dari Unit
          </Text>
          <Text style={tw`text-xs text-gray-500`}>
            "Mau 100 unit → Butuh modal?"
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderCaraHitung = () => (
    <View style={tw` mb-5`}>
      <Text style={tw`text-sm font-semibold text-gray-700 mb-3`}>
        Cara Hitung Untung:
      </Text>
      <View style={tw`flex-row gap-3`}>
        <TouchableOpacity
          onPress={() => setCaraHitung("dari-modal")}
          style={[
            tw`flex-1 p-4 rounded-2xl border`,
            caraHitung === "dari-modal"
              ? tw`bg-blue-50 border-blue-300`
              : tw`bg-white border-gray-200`,
          ]}
        >
          <Text
            style={[
              tw`text-sm font-semibold mb-1`,
              caraHitung === "dari-modal"
                ? tw`text-blue-700`
                : tw`text-gray-600`,
            ]}
          >
            Dari Modal
          </Text>
          <Text style={tw`text-xs text-gray-500`}>Modal 10k → 50% → 15k</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setCaraHitung("dari-harga")}
          style={[
            tw`flex-1 p-4 rounded-2xl border`,
            caraHitung === "dari-harga"
              ? tw`bg-blue-50 border-blue-300`
              : tw`bg-white border-gray-200`,
          ]}
        >
          <Text
            style={[
              tw`text-sm font-semibold mb-1`,
              caraHitung === "dari-harga"
                ? tw`text-blue-700`
                : tw`text-gray-600`,
            ]}
          >
            Dari Harga
          </Text>
          <Text style={tw`text-xs text-gray-500`}>Harga 15k → 33% → 10k</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderPersenUntung = () => {
    const maxPersen = caraHitung === "dari-modal" ? 1000 : 99.99;
    const quickOptions =
      caraHitung === "dari-modal" ? [30, 50, 100] : [10, 20, 33];

    return (
      <View style={tw` mb-5`}>
        <Text style={tw`text-sm font-semibold text-gray-700 mb-3`}>
          Target Untung (%):
        </Text>
        <View style={tw`flex-row gap-2 mb-2`}>
          {quickOptions.map((persen) => (
            <TouchableOpacity
              key={persen}
              onPress={() => setTargetUntung(persen.toString())}
              style={[
                tw`flex-1 py-2.5 rounded-xl`,
                targetUntung === persen.toString()
                  ? tw`bg-primary-500`
                  : tw`bg-gray-100`,
              ]}
            >
              <Text
                style={[
                  tw`text-sm font-semibold text-center`,
                  targetUntung === persen.toString()
                    ? tw`text-white`
                    : tw`text-gray-600`,
                ]}
              >
                {persen}%
              </Text>
            </TouchableOpacity>
          ))}
          <View style={tw`w-20`}>
            <TextInput
              value={targetUntung}
              onChangeText={(text) => {
                const clean = text.replace(/[^0-9.]/g, "");
                const num = parseFloat(clean);
                if (
                  clean === "" ||
                  (!isNaN(num) && num >= 0 && num <= maxPersen)
                ) {
                  setTargetUntung(clean);
                }
              }}
              placeholder="%"
              keyboardType="numeric"
              style={tw`bg-gray-100 rounded-xl px-3 py-2 text-center text-sm`}
              underlineColorAndroid="transparent"
              onBlur={() => {
                if (!targetUntung) {
                  setTargetUntung("50");
                }
              }}
            />
          </View>
        </View>
        <Text style={tw`text-xs text-gray-500`}>
          Maks: {maxPersen}%{" "}
          {caraHitung === "dari-harga" ? "(margin)" : "(markup)"}
        </Text>
      </View>
    );
  };

  const renderInput = (
    label: string,
    value: string,
    onChange: (text: string) => void,
    prefix: string,
    placeholder: string,
    helper?: string,
  ) => (
    <View style={tw`mb-4`}>
      <Text style={tw`text-sm font-semibold text-gray-700 mb-2`}>{label}</Text>
      <View
        style={[
          tw`flex-row items-center bg-white rounded-xl border border-gray-200`,
          shadowStyles.soft,
        ]}
      >
        <Text style={tw`text-gray-600 ml-4 font-medium`}>{prefix}</Text>
        <TextInput
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          keyboardType="numeric"
          style={tw`flex-1 bg-transparent text-base`}
          underlineColorAndroid="transparent"
          activeUnderlineColor="transparent"
        />
      </View>
      {helper && <Text style={tw`text-xs text-gray-500 mt-1`}>{helper}</Text>}
    </View>
  );

  const renderForm = () => (
    <View style={tw`px-5`}>
      {/* MODAL → UNIT */}
      {mode === "modal-to-unit" && (
        <>
          {renderModalToUnitModeSelector()}

          {modalToUnitMode === "unit-didapat" ? (
            <>
              {renderInput(
                "Modal Total",
                inputs.modalTotal,
                (text) =>
                  setInputs({ ...inputs, modalTotal: formatInput(text) }),
                "Rp",
                "0",
                "Uang yang siap diinvestasikan",
              )}
              {renderInput(
                "Harga Jual",
                inputs.hargaJual,
                (text) =>
                  setInputs({ ...inputs, hargaJual: formatInput(text) }),
                "Rp",
                "0",
                "Harga per unit",
              )}
            </>
          ) : (
            <>
              {renderInput(
                "Jumlah Unit",
                inputs.unit,
                (text) =>
                  setInputs({ ...inputs, unit: text.replace(/[^0-9]/g, "") }),
                "#",
                "0",
                "Unit yang ingin diproduksi",
              )}
              {renderInput(
                "Harga Jual",
                inputs.hargaJual,
                (text) =>
                  setInputs({ ...inputs, hargaJual: formatInput(text) }),
                "Rp",
                "0",
                "Harga per unit",
              )}
            </>
          )}
        </>
      )}

      {/* HARGA → MODAL */}
      {mode === "harga-to-modal" && (
        <>
          {renderInput(
            "Harga Jual",
            inputs.hargaJual,
            (text) => setInputs({ ...inputs, hargaJual: formatInput(text) }),
            "Rp",
            "0",
            "Harga produk di pasar",
          )}
          {renderInput(
            "Modal Tersedia",
            inputs.modalTotal,
            (text) => setInputs({ ...inputs, modalTotal: formatInput(text) }),
            "Rp",
            "0",
            "Opsional",
          )}
        </>
      )}

      {/* CEK UNTUNG */}
      {mode === "cek-untung" && (
        <>
          <View style={tw`mb-4`}>
            <Text style={tw`text-sm font-semibold text-gray-700 mb-2`}>
              Input Modal (Pilih Salah Satu):
            </Text>
            <View style={tw`flex-row gap-3`}>
              <View style={tw`flex-1`}>
                {renderInput(
                  "Modal Total",
                  inputs.modalTotal,
                  (text) => handleModalInput("total", text),
                  "Rp",
                  "0",
                  "",
                )}
              </View>
              <View style={tw`flex-1`}>
                {renderInput(
                  "Modal per Unit",
                  inputs.modalPerUnit,
                  (text) => handleModalInput("perUnit", text),
                  "Rp",
                  "0",
                  "",
                )}
              </View>
            </View>
          </View>
          {renderInput(
            "Harga Jual",
            inputs.hargaJual,
            (text) => setInputs({ ...inputs, hargaJual: formatInput(text) }),
            "Rp",
            "0",
            "Harga jual saat ini",
          )}
          {renderInput(
            "Unit Terjual",
            inputs.unit,
            (text) =>
              setInputs({ ...inputs, unit: text.replace(/[^0-9]/g, "") }),
            "#",
            "0",
            "Jumlah yang terjual",
          )}
        </>
      )}

      {/* ANALISIS */}
      {mode === "analisis" && (
        <>
          <View style={tw`mb-4`}>
            <Text style={tw`text-sm font-semibold text-gray-700 mb-2`}>
              Input Modal (Pilih Salah Satu):
            </Text>
            <View style={tw`flex-row gap-3`}>
              <View style={tw`flex-1`}>
                {renderInput(
                  "Modal Total",
                  inputs.modalTotal,
                  (text) => handleModalInput("total", text),
                  "Rp",
                  "0",
                  "",
                )}
              </View>
              <View style={tw`flex-1`}>
                {renderInput(
                  "Modal per Unit",
                  inputs.modalPerUnit,
                  (text) => handleModalInput("perUnit", text),
                  "Rp",
                  "0",
                  "",
                )}
              </View>
            </View>
          </View>
          {renderInput(
            "Unit",
            inputs.unit,
            (text) =>
              setInputs({ ...inputs, unit: text.replace(/[^0-9]/g, "") }),
            "#",
            "0",
            "Jumlah yang akan diproduksi",
          )}
        </>
      )}

      {/* PERSEN UNTUNG & CARA HITUNG */}
      {(mode === "modal-to-unit" ||
        mode === "harga-to-modal" ||
        mode === "analisis") && (
        <>
          {renderPersenUntung()}
          {renderCaraHitung()}
        </>
      )}

      {/* TOMBOL HITUNG */}
      <TouchableOpacity
        onPress={hitung}
        disabled={loading}
        style={[
          tw`py-4 rounded-2xl items-center mt-2 mb-6`,
          shadowStyles.medium,
          loading ? tw`bg-primary-300` : tw`bg-primary-500`,
        ]}
      >
        <Text style={tw`text-white text-base font-bold`}>
          {loading ? "Menghitung..." : "Hitung"}
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderResult = () => {
    if (!result) return null;

    const ResultItem = ({ label, value, color = "gray-800" }: any) => (
      <View
        style={tw`flex-row justify-between items-center py-3 border-b border-gray-100`}
      >
        <Text style={tw`text-sm text-gray-600`}>{label}</Text>
        <Text style={tw`text-sm font-semibold text-${color}`}>{value}</Text>
      </View>
    );

    return (
      <View style={tw`px-5 mt-4 mb-6`}>
        <View
          style={[
            tw`bg-white rounded-3xl p-5`,
            shadowStyles.medium,
            tw`border border-gray-100`,
          ]}
        >
          {/* MODAL → UNIT RESULT */}
          {result.type === "modal-to-unit" &&
            result.mode === "unit-didapat" && (
              <>
                <View
                  style={tw`bg-primary-50 rounded-xl p-4 mb-4 border border-primary-100`}
                >
                  <Text style={tw`text-sm font-semibold text-primary-700 mb-1`}>
                    Ringkasan:
                  </Text>
                  <Text style={tw`text-sm text-gray-700`}>
                    Dengan modal Rp {formatAngka(parseAngka(inputs.modalTotal))}
                    , bisa produksi {formatAngka(result.unitDapat)} unit.
                  </Text>
                </View>
                <ResultItem
                  label="Unit didapat"
                  value={`${formatAngka(result.unitDapat)} unit`}
                />
                <ResultItem
                  label="Modal per unit"
                  value={`Rp ${formatAngka(result.modalPerUnit)}`}
                />
                <ResultItem
                  label="Untung per unit"
                  value={`Rp ${formatAngka(result.untungPerUnit)}`}
                  color="success-600"
                />
                <ResultItem
                  label="Total untung"
                  value={`Rp ${formatAngka(result.totalUntung)}`}
                  color="success-600"
                />
                <ResultItem
                  label="Sisa modal"
                  value={`Rp ${formatAngka(result.sisaModal || 0)}`}
                />
              </>
            )}

          {result.type === "modal-to-unit" &&
            result.mode === "modal-dibutuhkan" && (
              <>
                <View
                  style={tw`bg-primary-50 rounded-xl p-4 mb-4 border border-primary-100`}
                >
                  <Text style={tw`text-sm font-semibold text-primary-700 mb-1`}>
                    Ringkasan:
                  </Text>
                  <Text style={tw`text-sm text-gray-700`}>
                    Untuk {formatAngka(parseAngka(inputs.unit))} unit, butuh
                    modal Rp {formatAngka(result.modalDibutuhkan)}.
                  </Text>
                </View>
                <ResultItem
                  label="Modal dibutuhkan"
                  value={`Rp ${formatAngka(result.modalDibutuhkan)}`}
                  color="primary-600"
                />
                <ResultItem
                  label="Modal per unit"
                  value={`Rp ${formatAngka(result.modalPerUnit)}`}
                />
                <ResultItem
                  label="Untung per unit"
                  value={`Rp ${formatAngka(result.untungPerUnit)}`}
                  color="success-600"
                />
                <ResultItem
                  label="Total untung"
                  value={`Rp ${formatAngka(result.totalUntung)}`}
                  color="success-600"
                />
              </>
            )}

          {/* HARGA → MODAL RESULT */}
          {result.type === "harga-to-modal" && (
            <>
              <ResultItem
                label="Modal per unit"
                value={`Rp ${formatAngka(result.modalPerUnit)}`}
              />
              <ResultItem
                label="Untung per unit"
                value={`Rp ${formatAngka(result.untungPerUnit)}`}
                color="success-600"
              />
              {result.unitDapat && (
                <>
                  <ResultItem
                    label="Unit didapat"
                    value={`${formatAngka(result.unitDapat)} unit`}
                  />
                  <ResultItem
                    label="Total untung"
                    value={`Rp ${formatAngka(result.totalUntung)}`}
                    color="success-600"
                  />
                  <ResultItem
                    label="Sisa modal"
                    value={`Rp ${formatAngka(result.sisaModal || 0)}`}
                  />
                </>
              )}
            </>
          )}

          {/* CEK UNTUNG RESULT */}
          {result.type === "cek-untung" && (
            <>
              <View
                style={[
                  tw`rounded-xl p-4 mb-4 border items-center`,
                  result.status === "untung"
                    ? tw`bg-success-50 border-success-200`
                    : tw`bg-danger-50 border-danger-200`,
                ]}
              >
                <Text
                  style={[
                    tw`text-base font-bold mb-1`,
                    result.status === "untung"
                      ? tw`text-success-700`
                      : tw`text-danger-700`,
                  ]}
                >
                  {result.status === "untung" ? "UNTUNG" : "RUGI"}
                </Text>
                <Text style={tw`text-sm text-gray-700`}>
                  {result.status === "untung"
                    ? `Total: Rp ${formatAngka(result.totalUntung)}`
                    : `Total: -Rp ${formatAngka(Math.abs(result.totalUntung))}`}
                </Text>
              </View>
              <ResultItem
                label="Modal per unit"
                value={`Rp ${formatAngka(result.modalPerUnit)}`}
              />
              <ResultItem
                label="Untung per unit"
                value={`Rp ${formatAngka(result.untungPerUnit)}`}
                color={
                  result.status === "untung" ? "success-600" : "danger-600"
                }
              />
              <ResultItem
                label="Untung dari modal"
                value={`${result.persenDariModal}%`}
                color={
                  result.status === "untung" ? "success-600" : "danger-600"
                }
              />
              <ResultItem
                label="Untung dari harga"
                value={`${result.persenDariHarga}%`}
                color={
                  result.status === "untung" ? "success-600" : "danger-600"
                }
              />
              <ResultItem
                label="Level untung"
                value={result.levelUntung}
                color={
                  result.status === "untung" ? "success-600" : "danger-600"
                }
              />
            </>
          )}

          {/* ANALISIS RESULT */}
          {result.type === "analisis" && (
            <>
              <View
                style={tw`bg-primary-50 rounded-xl p-5 mb-4 border border-primary-100 items-center`}
              >
                <Text style={tw`text-sm font-semibold text-primary-700 mb-2`}>
                  Harga Rekomendasi
                </Text>
                <Text style={tw`text-2xl font-bold text-gray-800 mb-1`}>
                  Rp {formatAngka(result.hargaRekomendasi)}
                </Text>
                <Text style={tw`text-xs text-gray-600`}>
                  per unit • Target {result.targetPersen}%
                </Text>
              </View>
              <ResultItem
                label="Modal per unit"
                value={`Rp ${formatAngka(result.modalPerUnit)}`}
              />
              <ResultItem
                label="Untung per unit"
                value={`Rp ${formatAngka(result.untungPerUnit)}`}
                color="success-600"
              />
              <ResultItem
                label="Total untung"
                value={`Rp ${formatAngka(result.totalUntung)}`}
                color="success-600"
              />
              <ResultItem
                label="Margin aktual"
                value={`${result.marginAktual}%`}
              />
              <ResultItem
                label="Markup aktual"
                value={`${result.markupAktual}%`}
              />
            </>
          )}

          {/* ACTION BUTTONS */}
          <View style={tw`flex-row gap-3 mt-6`}>
            <TouchableOpacity
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                navigation.navigate("AddProductTab", {
                  calculatorData: result,
                  mode: result.type,
                });
              }}
              style={[
                tw`flex-1 py-3 rounded-xl`,
                shadowStyles.soft,
                tw`bg-primary-500`,
              ]}
            >
              <Text style={tw`text-white text-center font-semibold`}>
                Simpan
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={reset}
              style={[
                tw`flex-1 py-3 rounded-xl bg-white border border-gray-200`,
                shadowStyles.soft,
              ]}
            >
              <Text style={tw`text-gray-700 text-center font-semibold`}>
                Hitung Lagi
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-neutral-50`}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={tw`flex-1`}
      >
        <ScrollView
          style={tw`flex-1`}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={tw`pb-6`}
        >
          {/* HEADER */}
          <LinearGradient
            colors={[tw.color("primary-400")!, tw.color("primary-600")!]}
            style={tw`px-5 pt-18 pb-8 rounded-b-3xl`}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <View style={tw`flex-row justify-between items-center mb-4`}>
              <View>
                <Text style={tw`text-2xl font-bold text-white mb-1`}>
                  Kalkulator Bisnis
                </Text>
                <Text style={tw`text-primary-100 text-sm`}>
                  Hitung modal, untung, dan harga optimal
                </Text>
              </View>
              <TouchableOpacity
                style={tw`w-10 h-10 bg-white/20 rounded-full items-center justify-center`}
                onPress={() => navigation.goBack()}
              >
                <Icon name="arrow-left" size={20} color="white" />
              </TouchableOpacity>
            </View>
          </LinearGradient>

          {/* MODE TABS */}
          {renderModeTabs()}

          {/* FORM */}
          {renderForm()}

          {/* RESULT */}
          {renderResult()}

          {/* TIPS SECTION */}
          {!result && (
            <View style={tw`px-5 mt-6`}>
              <View
                style={[
                  tw`bg-white rounded-2xl p-5`,
                  shadowStyles.medium,
                  tw`border border-gray-100`,
                ]}
              >
                {/* Header with badge */}
                <View style={tw`flex-row items-center justify-between mb-4`}>
                  <View style={tw`flex-row items-center`}>
                    <View style={tw`bg-primary-500 p-2 rounded-lg`}>
                      <Icon name="lightbulb-outline" size={18} color="white" />
                    </View>
                    <Text style={tw`text-lg font-bold text-gray-800 ml-3`}>
                      Cara Menggunakan
                    </Text>
                  </View>
                  <View style={tw`bg-primary-50 px-3 py-1 rounded-full`}>
                    <Text style={tw`text-xs font-semibold text-primary-600`}>
                      4 Tips
                    </Text>
                  </View>
                </View>

                {/* Tips List - Fixed spacing */}
                <View>
                  {[
                    {
                      step: "01",
                      title: "Modal → Unit",
                      description:
                        "Hitung berapa unit yang bisa diproduksi dari modal yang tersedia",
                      color: "border-l-4 border-blue-500",
                      isLast: false,
                    },
                    {
                      step: "02",
                      title: "Harga → Modal",
                      description:
                        "Analisis modal yang dibutuhkan dari harga jual di pasar",
                      color: "border-l-4 border-emerald-500",
                      isLast: false,
                    },
                    {
                      step: "03",
                      title: "Cek Untung",
                      description:
                        "Evaluasi keuntungan dari penjualan yang sudah berjalan",
                      color: "border-l-4 border-green-500",
                      isLast: false,
                    },
                    {
                      step: "04",
                      title: "Cari Harga",
                      description:
                        "Tentukan harga jual optimal berdasarkan target keuntungan",
                      color: "border-l-4 border-amber-500",
                      isLast: true,
                    },
                  ].map((tip) => (
                    <View
                      key={tip.step}
                      style={[
                        tw`${tip.color} pl-3`,
                        !tip.isLast && tw`mb-3`, // Gunakan mb-3 sebagai pengganti space-y-3
                      ]}
                    >
                      <View style={tw`flex-row items-start`}>
                        <View
                          style={tw`bg-gray-100 w-6 h-6 rounded-full items-center justify-center mr-3`}
                        >
                          <Text style={tw`text-xs font-bold text-gray-700`}>
                            {tip.step}
                          </Text>
                        </View>
                        <View style={tw`flex-1`}>
                          <Text
                            style={tw`text-sm font-semibold text-gray-800 mb-1`}
                          >
                            {tip.title}
                          </Text>
                          <Text style={tw`text-xs text-gray-600 leading-4`}>
                            {tip.description}
                          </Text>
                        </View>
                      </View>
                    </View>
                  ))}
                </View>

                {/* Footer Note */}
                <View style={tw`mt-4 pt-4 border-t border-gray-100`}>
                  <Text style={tw`text-xs text-center text-gray-500`}>
                    Pilih mode sesuai kebutuhan Anda untuk perhitungan yang
                    lebih akurat
                  </Text>
                </View>
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <Snackbar
        visible={snackbar.visible}
        onDismiss={() => setSnackbar({ ...snackbar, visible: false })}
        duration={2000}
        style={[tw`bg-gray-800 mx-5 rounded-xl`, shadowStyles.medium]}
      >
        <Text style={tw`text-white`}>{snackbar.message}</Text>
      </Snackbar>
    </SafeAreaView>
  );
}
