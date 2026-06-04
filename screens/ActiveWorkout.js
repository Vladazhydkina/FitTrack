import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Image,
    Keyboard,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    TouchableWithoutFeedback,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import PrimaryButton from "../components/PrimaryButton";
import Colors from "../constants/colors";
import { supabase } from "../supabase";

function ActiveWorkout({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const extraPadding = 20;
  const { planId } = route.params || {};
  const [workoutSeconds, setWorkoutSeconds] = useState(0);
  const [isNoteExpanded, setIsNoteExpanded] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [exercisesList, setExercisesList] = useState([]);
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [currentSetIndex, setCurrentSetIndex] = useState(0);
  const [isResting, setIsResting] = useState(false);
  const [restSeconds, setRestSeconds] = useState(60);
  const restTimerRef = useRef(null);
  const [setTimerSeconds, setSetTimerSeconds] = useState(0);
  const [isSetTimerRunning, setIsSetTimerRunning] = useState(false);
  const setTimerRef = useRef(null);
  const [weight, setWeight] = useState("50");
  const [reps, setReps] = useState("15");

  const stateRef = useRef();
  useEffect(() => {
    stateRef.current = {
      exercisesList,
      currentExerciseIndex,
      currentSetIndex,
      weight,
      reps,
    };
  });

  useEffect(() => {
    if (isSetTimerRunning && !isResting) {
      setTimerRef.current = setInterval(() => {
        setSetTimerSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      if (setTimerRef.current) clearInterval(setTimerRef.current);
    }
    return () => {
      if (setTimerRef.current) clearInterval(setTimerRef.current);
    };
  }, [isSetTimerRunning, isResting]);

  useEffect(() => {
    fetchWorkoutData();
  }, [planId]);

  const fetchWorkoutData = async () => {
    try {
      setIsLoading(true);

      const { data, error } = await supabase
        .from("plan_exercises")
        .select(
          `
          id,
          order_index,
          sets,
          exercises (
            id,
            name,
            description,
            current_weight,
            current_reps,
            weight_unit,
            muscle_group,
            exercise_type,   
            current_duration,
            duration_unit   
          )
        `,
        )
        .eq("plan_id", planId)
        .order("order_index", { ascending: true });

      if (error) throw error;

      if (data && data.length > 0) {
        const formattedExercises = data.map((item) => {
          const setsCount = item.sets && item.sets > 0 ? item.sets : 3;

          let exerciseDetails = null;
          if (item.exercises) {
            if (Array.isArray(item.exercises)) {
              exerciseDetails = item.exercises[0];
            } else {
              exerciseDetails = item.exercises;
            }
          }

          const generatedSets = Array.from({ length: setsCount }).map(() => ({
            weight: exerciseDetails?.current_weight
              ? String(exerciseDetails.current_weight)
              : "0",
            reps: exerciseDetails?.current_reps
              ? String(exerciseDetails.current_reps)
              : "10",
            durationDone: 0,
            isCompleted: false,
          }));

          return {
            id: exerciseDetails?.id || item.id,
            name: exerciseDetails?.name || "Невідома вправа",
            note: exerciseDetails?.description || "",
            weightUnit: exerciseDetails?.weight_unit || "кг",
            category: exerciseDetails?.muscle_group || "Інше",
            type: exerciseDetails?.exercise_type || "strength",
            targetDuration: exerciseDetails?.current_duration || 0,
            durationUnit: exerciseDetails?.duration_unit || "хв",

            sets: generatedSets,
          };
        });

        setExercisesList(formattedExercises);

        //  початкові зн для екрана з першого підходу
        if (
          formattedExercises[0] &&
          formattedExercises[0].sets &&
          formattedExercises[0].sets.length > 0
        ) {
          setWeight(formattedExercises[0].sets[0].weight);
          setReps(formattedExercises[0].sets[0].reps);
        } else {
          setWeight("0");
          setReps("10");
        }
      } else {
        Alert.alert("Увага", "У цьому плані немає вправ!");
        navigation.goBack();
      }
    } catch (error) {
      console.log("Помилка:", error);
      Alert.alert("Помилка", "Не вдалося завантажити тренування!");
    } finally {
      setIsLoading(false);
    }
  };

  const increaseWeight = () =>
    setWeight((prev) => (parseFloat(prev || 0) + 1).toString());
  const decreaseWeight = () =>
    setWeight((prev) => Math.max(0, parseFloat(prev || 0) - 1).toString());

  const increaseReps = () =>
    setReps((prev) => (parseInt(prev || 0) + 1).toString());
  const decreaseReps = () =>
    setReps((prev) => Math.max(0, parseInt(prev || 0) - 1).toString());

  useEffect(() => {
    const timerInterval = setInterval(() => {
      setWorkoutSeconds((prevSeconds) => prevSeconds + 1);
    }, 1000);
    return () => clearInterval(timerInterval);
  }, []);

  const formatTime = (totalSeconds) => {
    const h = Math.floor(totalSeconds / 3600)
      .toString()
      .padStart(2, "0");
    const m = Math.floor((totalSeconds % 3600) / 60)
      .toString()
      .padStart(2, "0");
    const s = (totalSeconds % 60).toString().padStart(2, "0");

    if (h === "00") {
      return `${m}:${s}`;
    }
    return `${h}:${m}:${s}`;
  };

  const handleFinishSet = () => {
    const updatedList = [...exercisesList];
    const currentEx = updatedList[currentExerciseIndex];

    currentEx.sets[currentSetIndex] = {
      ...currentEx.sets[currentSetIndex],
      weight: weight,
      reps: reps,
      isCompleted: true,
      durationDone: setTimerSeconds,
    };

    for (let i = currentSetIndex + 1; i < currentEx.sets.length; i++) {
      if (!currentEx.sets[i].isCompleted) {
        currentEx.sets[i].weight = weight;
        currentEx.sets[i].reps = reps;
      }
    }

    setExercisesList(updatedList);
    setIsResting(true);
    setRestSeconds(60);

    restTimerRef.current = setInterval(() => {
      setRestSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(restTimerRef.current);
          handleRestFinished();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleRestFinished = () => {
    setIsResting(false);
    clearInterval(restTimerRef.current);

    const {
      exercisesList: latestList,
      currentExerciseIndex: curExIdx,
      currentSetIndex: curSetIdx,
      weight: curWeight,
      reps: curReps,
    } = stateRef.current;

    const currentEx = latestList[curExIdx];

    setIsResting(false);
    clearInterval(restTimerRef.current);

    setSetTimerSeconds(0);
    setIsSetTimerRunning(false);

    if (curSetIdx < currentEx.sets.length - 1) {
      const nextSetIdx = curSetIdx + 1;
      setCurrentSetIndex(nextSetIdx);

      setWeight(currentEx.sets[nextSetIdx]?.weight || curWeight);
      setReps(currentEx.sets[nextSetIdx]?.reps || curReps);
    } else {
      handleNextExercise();
    }
  };

  useEffect(() => {
    return () => {
      if (restTimerRef.current) clearInterval(restTimerRef.current);
    };
  }, []);

  const handleNextExercise = () => {
    const { exercisesList: latestList, currentExerciseIndex: curExIdx } =
      stateRef.current;

    if (curExIdx < latestList.length - 1) {
      const nextExIdx = curExIdx + 1;
      const nextEx = latestList[nextExIdx];

      setSetTimerSeconds(0);
      setIsSetTimerRunning(false);

      const firstUncompletedIdx = nextEx.sets.findIndex((s) => !s.isCompleted);
      const targetSetIdx = firstUncompletedIdx !== -1 ? firstUncompletedIdx : 0;

      setCurrentExerciseIndex(nextExIdx);
      setCurrentSetIndex(targetSetIdx);

      setWeight(nextEx.sets[targetSetIdx]?.weight || "0");
      setReps(nextEx.sets[targetSetIdx]?.reps || "10");
    } else {
      navigation.navigate("FinishWorkout", {
        exercisesList: exercisesList,
        workoutTime: formatTime(workoutSeconds),
        planId: planId,
      });
    }
  };

  // додавання ще одного підходу
  const handleAddSet = () => {
    const updatedList = [...exercisesList];
    const currentEx = updatedList[currentExerciseIndex];
    const lastSet = currentEx.sets[currentEx.sets.length - 1];

    currentEx.sets.push({
      weight: lastSet?.weight || "0",
      reps: lastSet?.reps || "10",
      durationDone: 0,
      isCompleted: false,
    });
    setExercisesList(updatedList);
  };

  const handlePostponeExercise = () => {
    setSetTimerSeconds(0);
    setIsSetTimerRunning(false);
    if (exercisesList.length <= 1) {
      Alert.alert(
        "Інфо",
        "Це єдина вправа у тренуванні, її не можна відкласти.",
      );
      return;
    }

    const updatedList = [...exercisesList];

    updatedList[currentExerciseIndex].sets[currentSetIndex] = {
      ...updatedList[currentExerciseIndex].sets[currentSetIndex],
      weight: weight,
      reps: reps,
    };

    const [postponed] = updatedList.splice(currentExerciseIndex, 1);
    updatedList.push(postponed);
    const nextEx = updatedList[currentExerciseIndex];
    const firstUncompletedIdx = nextEx.sets.findIndex((s) => !s.isCompleted);
    const targetSetIdx = firstUncompletedIdx !== -1 ? firstUncompletedIdx : 0;

    setExercisesList(updatedList);
    setCurrentSetIndex(targetSetIdx);
    setWeight(nextEx.sets[targetSetIdx]?.weight || "0");
    setReps(nextEx.sets[targetSetIdx]?.reps || "10");
  };

  const handleSkipExercise = () => {
    const completedSetsCount =
      currentExercise?.sets?.filter((s) => s.isCompleted).length || 0;
    const totalSetsCount = currentExercise?.sets?.length || 0;

    if (completedSetsCount > 0) {
      // користувач уже щось зробив і хоче завершити вправу раніше
      Alert.alert(
        "Завершити вправу достроково?",
        `Ви виконали ${completedSetsCount} з ${totalSetsCount} підходів. Поточні результати будуть збережені в історії, а решта підходів — скасовані.`,
        [
          {
            text: "Назад",
            style: "cancel",
          },
          {
            text: "Завершити вправу",
            style: "default",
            onPress: () => handleNextExercise(),
          },
        ],
      );
    } else {
      // користувач взагалі не починав вправу й хоче її пропустити
      Alert.alert(
        "Пропустити вправу?",
        `Ви дійсно хочете повністю пропустити вправу "${currentExercise?.name}"? Вона не буде врахована в цьому тренуванні.`,
        [
          {
            text: "Ні",
            style: "cancel",
          },
          {
            text: "Так, пропустити",
            style: "destructive",
            onPress: () => handleNextExercise(),
          },
        ],
      );
    }
  };

  const handleHomePress = () => {
    Alert.alert(
      "Перервати тренування?",
      "Ви дійсно хочете залишити екран тренування?",
      [
        {
          text: "Ні",
          style: "cancel",
        },
        {
          text: "Так",
          style: "destructive",
          onPress: () => {
            Alert.alert(
              "Зберегти результати сесії?",
              "Бажаєте зберегти вже виконані підходи в історію чи видалити це тренування повністю?",
              [
                {
                  text: "Назад",
                  style: "cancel",
                },
                {
                  text: "Видалити",
                  style: "destructive",
                  onPress: () => {
                    console.log("Тренування скасовано, дані не збережено");
                    navigation.goBack();
                  },
                },
                {
                  text: "Зберегти",
                  onPress: () => {
                    console.log(
                      "Тренування перервано, перехід на екран завершення",
                    );

                    navigation.navigate("FinishWorkout", {
                      exercisesList: exercisesList,
                      workoutTime: formatTime(workoutSeconds),
                      planId: planId,
                    });
                  },
                },
              ],
            );
          },
        },
      ],
    );
  };

  if (isLoading || !exercisesList || exercisesList.length === 0) {
    return (
      <View
        style={[
          styles.container,
          { justifyContent: "center", alignItems: "center" },
        ]}
      >
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  const currentExercise = exercisesList[currentExerciseIndex];

  if (!currentExercise) {
    return (
      <View
        style={[
          styles.container,
          { justifyContent: "center", alignItems: "center" },
        ]}
      >
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  // таймер
  const targetVal = currentExercise?.targetDuration || 0;
  const targetSecondsTotal =
    currentExercise?.durationUnit === "год"
      ? targetVal * 3600
      : currentExercise?.durationUnit === "хв"
        ? targetVal * 60
        : targetVal;

  const isOvertime = setTimerSeconds >= targetSecondsTotal;
  const displaySeconds = isOvertime
    ? setTimerSeconds
    : targetSecondsTotal - setTimerSeconds;

  const isLastSet =
    currentSetIndex === (currentExercise?.sets?.length || 1) - 1;
  const nextSetData = !isLastSet
    ? currentExercise?.sets?.[currentSetIndex + 1]
    : null;

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <View
        style={[styles.container, { paddingTop: insets.top + extraPadding }]}
      >
        <View style={styles.header}>
          <Image
            source={require("../assets/images/pattern-bg.png")}
            style={styles.headerPattern}
            resizeMode="contain"
          />
          <View style={styles.headerCenter}>
            <Text style={styles.timerText}>{formatTime(workoutSeconds)}</Text>
            <Text
              style={styles.exerciseName}
              numberOfLines={2}
              adjustsFontSizeToFit={true}
              minimumFontScale={0.7}
            >
              {currentExercise?.name || "Завантаження..."}
            </Text>

            {currentExercise?.note !== "" && (
              <Text
                style={styles.exerciseNote}
                numberOfLines={isNoteExpanded ? undefined : 3}
                onPress={() => setIsNoteExpanded(!isNoteExpanded)}
              >
                {currentExercise.note}
              </Text>
            )}
          </View>
          <TouchableOpacity style={styles.homeButton} onPress={handleHomePress}>
            <Ionicons name="home-outline" size={28} color={Colors.gray} />
          </TouchableOpacity>
        </View>

        {/* картка */}
        <View style={styles.card}>
          {isResting ? (
            <View style={{ alignItems: "center", paddingVertical: 40 }}>
              <Text
                style={[styles.inputLabel, { fontSize: 18, marginBottom: 50 }]}
              >
                відпочинок!
              </Text>
              <Text
                style={{
                  color: Colors.mainLight,
                  fontSize: 44,
                  fontWeight: "700",
                }}
              >
                {formatTime(restSeconds)}
              </Text>
            </View>
          ) : (
            <>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  alignSelf: "center",
                }}
              >
                <Text
                  style={[
                    styles.setCounterText,
                    { marginBottom: 5, includeFontPadding: false },
                  ]}
                >
                  підхід {currentSetIndex + 1} з{" "}
                  {currentExercise?.sets?.length || 0}
                </Text>

                {isLastSet && (
                  <TouchableOpacity
                    onPress={handleAddSet}
                    style={{
                      marginLeft: 8,
                      justifyContent: "center",
                      alignItems: "center",
                    }}
                  >
                    <Ionicons
                      name="add-circle-outline"
                      size={24}
                      color={Colors.accent}
                    />
                  </TouchableOpacity>
                )}
              </View>

              {currentExercise?.type === "time" ? (
                <View style={{ alignItems: "center", marginVertical: 20 }}>
                  <Text
                    style={{
                      fontSize: 64,
                      color: isOvertime ? Colors.accent : Colors.mainLight,
                      marginBottom: 20,
                    }}
                  >
                    {isOvertime ? "+" : ""}
                    {formatTime(displaySeconds)}
                  </Text>

                  <PrimaryButton
                    onPress={() => setIsSetTimerRunning(!isSetTimerRunning)}
                    style={{
                      backgroundColor: isSetTimerRunning
                        ? Colors.lightDark
                        : Colors.transparentAccent,
                      borderWidth: 1,
                      borderColor: isSetTimerRunning
                        ? Colors.red
                        : Colors.accent,
                      paddingHorizontal: 40,
                      paddingVertical: 7,
                      borderRadius: 30,
                      alignSelf: "center",
                    }}
                    textStyle={{
                      color: isSetTimerRunning ? Colors.red : Colors.accent,
                      fontSize: 18,
                      fontWeight: "bold",
                    }}
                    mode="flat"
                  >
                    {isSetTimerRunning ? "пауза" : "старт"}
                  </PrimaryButton>
                </View>
              ) : (
                <>
                  {/* Вага */}
                  <View style={styles.inputRow}>
                    <Text style={styles.inputLabel}>
                      вага [{currentExercise?.weightUnit || "кг"}]
                    </Text>
                    <View style={styles.controlsContainer}>
                      <TouchableOpacity onPress={decreaseWeight}>
                        <Ionicons
                          name="remove-circle-outline"
                          size={36}
                          color={Colors.accent}
                        />
                      </TouchableOpacity>
                      <TextInput
                        style={styles.valueText}
                        value={weight}
                        onChangeText={setWeight}
                        keyboardType="numeric"
                        maxLength={5}
                        cursorColor={Colors.accent}
                        selectionColor={Colors.accent}
                        onBlur={() => {
                          if (weight === "") {
                            setWeight(
                              currentExercise?.sets?.[currentSetIndex]
                                ?.weight || "0",
                            );
                          }
                        }}
                      />
                      <TouchableOpacity onPress={increaseWeight}>
                        <Ionicons
                          name="add-circle-outline"
                          size={36}
                          color={Colors.accent}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Повтори */}
                  <View style={styles.inputRow}>
                    <Text style={styles.inputLabel}>повтори</Text>
                    <View style={styles.controlsContainer}>
                      <TouchableOpacity onPress={decreaseReps}>
                        <Ionicons
                          name="remove-circle-outline"
                          size={36}
                          color={Colors.accent}
                        />
                      </TouchableOpacity>
                      <TextInput
                        style={styles.valueText}
                        value={reps}
                        onChangeText={setReps}
                        keyboardType="numeric"
                        maxLength={3}
                        cursorColor={Colors.accent}
                        selectionColor={Colors.accent}
                        onBlur={() => {
                          if (reps === "") {
                            setReps(
                              currentExercise?.sets?.[currentSetIndex]?.reps ||
                                "10",
                            );
                          }
                        }}
                      />
                      <TouchableOpacity onPress={increaseReps}>
                        <Ionicons
                          name="add-circle-outline"
                          size={36}
                          color={Colors.accent}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                </>
              )}

              {/* підказка наступного підходу */}
              <View style={styles.nextSetHintContainer}>
                <Text style={styles.nextSetHintText}>
                  {isLastSet
                    ? "Фінальний підхід у цій вправі"
                    : currentExercise?.type === "time"
                      ? `наступний підхід: тривалість ${currentExercise?.targetDuration || "0"} ${currentExercise?.durationUnit || "хв"}`
                      : `наступний підхід: вага ${nextSetData?.weight || "0"} кг, повтори ${nextSetData?.reps || "0"}`}
                </Text>
              </View>
            </>
          )}
        </View>

        <View style={styles.actionButtonsContainer}>
          <PrimaryButton
            style={styles.primaryButton}
            textStyle={styles.primaryButtonText}
            mode="flat"
            onPress={isResting ? handleRestFinished : handleFinishSet}
          >
            {isResting ? "пропустити відпочинок" : "завершити підхід"}
          </PrimaryButton>
          <View style={styles.secondaryButtonsRow}>
            <PrimaryButton
              style={styles.secondaryButton}
              textStyle={styles.secondaryButtonText}
              mode="flat"
              onPress={handlePostponeExercise}
            >
              відкласти
            </PrimaryButton>
            <PrimaryButton
              style={styles.secondaryButton}
              textStyle={[
                styles.secondaryButtonText,
                {
                  fontSize: currentExercise?.sets?.some((s) => s.isCompleted)
                    ? 12
                    : 14,
                },
              ]}
              mode="flat"
              onPress={handleSkipExercise}
            >
              {currentExercise?.sets?.some((s) => s.isCompleted)
                ? "завершити вправу"
                : "не виконувати"}
            </PrimaryButton>
          </View>
        </View>
      </View>
    </TouchableWithoutFeedback>
  );
}

export default ActiveWorkout;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    justifyContent: "space-between",
  },
  headerPattern: {
    position: "absolute",
    width: "120%",
    height: 130,
    top: 0,
    zIndex: -1,
  },
  header: {
    marginTop: 20,
    position: "relative",
    alignItems: "center",
    minHeight: 180,
  },
  headerCenter: {
    alignItems: "center",
    width: "90%",
  },
  timerText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: "500",
  },
  exerciseName: {
    color: Colors.mainLight,
    fontSize: 28,
    fontWeight: "600",
    marginTop: 25,
    textAlign: "center",
    paddingHorizontal: 10,
  },
  exerciseNote: {
    color: Colors.white,
    fontSize: 14,
    textAlign: "center",
    opacity: 0.8,
    marginTop: 40,
    marginBottom: 10,
  },
  homeButton: {
    position: "absolute",
    right: 0,
    top: 0,
  },
  card: {
    backgroundColor: Colors.lightDark,
    justifyContent: "space-between",
    borderRadius: 20,
    padding: 24,
    marginTop: 0,
    marginBottom: 50,
    paddingVertical: 24,
    minHeight: 350,
  },
  setCounterText: {
    color: "#FFFFFF",
    fontSize: 14,
    textAlign: "center",
    marginBottom: 30,
    opacity: 0.8,
  },
  inputRow: {
    alignItems: "center",
    marginBottom: 30,
  },
  inputLabel: {
    color: Colors.mainLight,
    fontSize: 14,
    marginBottom: 10,
  },
  controlsContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
  valueText: {
    color: "#FFFFFF",
    fontSize: 48,
    fontWeight: "600",
    marginHorizontal: 20,
    width: 110,
    textAlign: "center",
  },
  nextSetHintContainer: {
    marginTop: 20,
    alignItems: "center",
  },
  nextSetHintText: {
    color: Colors.mainLight,
    fontSize: 12,
  },
  actionButtonsContainer: {
    marginBottom: 20,
  },
  primaryButton: {
    backgroundColor: Colors.mainLight,
    borderRadius: 30,
    marginBottom: 16,
    margin: 0,
  },
  primaryButtonText: {
    color: Colors.black,
    fontSize: 16,
    fontWeight: "700",
    paddingVertical: 4,
  },
  secondaryButtonsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  secondaryButton: {
    backgroundColor: Colors.mainLight,
    borderRadius: 30,
    margin: 0,
    flex: 0.48,
  },
  secondaryButtonText: {
    color: Colors.black,
    fontSize: 14,
    fontWeight: "600",
  },
});
