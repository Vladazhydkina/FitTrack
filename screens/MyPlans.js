import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import { useHeaderHeight } from "@react-navigation/elements";
import { useFocusEffect } from "@react-navigation/native";
import * as Clipboard from "expo-clipboard";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  Alert,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import PlanCard from "../components/PlanCard";
import PrimaryButton from "../components/PrimaryButton";
import WorkoutCard from "../components/WorkoutCard";
import Colors from "../constants/colors";
import { supabase } from "../supabase";

function MyPlans({ navigation }) {
  const headerHeight = useHeaderHeight();
  const extraPadding = Platform.OS === "android" ? 50 : 20;
  const bottomSheetModalRef = useRef(null);
  const optionsBottomSheetRef = useRef(null);
  const [userRole, setUserRole] = useState(null);
  const [plans, setPlans] = useState([]);
  const snapPoints = useMemo(() => ["30%", "40%"], []);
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

  const fetchPlans = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (!profileError && profile) {
        setUserRole(profile.role);
      }

      const { error, data } = await supabase
        .from("training_plans")
        .select("*")
        .eq("author_id", user.id);

      if (error) throw error;

      setPlans(data);
    } catch (error) {
      console.error("Помилка: ", error.message);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchPlans();
    }, []),
  );

  const handleDeletePlan = async (plan) => {
    if (!plan) return;

    Alert.alert(
      "Видалення плану",
      "Ви впевнені, що хочете видалити цей план? Історія тренувань та статистика залишаться незмінними.",
      [
        { text: "Скасувати", style: "cancel" },
        {
          text: "Видалити",
          style: "destructive",
          onPress: async () => {
            try {
              const { error: linkError } = await supabase
                .from("plan_exercises")
                .delete()
                .eq("plan_id", plan.id);

              if (linkError) throw linkError;

              const { error: planError } = await supabase
                .from("training_plans")
                .delete()
                .eq("id", plan.id);

              if (planError) throw planError;

              fetchPlans();
              Alert.alert("Успішно", "План видалено");
            } catch (error) {
              console.error("Помилка видалення:", error.message);
              Alert.alert("Помилка", "Не вдалося видалити план");
            }
          },
        },
      ],
    );
  };

  const handleAddPlanPress = () => {
    console.log(
      "Клікнули 'додати'. Поточна роль у стейті:",
      userRole,
      "Тип ролі:",
      typeof userRole,
    );

    if (userRole === "trainer") {
      navigation.navigate("PlanName");
    } else {
      bottomSheetModalRef.current?.present();
    }
  };

  return (
    <View style={[styles.screen, { paddingTop: headerHeight + extraPadding }]}>
      <WorkoutCard
        title="новий план тренувань"
        buttonText="додати"
        buttonLink={handleAddPlanPress}
      />

      {plans.length === 0 ? (
        <Text style={styles.text}>
          *тут відображатимуться ваші плани тренувань*
        </Text>
      ) : (
        <FlatList
          style={{ width: "85%" }}
          data={plans}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <PlanCard
              title={item.title}
              userRole={userRole}
              isImported={item.is_imported}
              onStart={() => {
                navigation.navigate("ActiveWorkout", {
                  planId: item.id,
                  planTitle: item.title,
                });
              }}
              onEdit={() => {
                navigation.navigate("AddExercice", { planId: item.id });
              }}
              onCopyCode={async () => {
                const realCode = item.share_code;
                if (realCode) {
                  await Clipboard.setStringAsync(realCode);
                  Alert.alert("Успішно", `Код плану ${realCode} скопійовано!`);
                }
              }}
              onDelete={() => {
                handleDeletePlan(item);
              }}
            />
          )}
        />
      )}

      <BottomSheetModal
        ref={bottomSheetModalRef}
        snapPoints={snapPoints}
        enablePanDownToClose={true}
        index={0}
        backgroundStyle={{ backgroundColor: Colors.gray }}
        backdropComponent={renderBackdrip}
      >
        <BottomSheetView style={styles.sheetContent}>
          <Text style={styles.sheetTitle}>Оберіть тип плану</Text>

          <PrimaryButton
            onPress={() => {
              bottomSheetModalRef.current?.dismiss();
              navigation.navigate("PlanName");
            }}
          >
            створити cвій план
          </PrimaryButton>

          <View style={{ height: 16 }} />

          <PrimaryButton
            onPress={() => {
              bottomSheetModalRef.current?.dismiss();
              navigation.navigate("InputPlanCode");
            }}
          >
            додати план від тренера
          </PrimaryButton>
          <View style={{ height: 16 }} />
        </BottomSheetView>
      </BottomSheetModal>
    </View>
  );
}

export default MyPlans;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    padding: 10,
    alignItems: "center",
  },
  text: {
    color: Colors.mainLight,
    textAlign: "center",
    paddingVertical: 50,
    fontWeight: "bold",
    fontSize: 12,
    marginBottom: 10,
    marginTop: 10,
    opacity: 0.7,
  },
  sheetTitle: {
    color: Colors.white,
    fontSize: 18,
    fontWeight: "600",
    textAlign: "center",
    marginBottom: 24,
  },
  sheetContent: {
    padding: 20,
  },
});
