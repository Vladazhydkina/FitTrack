import { Ionicons } from "@expo/vector-icons";
import {
  BottomSheetBackdrop,
  BottomSheetFlatList,
  BottomSheetModal,
} from "@gorhom/bottom-sheet";
import { useHeaderHeight } from "@react-navigation/elements";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  Alert,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import DraggableFlatList from "react-native-draggable-flatlist";
import ExerciseItem from "../components/ExerciseItem";
import PrimaryButton from "../components/PrimaryButton";
import Colors from "../constants/colors";
import { supabase } from "../supabase";

function AddExercice({ navigation, route }) {
  const headerHeight = useHeaderHeight();
  const bottomSheetModalRef = useRef(null);
  const planId = route.params?.planId;
  const [planExercises, setPlanExercises] = useState([]);
  const [allExercises, setAllExercises] = useState([]);
  const snapPoints = useMemo(() => ["50%", "90%"], []);
  const extraPadding = Platform.OS === "android" ? 50 : 20;
  const renderBackdrip = useCallback(
    (props) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        pressBehavior="close"
      />
    ),
    [],
  );

  const fetchPlanExercises = async () => {
    try {
      const { error, data } = await supabase
        .from("plan_exercises")
        .select("*, exercises(*)")
        .eq("plan_id", planId)
        .order("order_index", { ascending: true });
      if (error) throw error;
      setPlanExercises(data);
    } catch (error) {
      console.error("Помилка завантаження вправ: ", error.message);
    }
  };

  const handleReorder = async (newData) => {
    setPlanExercises(newData);

    try {
      const updates = newData.map((item, index) => ({
        id: item.id,
        plan_id: item.plan_id,
        exercise_id: item.exercise_id,
        sets: item.sets,
        order_index: index,
      }));

      const { error: upsertError } = await supabase
        .from("plan_exercises")
        .upsert(updates);

      if (upsertError) throw upsertError;
      console.log("Новий порядок успішно збережено!");
    } catch (error) {
      console.error("Помилка збереження порядку: ", error.message);
      fetchPlanExercises();
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchPlanExercises();
      fetchAllExercises();
    }, [planId]),
  );
  const fetchAllExercises = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { error, data } = await supabase
        .from("exercises")
        .select("*")
        .eq("is_deleted", false)
        .eq("user_id", user.id);

      if (error) throw error;
      setAllExercises(data);
    } catch (error) {
      console.error("Помилка: ", error.message);
    }
  };

  const addExerciseToPlan = async (exerciseId) => {
    try {
      const nextOrderIndex = planExercises.length;

      const { error } = await supabase.from("plan_exercises").insert([
        {
          plan_id: planId,
          exercise_id: exerciseId,
          order_index: nextOrderIndex,
          sets: 0,
        },
      ]);

      if (error) throw error;
      fetchPlanExercises();
    } catch (error) {
      console.error("Помилка: ", error.message);
    }
  };

  const handleDeleteExercise = async (id) => {
    Alert.alert(
      "Видалити вправу?",
      "Ви впевнені, що хочете видалити цю вправу з поточного плану тренувань?",
      [
        { text: "Скасувати", style: "cancel" },
        {
          text: "Видалити",
          style: "destructive",
          onPress: async () => {
            try {
              const { error } = await supabase
                .from("plan_exercises")
                .delete()
                .eq("id", id);

              if (error) throw error;

              console.log("Вправу успішно видалено з плану!");

              fetchPlanExercises();
            } catch (error) {
              console.error("Помилка видалення вправи:", error.message);
              Alert.alert("Помилка", "Не вдалося видалити вправу");
            }
          },
        },
      ],
    );
  };

  return (
    <View style={[styles.screen, { paddingTop: headerHeight + extraPadding }]}>
      <View style={styles.pageContent}>
        <View style={[styles.fullWidthButton, { paddingBottom: 25 }]}>
          <PrimaryButton
            onPress={() => {
              bottomSheetModalRef.current?.present();
            }}
          >
            додати вправу
          </PrimaryButton>
        </View>
        <DraggableFlatList
          onDragEnd={({ data }) => handleReorder(data)}
          contentContainerStyle={styles.exerciseContainer}
          data={planExercises}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item, drag, isActive }) => (
            <ExerciseItem
              onLongPress={drag}
              disabled={isActive}
              title={item.exercises?.name}
              onEdit={() =>
                navigation.navigate("CreateExercice", {
                  isEditing: true,
                  item: item,
                })
              }
              onDelete={() => handleDeleteExercise(item.id)}
            />
          )}
        />
      </View>
      <BottomSheetModal
        ref={bottomSheetModalRef}
        snapPoints={snapPoints}
        enablePanDownToClose={true}
        backgroundStyle={{ backgroundColor: Colors.gray }}
        backdropComponent={renderBackdrip}
      >
        <BottomSheetFlatList
          data={allExercises}
          extraData={planExercises}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.sheetContent, styles.listContainer]}
          ListHeaderComponent={
            <View>
              <PrimaryButton
                onPress={() => {
                  bottomSheetModalRef.current?.dismiss();
                  navigation.navigate("CreateExercice", {
                    planId: planId,
                    nextOrderIndex: planExercises.length,
                  });
                }}
              >
                створити нову вправу
              </PrimaryButton>
              {allExercises.length > 0 && (
                <Text style={styles.bottomSheetText}>усі вправи:</Text>
              )}
            </View>
          }
          renderItem={({ item }) => {
            const isAlreadyInPlan = planExercises.some(
              (planEx) => planEx.exercise_id === item.id,
            );
            return (
              <View style={styles.bottomSheetListItem}>
                <Text style={styles.bottomSheetListItemText}>{item.name}</Text>
                <TouchableOpacity
                  onPress={() => {
                    if (isAlreadyInPlan) {
                      return;
                    }
                    addExerciseToPlan(item.id);
                  }}
                >
                  <Ionicons
                    name={
                      isAlreadyInPlan
                        ? "checkmark-circle"
                        : "add-circle-outline"
                    }
                    color={Colors.accent}
                    size={25}
                  />
                </TouchableOpacity>
              </View>
            );
          }}
        />
      </BottomSheetModal>
    </View>
  );
}

export default AddExercice;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.mainDark,
  },
  fullWidthButton: {
    width: "100%",
  },
  sheetContent: {
    padding: 25,
    flex: 1,
  },
  pageContent: {
    flex: 1,
    padding: 10,
    alignItems: "center",
  },
  exerciseContainer: {
    width: "95%",
    alignSelf: "center",
  },
  bottomSheetText: {
    color: Colors.white,
    fontWeight: "bold",
    padding: 15,
  },
  bottomSheetListItem: {
    backgroundColor: Colors.lightDark,
    borderRadius: 20,
    padding: 20,
    marginBottom: 15,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  bottomSheetListItemText: {
    color: Colors.mainLight,
    fontWeight: "bold",
  },
});
