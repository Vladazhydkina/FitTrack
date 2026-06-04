import { useState } from "react";
import {
    Alert,
    Dimensions,
    Keyboard,
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    Text,
    TextInput,
    TouchableWithoutFeedback,
    View,
} from "react-native";
import PrimaryButton from "../components/PrimaryButton";
import Colors from "../constants/colors";
import { supabase } from "../supabase";

function InputPlanCode({ navigation }) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);

  const handleImportPlan = async () => {
    if (!code.trim()) {
      Alert.alert("Помилка", "Будь ласка, введіть код плану");
      return;
    }
    setLoading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const { data: origPlan, error: findError } = await supabase
        .from("training_plans")
        .select("*")
        .eq("share_code", code.trim().toUpperCase())
        .single();

      if (findError || !origPlan) {
        Alert.alert(
          "Помилка",
          "План із таким кодом не знайдено. Перевірте правильність вводу.",
        );
        return;
      }

      const { data: newPlan, error: createPlanError } = await supabase
        .from("training_plans")
        .insert([
          {
            title: origPlan.title,
            author_id: user.id,
            share_code: null,
            is_imported: true,
          },
        ])
        .select()
        .single();

      if (createPlanError) throw createPlanError;

      const { data: origExercises, error: fetchExError } = await supabase
        .from("plan_exercises")
        .select("*")
        .eq("plan_id", origPlan.id);

      if (fetchExError) throw fetchExError;

      if (origExercises && origExercises.length > 0) {
        const newExerciseLinks = origExercises.map((ex) => ({
          plan_id: newPlan.id,
          exercise_id: ex.exercise_id,
          sets: ex.sets,
          order_index: ex.order_index,
        }));

        const { error: bulkInsertError } = await supabase
          .from("plan_exercises")
          .insert(newExerciseLinks);

        if (bulkInsertError) throw bulkInsertError;
      }

      Alert.alert(
        "Успішно!",
        `План "${origPlan.title}" успішно додано до вашого списку!`,
      );
      navigation.goBack();
    } catch (error) {
      console.error("Помилка імпорту:", error.message);
      Alert.alert("Помилка", "Не вдалося імпортувати план тренувань");
    } finally {
      setLoading(false);
    }
  };

  return (
    <TouchableWithoutFeedback onPress={() => Keyboard.dismiss()}>
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={styles.inputContainer}>
          <View>
            <Text style={styles.text}>введіть код від вашого тренера</Text>
          </View>
          <View style={styles.textInputWrapper}>
            <TextInput
              style={styles.textInput}
              underlineColorAndroid="transparent"
              autoCapitalize="characters"
              autoCorrect={false}
              autoFocus={true}
              value={code}
              onChangeText={setCode}
              editable={!loading}
            />
          </View>

          <View>
            <PrimaryButton
              onPress={handleImportPlan}
              isLoading={loading}
              disabled={loading}
            >
              додати план
            </PrimaryButton>
          </View>
        </View>
      </KeyboardAvoidingView>
    </TouchableWithoutFeedback>
  );
}

export default InputPlanCode;

const deviceWidth = Dimensions.get("window").width;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    padding: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  inputContainer: {
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: Colors.lightDark,
    height: 200,
    padding: deviceWidth < 450 ? 12 : 25,
    marginTop: deviceWidth < 450 ? 15 : 30,
    marginHorizontal: 25,
    borderRadius: 20,
    maxWidth: "85%",
    width: 800,
  },
  text: {
    color: Colors.white,
    fontSize: 15,
    marginBottom: 10,
    marginTop: 10,
    textAlign: "center",
    fontWeight: "bold",
  },
  textInput: {
    width: "100%",
    fontSize: 20,
    color: Colors.white,
    paddingVertical: 10,
    fontWeight: "bold",
    textAlign: "center",
    alignItems: "center",
  },
  textInputWrapper: {
    width: "80%",
    maxWidth: 400,
    borderBlockColor: Colors.accent,
    borderBottomWidth: 2,
    textAlign: "center",
    marginBottom: 30,
  },
});
