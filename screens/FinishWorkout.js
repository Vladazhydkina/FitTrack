import { useEffect, useRef, useState } from "react";
import {
    Alert,
    Image,
    Keyboard,
    KeyboardAvoidingView,
    Platform,
    SafeAreaView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    TouchableWithoutFeedback,
    View,
} from "react-native";
import PrimaryButton from "../components/PrimaryButton";
import Colors from "../constants/colors";
import { supabase } from "../supabase";

const FinishWorkout = ({ route, navigation }) => {
  const {
    exercisesList = [],
    workoutTime = "00:00:00",
    planId = null,
  } = route.params || {};

  const [bodyWeight, setBodyWeight] = useState("");
  const weightInputRef = useRef(null);

  const completedExercisesCount = exercisesList.filter((exercise) =>
    exercise.sets?.some((set) => set.isCompleted),
  ).length;

  useEffect(() => {
    const fetchUserWeight = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) return;

        const { data, error } = await supabase
          .from("profiles")
          .select("weight")
          .eq("id", user.id)
          .single();

        if (error) {
          console.error(
            "Помилка завантаження ваги для екрана завершення:",
            error,
          );
          return;
        }

        if (data && data.weight) {
          setBodyWeight(data.weight.toString());
        }
      } catch (err) {
        console.error("Непередбачена помилка:", err);
      }
    };

    fetchUserWeight();
  }, []);

  const getMuscleGroupsArray = () => {
    const summary = {};
    exercisesList.forEach((exercise) => {
      const hasCompletedSets = exercise.sets?.some((s) => s.isCompleted);
      if (hasCompletedSets) {
        const cat = exercise.category || "Інше";
        summary[cat] = (summary[cat] || 0) + 1;
      }
    });

    return Object.entries(summary).map(([category, count]) => ({
      category,
      count,
    }));
  };

  const muscleGroups = getMuscleGroupsArray();

  const handleSaveWorkout = async () => {
    console.log("ПЕРЕВІРКА PLAN_ID ПЕРЕД ЗБЕРЕЖЕННЯМ:", planId);
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError || !user)
        throw new Error("Не вдалося отримати дані користувача.");

      // збереження ваги користувача в таблицю
      const parsedWeight = parseFloat(bodyWeight.replace(",", "."));
      if (parsedWeight > 0) {
        const { error: weightError } = await supabase
          .from("weight_history")
          .insert([
            {
              user_id: user.id,
              weight: parsedWeight,
            },
          ]);

        if (weightError) {
          console.error("Помилка збереження ваги тіла:", weightError.message);
        }

        const { error: profileError } = await supabase
          .from("profiles")
          .update({ weight: parsedWeight })
          .eq("id", user.id);

        if (profileError) {
          console.error(
            "Помилка оновлення поточної ваги в профілі:",
            profileError.message,
          );
        }
      }

      const historyDataToInsert = {
        user_id: user.id,
        plan_id: planId,
        duration: workoutTime,
      };

      const { data: historyResult, error: historyError } = await supabase
        .from("workout_history")
        .insert([historyDataToInsert])
        .select()
        .single();

      if (historyError) throw historyError;

      const newHistoryId = historyResult.id;

      const logsToInsert = [];

      exercisesList.forEach((exercise) => {
        exercise.sets.forEach((set, index) => {
          if (set.isCompleted) {
            logsToInsert.push({
              history_id: newHistoryId,
              exercise_id: exercise.id,
              set_number: index + 1,
              weight: parseFloat(set.weight) || 0,
              reps: parseInt(set.reps) || 0,
              duration: set.durationDone || 0,
            });
          }
        });
      });

      if (logsToInsert.length > 0) {
        const { error: logsError } = await supabase
          .from("workout_logs")
          .insert(logsToInsert);

        if (logsError) throw logsError;
      }

      navigation.navigate("BottomTabNav");
    } catch (error) {
      console.error("Критична помилка збереження:", error.message);
      Alert.alert(
        "Помилка",
        "Не вдалося зберегти тренування. Перевірте з'єднання з інтернетом.",
      );
    }
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <View style={styles.centerWrapper}>
            <View style={styles.headerContainer}>
              <Image
                source={require("../assets/images/pattern-bg.png")}
                style={styles.backgroundImage}
                resizeMode="contain"
              />
              <Text style={styles.headerTitle}>Тренування завершено!</Text>
            </View>

            <View style={styles.content}>
              {/* блок 1 */}
              {/* блок 1 */}

              <View style={styles.card}>
                <View style={styles.statsRow}>
                  <Text style={styles.statsLabel}>час тренування:</Text>
                  <Text style={styles.statsValue}>{workoutTime}</Text>
                </View>

                <View style={styles.statsRow}>
                  <Text style={styles.statsLabel}>виконано вправ:</Text>
                  <Text style={styles.statsValue}>
                    {completedExercisesCount}
                  </Text>
                </View>

                {muscleGroups.length > 0 && (
                  <View style={styles.muscleGroupsContainer}>
                    {muscleGroups.map((item, index) => (
                      <View key={index} style={styles.muscleItemRow}>
                        <Text style={styles.statsLabel}>
                          {item.category.toLowerCase()}:
                        </Text>
                        <Text style={styles.statsValue}>{item.count}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>

              {/* блок 2 */}
              {/* блок 2 */}
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => weightInputRef.current?.focus()}
                style={styles.card}
              >
                <View style={styles.weightRow}>
                  <Text style={styles.weightLabel}>вага</Text>

                  <View style={styles.weightInputWrapper}>
                    <TextInput
                      ref={weightInputRef}
                      style={styles.weightInput}
                      value={bodyWeight}
                      onChangeText={setBodyWeight}
                      keyboardType="decimal-pad"
                      maxLength={5}
                      placeholder="0.0"
                      placeholderTextColor="#888"
                      cursorColor={Colors.accent}
                      selectionColor={Colors.accent}
                    />
                    <Text style={styles.weightUnit}>кг</Text>
                  </View>
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>

        <View style={styles.footer}>
          <PrimaryButton
            onPress={handleSaveWorkout}
            style={{ backgroundColor: "#FFFFFF" }}
            textStyle={{ color: "#000000", fontWeight: "bold" }}
          >
            завершити
          </PrimaryButton>
        </View>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1A1A1A",
  },
  headerContainer: {
    alignItems: "center",
    justifyContent: "center",
    height: 120,
    width: "100%",
    marginTop: 40,
    marginBottom: 40,
  },
  headerTitle: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "bold",
  },

  card: {
    backgroundColor: "#2A2A2A",
    borderRadius: 20,
    paddingHorizontal: 24,
    paddingVertical: 24,
    marginHorizontal: 20,
    marginBottom: 26,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginVertical: 10,
  },
  statsLabel: {
    color: "rgba(255, 255, 255, 0.7)",
    fontSize: 16,
  },
  statsValue: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "600",
  },
  muscleGroupsContainer: {
    justifyContent: "space-between",
    alignItems: "row",
    marginTop: 14,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.1)",
    paddingTop: 14,
    width: "100%",
  },
  muscleGroupsValue: {
    color: "#D4D425",
    fontSize: 16,
    fontWeight: "600",
    textAlign: "right",
    flex: 1,
    marginLeft: 20,
  },
  weightRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  weightLabel: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  weightInputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.3)",
    paddingBottom: 4,
    paddingHorizontal: 4,
  },
  weightInput: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "right",
    minWidth: 40,
    padding: 0,
  },
  weightUnit: {
    color: "rgba(255, 255, 255, 0.8)",
    fontSize: 16,
    marginLeft: 4,
    fontWeight: "500",
  },
  footer: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  backgroundImage: {
    position: "absolute",
    width: "120%",
    height: 130,
    zIndex: -1,
  },
  centerWrapper: {
    flex: 1,
    justifyContent: "center",
  },
  muscleItemRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
    justifyContent: "space-between",
  },
});

export default FinishWorkout;
