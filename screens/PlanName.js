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

function PlanName({ navigation }) {
  const [planName, setPlanName] = useState("");

  const generateShareCode = () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let code = "";
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  };

  const handleCreatePlan = async () => {
    if (!planName.trim()) {
      Alert.alert("Помилка", "Будь ласка, введіть назву вашого плану");
      return;
    }

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const newShareCode = generateShareCode();

      const { error, data } = await supabase
        .from("training_plans")
        .insert([
          { title: planName, author_id: user.id, share_code: newShareCode },
        ])
        .select();

      if (error) throw error;
      const createdPlan = data[0];

      navigation.navigate("AddExercice", { planId: createdPlan.id });
    } catch (error) {
      console.error("Помилка створення плану:", error.message);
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
            <Text style={styles.text}>введіть назву вашого плану</Text>
          </View>
          <View style={styles.textInputWrapper}>
            <TextInput
              style={styles.textInput}
              underlineColorAndroid="transparent"
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={40}
              autoFocus={true}
              value={planName}
              onChangeText={setPlanName}
            />
          </View>

          <View>
            <PrimaryButton onPress={handleCreatePlan}>далі</PrimaryButton>
          </View>
        </View>
      </KeyboardAvoidingView>
    </TouchableWithoutFeedback>
  );
}

export default PlanName;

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
