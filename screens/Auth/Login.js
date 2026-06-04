import { useHeaderHeight } from "@react-navigation/elements";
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
import PrimaryButton from "../../components/PrimaryButton";
import Colors from "../../constants/colors";
import { supabase } from "../../supabase";

function Login({ navigation }) {
  const [enteredEmail, setEnteredEmail] = useState("");
  const [enteredPassword, setEnteredPassword] = useState("");
  const headerHeight = useHeaderHeight();
  const [isLoading, setIsLoading] = useState(false);

  async function submitHandler() {
    const emailIsValid =
      enteredEmail.includes("@") && enteredEmail.includes(".");
    const passwordIsValid = enteredPassword.length >= 6;

    if (!emailIsValid || !passwordIsValid) {
      Alert.alert("помилка вводу", "введіть правильні дані!");
      return;
    }
    setIsLoading(true);

    const { data, error } = await supabase.auth.signInWithPassword({
      email: enteredEmail,
      password: enteredPassword,
    });

    setIsLoading(false);

    if (error) {
      Alert.alert("Помилка!", error.message);
    } else {
      console.log("Успішний вхід! Дані сесії:", data.session);
    }
  }

  return (
    <TouchableWithoutFeedback onPress={() => Keyboard.dismiss()}>
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <Text style={styles.textTop}>З поверненням!</Text>
        <View style={styles.inputContainer}>
          <View>
            <Text style={styles.text}>введіть ваш email:</Text>
          </View>

          <View style={styles.textInputWrapper}>
            <TextInput
              value={enteredEmail}
              onChangeText={setEnteredEmail}
              style={styles.textInput}
              underlineColorAndroid="transparent"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoFocus={true}
            />
          </View>

          <Text style={styles.text}>введіть ваш пароль:</Text>

          <View style={[styles.textInputWrapper, { marginBottom: 5 }]}>
            <TextInput
              value={enteredPassword}
              onChangeText={setEnteredPassword}
              style={styles.textInput}
              underlineColorAndroid="transparent"
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry={true}
            />
          </View>

          <View style={styles.fullWidthButton}>
            <PrimaryButton onPress={submitHandler} isLoading={isLoading}>
              Увійти
            </PrimaryButton>
          </View>

          <PrimaryButton
            mode="flat"
            style={styles.tinyButtonContainer}
            textStyle={styles.tinyButtonText}
            onPress={() => navigation.navigate("Register")}
          >
            Ще не з нами? Зареєструйтесь!
          </PrimaryButton>
        </View>
      </KeyboardAvoidingView>
    </TouchableWithoutFeedback>
  );
}

export default Login;

const deviceWidth = Dimensions.get("window").width;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    padding: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  inputContainer: {
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: Colors.lightDark,
    minheight: 400,
    paddingTop: deviceWidth < 450 ? 12 : 25,
    paddingHorizontal: deviceWidth < 450 ? 12 : 25,
    marginTop: deviceWidth < 450 ? 15 : 30,
    marginHorizontal: 25,
    borderRadius: 20,
    maxWidth: "85%",
    width: 800,
  },
  text: {
    color: Colors.white,
    fontSize: 15,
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
  tinyButtonText: {
    color: Colors.mainLight,
    textDecorationLine: "underline",
  },
  tinyButtonContainer: {
    marginTop: 20,
  },
  textTop: {
    color: Colors.white,
    fontSize: 32,
    marginBottom: 10,
    marginTop: 10,
    textAlign: "center",
    fontWeight: "bold",
  },
  passwordButtton: {
    marginBottom: 30,
  },
  fullWidthButton: {
    width: "100%",
  },
});
