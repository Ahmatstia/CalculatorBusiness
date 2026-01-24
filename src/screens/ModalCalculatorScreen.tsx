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

  // PERBAIKAN: Validasi input sebelum hitung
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

    // Validasi manual terlebih dahulu
    if (!validateInputs()) {
      return;
    }

    // Validasi menggunakan businessCalculations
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

      // Mode 1: Modal → Unit
      if (mode === "modal-to-unit") {
        const resultCalc = businessCalculations.calculateModalToUnit(
          modalTotal,
          hargaJual,
          targetPersen,
          caraHitung,
          modalToUnitMode,
          modalToUnitMode === "modal-dibutuhkan" ? unit : undefined,
        );

        // PERBAIKAN: Tambahkan validasi hasil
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
      }

      // Mode 2: Harga → Modal
      else if (mode === "harga-to-modal") {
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
      }

      // Mode 3: Cek Untung
      else if (mode === "cek-untung") {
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
      }

      // Mode 4: Analisis (Cari harga)
      else if (mode === "analisis") {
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

  // PERBAIKAN: Fungsi render persen untung dengan validasi
  const renderPersenUntung = () => {
    // PERBAIKAN: Batas maksimum yang sesuai
    const maxPersen = caraHitung === "dari-modal" ? 1000 : 99.99;
    const quickOptions =
      caraHitung === "dari-modal" ? [30, 50, 100] : [10, 20, 33];

    return (
      <View style={{ paddingHorizontal: 16, marginBottom: 16 }}>
        <Text
          style={{
            fontSize: 14,
            fontWeight: "500",
            color: "#555",
            marginBottom: 8,
          }}
        >
          Target Untung (%):
        </Text>
        <View style={{ flexDirection: "row", gap: 8 }}>
          {quickOptions.map((persen) => (
            <TouchableOpacity
              key={persen}
              onPress={() => setTargetUntung(persen.toString())}
              style={{
                flex: 1,
                padding: 10,
                borderRadius: 8,
                backgroundColor:
                  targetUntung === persen.toString() ? "#3A7CFF" : "#F0F0F0",
                alignItems: "center",
              }}
            >
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: "600",
                  color: targetUntung === persen.toString() ? "white" : "#666",
                }}
              >
                {persen}%
              </Text>
            </TouchableOpacity>
          ))}
          <View style={{ width: 70 }}>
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
              style={{
                backgroundColor: "#F0F0F0",
                borderRadius: 8,
                paddingHorizontal: 10,
                paddingVertical: 8,
                textAlign: "center",
                fontSize: 14,
              }}
              onBlur={() => {
                if (!targetUntung) {
                  setTargetUntung("50");
                }
              }}
            />
          </View>
        </View>
        <Text style={{ fontSize: 11, color: "#888", marginTop: 4 }}>
          Maks: {maxPersen}%{" "}
          {caraHitung === "dari-harga" ? "(margin)" : "(markup)"}
        </Text>
      </View>
    );
  };

  // === KOMPONEN UI MINIMALIS ===
  const renderModeTabs = () => (
    <View style={{ paddingHorizontal: 16, marginTop: 16, marginBottom: 8 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={{ flexDirection: "row", gap: 8 }}>
          {[
            { id: "modal-to-unit", icon: "cash", label: "Modal → Unit" },
            { id: "harga-to-modal", icon: "tag", label: "Harga → Modal" },
            { id: "cek-untung", icon: "chart-line", label: "Cek Untung" },
            { id: "analisis", icon: "calculator", label: "Cari Harga" },
          ].map((tab) => (
            <TouchableOpacity
              key={tab.id}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setMode(tab.id as any);
                reset();
              }}
              style={{
                paddingHorizontal: 16,
                paddingVertical: 10,
                borderRadius: 20,
                backgroundColor: mode === tab.id ? "#3A7CFF" : "#F5F5F5",
                minWidth: 100,
                alignItems: "center",
              }}
            >
              <Icon
                name={tab.icon}
                size={18}
                color={mode === tab.id ? "white" : "#666"}
                style={{ marginBottom: 4 }}
              />
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "600",
                  color: mode === tab.id ? "white" : "#666",
                }}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  );

  const renderModalToUnitModeSelector = () => (
    <View style={{ paddingHorizontal: 16, marginBottom: 16 }}>
      <Text
        style={{
          fontSize: 14,
          fontWeight: "500",
          color: "#555",
          marginBottom: 8,
        }}
      >
        Pilihan Hitung:
      </Text>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <TouchableOpacity
          onPress={() => setModalToUnitMode("unit-didapat")}
          style={{
            flex: 1,
            padding: 12,
            borderRadius: 10,
            backgroundColor:
              modalToUnitMode === "unit-didapat" ? "#E8F4FF" : "#F5F5F5",
            borderWidth: 1,
            borderColor:
              modalToUnitMode === "unit-didapat" ? "#3A7CFF" : "#DDD",
            alignItems: "center",
          }}
        >
          <Text
            style={{
              fontSize: 12,
              fontWeight: "600",
              color: modalToUnitMode === "unit-didapat" ? "#3A7CFF" : "#666",
            }}
          >
            Unit dari Modal
          </Text>
          <Text style={{ fontSize: 10, color: "#888", marginTop: 2 }}>
            "Modal 500rb → Berapa unit?"
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setModalToUnitMode("modal-dibutuhkan")}
          style={{
            flex: 1,
            padding: 12,
            borderRadius: 10,
            backgroundColor:
              modalToUnitMode === "modal-dibutuhkan" ? "#E8F4FF" : "#F5F5F5",
            borderWidth: 1,
            borderColor:
              modalToUnitMode === "modal-dibutuhkan" ? "#3A7CFF" : "#DDD",
            alignItems: "center",
          }}
        >
          <Text
            style={{
              fontSize: 12,
              fontWeight: "600",
              color:
                modalToUnitMode === "modal-dibutuhkan" ? "#3A7CFF" : "#666",
            }}
          >
            Modal dari Unit
          </Text>
          <Text style={{ fontSize: 10, color: "#888", marginTop: 2 }}>
            "Mau 100 unit → Butuh modal?"
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderCaraHitung = () => (
    <View style={{ paddingHorizontal: 16, marginBottom: 16 }}>
      <Text
        style={{
          fontSize: 14,
          fontWeight: "500",
          color: "#555",
          marginBottom: 8,
        }}
      >
        Cara Hitung Untung:
      </Text>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <TouchableOpacity
          onPress={() => setCaraHitung("dari-modal")}
          style={{
            flex: 1,
            padding: 12,
            borderRadius: 10,
            backgroundColor:
              caraHitung === "dari-modal" ? "#E8F4FF" : "#F5F5F5",
            borderWidth: 1,
            borderColor: caraHitung === "dari-modal" ? "#3A7CFF" : "#DDD",
            alignItems: "center",
          }}
        >
          <Text
            style={{
              fontSize: 12,
              fontWeight: "600",
              color: caraHitung === "dari-modal" ? "#3A7CFF" : "#666",
            }}
          >
            Dari Modal
          </Text>
          <Text style={{ fontSize: 10, color: "#888", marginTop: 2 }}>
            Modal 10k → 50% → 15k
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setCaraHitung("dari-harga")}
          style={{
            flex: 1,
            padding: 12,
            borderRadius: 10,
            backgroundColor:
              caraHitung === "dari-harga" ? "#E8F4FF" : "#F5F5F5",
            borderWidth: 1,
            borderColor: caraHitung === "dari-harga" ? "#3A7CFF" : "#DDD",
            alignItems: "center",
          }}
        >
          <Text
            style={{
              fontSize: 12,
              fontWeight: "600",
              color: caraHitung === "dari-harga" ? "#3A7CFF" : "#666",
            }}
          >
            Dari Harga
          </Text>
          <Text style={{ fontSize: 10, color: "#888", marginTop: 2 }}>
            Harga 15k → 33% → 10k
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderInput = (
    label: string,
    value: string,
    onChange: (text: string) => void,
    prefix: string,
    placeholder: string,
    helper?: string,
  ) => (
    <View style={{ marginBottom: 16 }}>
      <Text
        style={{
          fontSize: 14,
          fontWeight: "500",
          color: "#555",
          marginBottom: 6,
        }}
      >
        {label}
      </Text>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: "#F9F9F9",
          borderRadius: 10,
          borderWidth: 1,
          borderColor: "#E0E0E0",
        }}
      >
        <Text style={{ color: "#666", marginHorizontal: 12 }}>{prefix}</Text>
        <TextInput
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          keyboardType="numeric"
          style={{
            flex: 1,
            backgroundColor: "transparent",
            fontSize: 15,
            paddingVertical: 12,
          }}
          underlineColor="transparent"
          activeUnderlineColor="transparent"
        />
      </View>
      {helper && (
        <Text style={{ fontSize: 11, color: "#888", marginTop: 4 }}>
          {helper}
        </Text>
      )}
    </View>
  );

  const renderForm = () => (
    <View style={{ paddingHorizontal: 16 }}>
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
          <View style={{ marginBottom: 16 }}>
            <Text
              style={{
                fontSize: 14,
                fontWeight: "500",
                color: "#555",
                marginBottom: 6,
              }}
            >
              Input Modal (Pilih Salah Satu):
            </Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <View style={{ flex: 1 }}>
                {renderInput(
                  "Modal Total",
                  inputs.modalTotal,
                  (text) => handleModalInput("total", text),
                  "Rp",
                  "0",
                  "",
                )}
              </View>
              <View style={{ flex: 1 }}>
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
          <View style={{ marginBottom: 16 }}>
            <Text
              style={{
                fontSize: 14,
                fontWeight: "500",
                color: "#555",
                marginBottom: 6,
              }}
            >
              Input Modal (Pilih Salah Satu):
            </Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <View style={{ flex: 1 }}>
                {renderInput(
                  "Modal Total",
                  inputs.modalTotal,
                  (text) => handleModalInput("total", text),
                  "Rp",
                  "0",
                  "",
                )}
              </View>
              <View style={{ flex: 1 }}>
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
        style={{
          backgroundColor: loading ? "#93C5FD" : "#3A7CFF",
          borderRadius: 12,
          padding: 16,
          alignItems: "center",
          marginTop: 8,
        }}
      >
        <Text style={{ color: "white", fontSize: 16, fontWeight: "600" }}>
          {loading ? "Menghitung..." : "Hitung"}
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderResult = () => {
    if (!result) return null;

    const ResultItem = ({ label, value, color = "#333" }: any) => (
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          paddingVertical: 10,
          borderBottomWidth: 1,
          borderBottomColor: "#EEE",
        }}
      >
        <Text style={{ fontSize: 14, color: "#666" }}>{label}</Text>
        <Text style={{ fontSize: 14, fontWeight: "600", color }}>{value}</Text>
      </View>
    );

    return (
      <View style={{ paddingHorizontal: 16, marginTop: 24 }}>
        <View
          style={{
            backgroundColor: "#F9F9F9",
            borderRadius: 12,
            padding: 16,
            borderWidth: 1,
            borderColor: "#E0E0E0",
          }}
        >
          {/* HEADER */}
          <View
            style={{
              paddingHorizontal: 20,
              marginBottom: 20,
              alignItems: "center",
            }}
          >
            <View
              style={{
                backgroundColor: "#FFFFFF",
                borderRadius: 20,
                padding: 24,
                width: "100%",
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.08,
                shadowRadius: 8,
                elevation: 6,
                borderWidth: 1,
                borderColor: "#F1F5F9",
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  marginBottom: 12,
                }}
              >
                <Icon name="calculator" size={28} color="#4F46E5" />
                <Text
                  style={{
                    fontSize: 24,
                    fontWeight: "800",
                    color: "#1E293B",
                    marginLeft: 12,
                  }}
                >
                  Kalkulator Bisnis
                </Text>
              </View>
              <Text
                style={{
                  fontSize: 14,
                  color: "#64748B",
                  lineHeight: 20,
                }}
              >
                Hitung modal, untung, dan harga jual optimal dengan analisis
                yang akurat untuk pengambilan keputusan bisnis yang lebih baik.
              </Text>
            </View>
          </View>

          {/* MODAL → UNIT RESULT */}
          {result.type === "modal-to-unit" &&
            result.mode === "unit-didapat" && (
              <>
                <View
                  style={{
                    backgroundColor: "#E8F4FF",
                    borderRadius: 8,
                    padding: 12,
                    marginBottom: 16,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: "600",
                      color: "#3A7CFF",
                      marginBottom: 4,
                    }}
                  >
                    Ringkasan:
                  </Text>
                  <Text style={{ fontSize: 13, color: "#555" }}>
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
                  color="#10B981"
                />
                <ResultItem
                  label="Total untung"
                  value={`Rp ${formatAngka(result.totalUntung)}`}
                  color="#10B981"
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
                  style={{
                    backgroundColor: "#E8F4FF",
                    borderRadius: 8,
                    padding: 12,
                    marginBottom: 16,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: "600",
                      color: "#3A7CFF",
                      marginBottom: 4,
                    }}
                  >
                    Ringkasan:
                  </Text>
                  <Text style={{ fontSize: 13, color: "#555" }}>
                    Untuk {formatAngka(parseAngka(inputs.unit))} unit, butuh
                    modal Rp {formatAngka(result.modalDibutuhkan)}.
                  </Text>
                </View>
                <ResultItem
                  label="Modal dibutuhkan"
                  value={`Rp ${formatAngka(result.modalDibutuhkan)}`}
                  color="#3A7CFF"
                />
                <ResultItem
                  label="Modal per unit"
                  value={`Rp ${formatAngka(result.modalPerUnit)}`}
                />
                <ResultItem
                  label="Untung per unit"
                  value={`Rp ${formatAngka(result.untungPerUnit)}`}
                  color="#10B981"
                />
                <ResultItem
                  label="Total untung"
                  value={`Rp ${formatAngka(result.totalUntung)}`}
                  color="#10B981"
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
                color="#10B981"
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
                    color="#10B981"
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
                style={{
                  backgroundColor:
                    result.status === "untung" ? "#D1FAE5" : "#FEE2E2",
                  borderRadius: 8,
                  padding: 12,
                  marginBottom: 16,
                  alignItems: "center",
                }}
              >
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "700",
                    color: result.status === "untung" ? "#059669" : "#DC2626",
                  }}
                >
                  {result.status === "untung" ? "UNTUNG" : "RUGI"}
                </Text>
                <Text style={{ fontSize: 14, color: "#666", marginTop: 2 }}>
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
                color={result.status === "untung" ? "#10B981" : "#DC2626"}
              />
              <ResultItem
                label="Untung dari modal"
                value={`${result.persenDariModal}%`}
                color={result.status === "untung" ? "#10B981" : "#DC2626"}
              />
              <ResultItem
                label="Untung dari harga"
                value={`${result.persenDariHarga}%`}
                color={result.status === "untung" ? "#10B981" : "#DC2626"}
              />
              <ResultItem
                label="Level untung"
                value={result.levelUntung}
                color={result.status === "untung" ? "#10B981" : "#DC2626"}
              />
            </>
          )}

          {/* ANALISIS RESULT */}
          {result.type === "analisis" && (
            <>
              <View
                style={{
                  backgroundColor: "#F0F7FF",
                  borderRadius: 8,
                  padding: 16,
                  marginBottom: 16,
                  alignItems: "center",
                }}
              >
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: "600",
                    color: "#3A7CFF",
                    marginBottom: 4,
                  }}
                >
                  Harga Rekomendasi
                </Text>
                <Text
                  style={{ fontSize: 24, fontWeight: "700", color: "#333" }}
                >
                  Rp {formatAngka(result.hargaRekomendasi)}
                </Text>
                <Text style={{ fontSize: 12, color: "#666" }}>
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
                color="#10B981"
              />
              <ResultItem
                label="Total untung"
                value={`Rp ${formatAngka(result.totalUntung)}`}
                color="#10B981"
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
          <View style={{ flexDirection: "row", gap: 12, marginTop: 20 }}>
            <TouchableOpacity
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                navigation.navigate("AddProductTab", {
                  calculatorData: result,
                  mode: result.type,
                });
              }}
              style={{
                flex: 1,
                backgroundColor: "#3A7CFF",
                borderRadius: 8,
                padding: 12,
                alignItems: "center",
              }}
            >
              <Text style={{ color: "white", fontSize: 14, fontWeight: "600" }}>
                Simpan
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={reset}
              style={{
                flex: 1,
                backgroundColor: "white",
                borderRadius: 8,
                padding: 12,
                alignItems: "center",
                borderWidth: 1,
                borderColor: "#E0E0E0",
              }}
            >
              <Text style={{ color: "#666", fontSize: 14, fontWeight: "600" }}>
                Hitung Lagi
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "white" }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingVertical: 16 }}
        >
          {/* HEADER */}
          <View
            style={{
              paddingHorizontal: 20,
              marginBottom: 10,
              marginTop: 10,
              alignItems: "center",
            }}
          >
            <View
              style={{
                backgroundColor: "#FFFFFF",
                borderRadius: 20,
                padding: 24,
                width: "100%",
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.08,
                shadowRadius: 8,
                elevation: 6,
                borderWidth: 1,
                borderColor: "#F1F5F9",
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  marginBottom: 12,
                }}
              >
                <Icon name="calculator" size={28} color="#4F46E5" />
                <Text
                  style={{
                    fontSize: 24,
                    fontWeight: "800",
                    color: "#1E293B",
                    marginLeft: 12,
                  }}
                >
                  Kalkulator Bisnis
                </Text>
              </View>
              <Text
                style={{
                  fontSize: 14,
                  color: "#64748B",
                  lineHeight: 20,
                }}
              >
                Hitung modal, untung, dan harga jual optimal dengan analisis
                yang akurat untuk pengambilan keputusan bisnis yang lebih baik.
              </Text>
            </View>
          </View>

          {/* MODE TABS */}
          {renderModeTabs()}

          {/* FORM */}
          {renderForm()}

          {/* RESULT */}
          {renderResult()}

          {/* TIPS SECTION */}
          {!result && (
            <View style={{ paddingHorizontal: 16, marginTop: 32 }}>
              <View
                style={{
                  backgroundColor: "#F8FAFC",
                  borderRadius: 8,
                  padding: 12,
                }}
              >
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: "600",
                    color: "#3A7CFF",
                    marginBottom: 8,
                  }}
                >
                  💡 Panduan:
                </Text>
                <Text style={{ fontSize: 12, color: "#666", lineHeight: 18 }}>
                  • <Text style={{ fontWeight: "500" }}>Modal → Unit</Text>:
                  Hitung produksi dari modal{"\n"}•{" "}
                  <Text style={{ fontWeight: "500" }}>Harga → Modal</Text>:
                  Analisis harga pasar{"\n"}•{" "}
                  <Text style={{ fontWeight: "500" }}>Cek Untung</Text>:
                  Evaluasi bisnis yang sudah jalan{"\n"}•{" "}
                  <Text style={{ fontWeight: "500" }}>Cari Harga</Text>:
                  Tentukan harga jual yang optimal
                </Text>
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <Snackbar
        visible={snackbar.visible}
        onDismiss={() => setSnackbar({ ...snackbar, visible: false })}
        duration={2000}
        style={{ backgroundColor: "#333", marginHorizontal: 16 }}
      >
        <Text style={{ color: "white" }}>{snackbar.message}</Text>
      </Snackbar>
    </SafeAreaView>
  );
}
