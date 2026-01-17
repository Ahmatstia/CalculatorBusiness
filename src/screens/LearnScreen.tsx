import React from "react";
import {
  View,
  ScrollView,
  Text,
  TouchableOpacity,
  Linking,
} from "react-native";
import { Card, Avatar, Chip, Divider, List } from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

import { tw } from "../utils/twConfig";

const educationalContent = [
  {
    id: "1",
    title: "Apa itu Margin 50%?",
    content:
      "Margin 50% berarti dari setiap penjualan, 50% adalah keuntungan bersih. Contoh: Harga jual Rp 10.000 dengan modal Rp 5.000 = Margin 50%.",
    category: "margin",
    difficulty: "easy",
    icon: "percent",
  },
  {
    id: "2",
    title: "Margin vs Markup",
    content:
      "Margin dihitung dari harga jual, Markup dari modal. Margin 50% = Markup 100%. Penting bedakan keduanya agar harga tepat.",
    category: "margin",
    difficulty: "medium",
    icon: "scale-balance",
  },
  {
    id: "3",
    title: "Break Even Point (BEP)",
    content:
      "BEP adalah jumlah penjualan minimal agar tidak rugi. Hitung: BEP = Biaya Tetap / (Harga - Biaya Variabel).",
    category: "bep",
    difficulty: "medium",
    icon: "chart-line",
  },
  {
    id: "4",
    title: "Tips Naikkan Margin",
    content:
      "1. Negosiasi harga bahan baku\n2. Efisiensi produksi\n3. Value-added service\n4. Bundle produk\n5. Kurangi waste",
    category: "tips",
    difficulty: "easy",
    icon: "lightbulb-on",
  },
  {
    id: "5",
    title: "Case Study: Kue Brownies",
    content:
      "Modal: Rp 5.000/unit\nHarga: Rp 8.000 (Margin 37.5%)\nBEP: 100 unit/bulan\nActual: 150 unit = Profit Rp 450.000",
    category: "case-study",
    difficulty: "advanced",
    icon: "chart-bar",
  },
  {
    id: "6",
    title: "Hitung Target Penjualan",
    content:
      "Butuh untung Rp 1 juta? Hitung: (Target Profit + Biaya Tetap) / (Harga - Modal per unit). Contoh praktis di kalkulator.",
    category: "margin",
    difficulty: "medium",
    icon: "target",
  },
];

const dailyTips = [
  "Mulailah dengan margin minimal 30% untuk sustainability",
  "Catat setiap pengeluaran, sekecil apapun",
  "Review harga competitor setiap bulan",
  "Sisihkan 10% profit untuk reinvest",
  "Survey pelanggan untuk feedback harga",
];

