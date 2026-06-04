import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import PrimaryButton from "../components/PrimaryButton";
import WorkoutCard from "../components/WorkoutCard";
import Colors from "../constants/colors";
import { supabase } from "../supabase";

function MainScreen({ navigation }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isModalVisible, setModalVisible] = useState(false);
  const [currentWeight, setCurrentWeight] = useState("");
  const [goalWeight, setGoalWeight] = useState("");
  const [editName, setEditName] = useState("");
  const [recommendedPlan, setRecommendedPlan] = useState(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();
        if (authError || !user) return;

        const profilePromise = supabase
          .from("profiles")
          .select("full_name, weight, goal")
          .eq("id", user.id)
          .single();

        const plansPromise = supabase
          .from("training_plans")
          .select(
            `
            id,
            title,
            workout_history ( completed_at )
          `,
          )
          .eq("author_id", user.id);

        const [profileRes, plansRes] = await Promise.all([
          profilePromise,
          plansPromise,
        ]);

        if (!profileRes.error && profileRes.data) {
          setProfile(profileRes.data);
          if (profileRes.data.full_name) setEditName(profileRes.data.full_name);
          if (profileRes.data.weight)
            setCurrentWeight(profileRes.data.weight.toString());
          if (profileRes.data.goal)
            setGoalWeight(profileRes.data.goal.toString());
        }

        if (!plansRes.error && plansRes.data && plansRes.data.length > 0) {
          const plans = plansRes.data;
          let oldestPlan = null;

          const neverDonePlans = plans.filter(
            (p) => !p.workout_history || p.workout_history.length === 0,
          );

          if (neverDonePlans.length > 0) {
            oldestPlan = neverDonePlans[0];
          } else {
            let oldestLastDoneTime = Infinity;

            plans.forEach((plan) => {
              const lastDoneTime = Math.max(
                ...plan.workout_history.map((h) =>
                  new Date(h.completed_at).getTime(),
                ),
              );

              if (lastDoneTime < oldestLastDoneTime) {
                oldestLastDoneTime = lastDoneTime;
                oldestPlan = plan;
              }
            });
          }

          setRecommendedPlan(oldestPlan);
        }
      } catch (error) {
        console.error("Помилка завантаження даних!", error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  const handleSave = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          full_name: editName,
          weight:
            currentWeight === ""
              ? null
              : parseFloat(currentWeight.replace(",", ".")),
          goal:
            goalWeight === "" ? null : parseFloat(goalWeight.replace(",", ".")),
        })
        .eq("id", user.id);

      if (currentWeight && currentWeight !== "") {
        const { error: historyError } = await supabase
          .from("weight_history")
          .insert([
            {
              user_id: user.id,
              weight: parseFloat(currentWeight.replace(",", ".")),
            },
          ]);

        if (historyError) {
          console.error("Помилка збереження історії ваги:", historyError);
        }
      }

      if (profileError) {
        console.error("помилка збереження", profileError);
      } else {
        setProfile((prev) => ({ ...prev, full_name: editName }));
        setModalVisible(false);
      }
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.headerText}>
        <View>
          <Text style={styles.text}>FitTrack</Text>
          <Text style={styles.textUser}>
            Привіт, {profile?.full_name ? profile.full_name : "Користувачу"}!
          </Text>
          {currentWeight && (
            <Text style={styles.text}>
              Поточна вага: <Text>{currentWeight} кг</Text>{" "}
            </Text>
          )}
          {goalWeight && (
            <Text style={styles.text}>
              Ціль: <Text>{goalWeight} кг</Text>
            </Text>
          )}
        </View>

        <TouchableOpacity
          style={styles.avatarButton}
          onPress={() => setModalVisible(true)}
        >
          <View style={styles.avatarPlaceholder}>
            <Ionicons name="person" size={30} color="#666666" />
          </View>
        </TouchableOpacity>
      </View>

      <Modal
        animationType="slide"
        transparent={true}
        visible={isModalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={styles.modalOverlay}>
            <KeyboardAvoidingView
              behavior={Platform.OS === "ios" ? "padding" : "height"}
              style={styles.keyboardAvoiding}
            >
              <View style={styles.modalContent}>
                <Text style={styles.modalTitle}>Налаштування профілю</Text>

                <Text style={styles.inputLabel}>Ваше ім'я</Text>
                <TextInput
                  style={styles.input}
                  value={editName}
                  onChangeText={setEditName}
                  placeholderTextColor="#888"
                />

                <Text style={styles.inputLabel}>Поточна вага (кг)</Text>
                <TextInput
                  style={styles.input}
                  value={currentWeight}
                  onChangeText={setCurrentWeight}
                  keyboardType="decimal-pad"
                  placeholderTextColor="#888"
                />

                <Text style={styles.inputLabel}>Цільова вага (кг)</Text>
                <TextInput
                  style={styles.input}
                  value={goalWeight}
                  onChangeText={setGoalWeight}
                  keyboardType="decimal-pad"
                  placeholderTextColor="#888"
                />

                <View style={styles.modalButtons}>
                  <PrimaryButton onPress={() => setModalVisible(false)}>
                    Скасувати
                  </PrimaryButton>

                  <PrimaryButton onPress={handleSave}>Зберегти</PrimaryButton>
                </View>

                <View style={{ marginTop: 10, width: "100%" }}>
                  <PrimaryButton
                    textStyle={{ color: "#ff4444" }}
                    onPress={async () => {
                      await supabase.auth.signOut();
                    }}
                  >
                    Вийти з акаунта
                  </PrimaryButton>
                </View>
              </View>
            </KeyboardAvoidingView>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      <View style={styles.container}>
        {recommendedPlan ? (
          <WorkoutCard
            title="Рекомендований план тренувань:"
            subtitle={`"${recommendedPlan.title}"`}
            buttonText="почати"
            buttonLink={() =>
              navigation.navigate("ActiveWorkout", {
                planId: recommendedPlan.id,
              })
            }
          />
        ) : (
          <WorkoutCard
            title="Рекомендований план тренувань:"
            subtitle="У вас ще немає планів"
            buttonText="створити"
            buttonLink={() => navigation.navigate("MyPlans")}
          />
        )}

        <WorkoutCard
          title="Мої плани тренувань"
          buttonText="переглянути"
          buttonLink={() => navigation.navigate("MyPlans")}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.mainDark,
  },
  container: {
    flexDirection: "column",
    flex: 1,
    alignItems: "center",
  },
  headerText: {
    paddingHorizontal: 20,
    marginTop: 10,
    marginBottom: 50,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  text: {
    color: Colors.mainLight,
  },
  textUser: {
    color: Colors.mainLight,
    fontWeight: "bold",
    paddingVertical: 20,
    fontSize: 23,
  },
  avatarButton: {
    marginLeft: 15,
    marginTop: 35,
  },
  avatarPlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    backgroundColor: Colors.mainLight,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: Colors.transparentBlack,
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "#2c2c2e",
    width: "85%",
    padding: 25,
    borderRadius: 20,
  },
  modalTitle: {
    color: Colors.white,
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center",
  },
  inputLabel: {
    color: "#a0a0a0",
    marginBottom: 5,
    fontSize: 14,
  },
  input: {
    backgroundColor: "#1c1c1e",
    color: "#ffffff",
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
    fontSize: 16,
  },
  modalButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },
  keyboardAvoiding: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
});

export default MainScreen;