export default function LearnScreen() {
  const getCategoryColor = (category: string) => {
    switch (category) {
      case "margin":
        return "rachel-purple";
      case "markup":
        return "rachel-peach";
      case "bep":
        return "rachel-green";
      case "tips":
        return "rachel-blue";
      case "case-study":
        return "rachel-orange";
      default:
        return "gray";
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "easy":
        return "green";
      case "medium":
        return "orange";
      case "advanced":
        return "red";
      default:
        return "gray";
    }
  };

  return (
    <ScrollView style={tw`flex-1 bg-gray-50`}>
      <View style={tw`p-4`}>
        <Text style={tw`text-2xl font-bold text-rachel-purple mb-2`}>
          Ilmu Bisnis Rachel
        </Text>
        <Text style={tw`text-gray-500 mb-6`}>
          Belajar bisnis sederhana untuk pemula
        </Text>

        {/* Daily Tip */}
        <Card style={tw`mb-6`}>
          <Card.Content>
            <View style={tw`flex-row items-center mb-2`}>
              <Icon name="star" size={24} color="#FF9500" />
              <Text style={tw`ml-2 text-lg font-bold`}>Tips Hari Ini</Text>
            </View>
            <Text style={tw`text-gray-700 italic`}>
              "{dailyTips[Math.floor(Math.random() * dailyTips.length)]}"
            </Text>
          </Card.Content>
        </Card>

        {/* Educational Content */}
        <Text style={tw`text-xl font-bold mb-4`}>Materi Pembelajaran</Text>

        {educationalContent.map((item) => (
          <Card key={item.id} style={tw`mb-4`}>
            <Card.Content>
              <View style={tw`flex-row items-start mb-3`}>
                <Avatar.Icon
                  size={40}
                  icon={item.icon}
                  style={tw`mr-3`}
                  color="white"
                  theme={{
                    colors: {
                      primary: tw.color(getCategoryColor(item.category)),
                    },
                  }}
                />
                <View style={tw`flex-1`}>
                  <View style={tw`flex-row justify-between items-start mb-1`}>
                    <Text style={tw`font-bold text-lg flex-1`}>
                      {item.title}
                    </Text>
                    <Chip
                      style={tw`ml-2`}
                      textStyle={tw`text-xs`}
                      mode="outlined"
                    >
                      {item.difficulty}
                    </Chip>
                  </View>
                  <View style={tw`flex-row flex-wrap mb-3`}>
                    <Chip style={tw`mr-2 mt-1`} textStyle={tw`text-xs`}>
                      {item.category}
                    </Chip>
                  </View>
                </View>
              </View>

              <Text style={tw`text-gray-700 mb-3`}>{item.content}</Text>

              <View style={tw`flex-row justify-end`}>
                <TouchableOpacity style={tw`flex-row items-center`}>
                  <Icon name="bookmark-outline" size={20} color="#7B61FF" />
                  <Text style={tw`ml-1 text-rachel-purple`}>Simpan</Text>
                </TouchableOpacity>
              </View>
            </Card.Content>
          </Card>
        ))}

        {/* Quick Calculators */}
        <Text style={tw`text-xl font-bold mb-4 mt-6`}>Kalkulator Cepat</Text>

        <View style={tw`flex-row flex-wrap justify-between`}>
          <Card style={tw`w-[48%] mb-4`}>
            <Card.Content style={tw`items-center`}>
              <Icon name="calculator" size={40} color="#7B61FF" />
              <Text style={tw`font-bold mt-2 text-center`}>
                Margin Calculator
              </Text>
              <Text style={tw`text-gray-500 text-center text-sm`}>
                Hitung harga dari margin target
              </Text>
            </Card.Content>
          </Card>

          <Card style={tw`w-[48%] mb-4`}>
            <Card.Content style={tw`items-center`}>
              <Icon name="chart-line" size={40} color="#4CD964" />
              <Text style={tw`font-bold mt-2 text-center`}>BEP Calculator</Text>
              <Text style={tw`text-gray-500 text-center text-sm`}>
                Cari titik impas bisnis
              </Text>
            </Card.Content>
          </Card>

          <Card style={tw`w-[48%]`}>
            <Card.Content style={tw`items-center`}>
              <Icon name="target" size={40} color="#FF9500" />
              <Text style={tw`font-bold mt-2 text-center`}>
                Target Calculator
              </Text>
              <Text style={tw`text-gray-500 text-center text-sm`}>
                Butuh jual berapa?
              </Text>
            </Card.Content>
          </Card>

          <Card style={tw`w-[48%]`}>
            <Card.Content style={tw`items-center`}>
              <Icon name="chart-bar" size={40} color="#5AC8FA" />
              <Text style={tw`font-bold mt-2 text-center`}>
                What-if Simulation
              </Text>
              <Text style={tw`text-gray-500 text-center text-sm`}>
                Naik/turun harga effect
              </Text>
            </Card.Content>
          </Card>
        </View>

        {/* Resources */}
        <Text style={tw`text-xl font-bold mb-4 mt-6`}>Sumber Belajar</Text>

        <List.Section>
          <List.Item
            title="UKM Indonesia - Panduan Bisnis"
            description="Panduan lengkap bisnis UMKM"
            left={(props) => <List.Icon {...props} icon="book-open" />}
            onPress={() => Linking.openURL("https://www.ukmindonesia.id")}
          />
          <Divider />
          <List.Item
            title="Kementerian Koperasi & UKM"
            description="Regulasi dan program pemerintah"
            left={(props) => <List.Icon {...props} icon="bank" />}
            onPress={() => Linking.openURL("https://www.depkop.go.id")}
          />
          <Divider />
          <List.Item
            title="YouTube: Bisnis Pemula"
            description="Video tutorial praktis"
            left={(props) => <List.Icon {...props} icon="youtube" />}
            onPress={() => Linking.openURL("https://www.youtube.com")}
          />
        </List.Section>

        {/* Footer */}
        <View style={tw`mt-8 p-4 bg-rachel-purple/10 rounded-lg`}>
          <Text style={tw`text-center text-gray-700 italic`}>
            "Bisnis yang sehat dimulai dari perhitungan yang tepat."
          </Text>
          <Text style={tw`text-center mt-2 font-bold text-rachel-purple`}>
            Rachel's Hand © 2024
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}
