import { useHeaderHeight } from "@react-navigation/elements";
import { useRef, useState } from "react";
import {
  Alert,
  Dimensions,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import PrimaryButton from "../../components/PrimaryButton";
import Colors from "../../constants/colors";
import { supabase } from "../../supabase";

function Register({ navigation }) {
  const [enteredEmail, setEnteredEmail] = useState("");
  const [enteredPassword, setEnteredPassword] = useState("");
  const [enteredName, setEnteredName] = useState("");
  const [enteredConfirmPassword, setEnteredConfirmPassword] = useState("");
  const headerHeight = useHeaderHeight();
  const [isLoading, setIsLoading] = useState(false);
  const [role, setRole] = useState("athlete");
  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const passwordConfirmRef = useRef(null);

  async function submitHandler() {
    const emailIsValid =
      enteredEmail.includes("@") && enteredEmail.includes(".");
    const passwordIsValid = enteredPassword.length >= 6;

    if (!emailIsValid || !passwordIsValid) {
      Alert.alert("помилка вводу", "введіть правильні дані!");
      return;
    }
    setIsLoading(true);

    setTimeout(() => {
      setIsLoading(false);
      console.log("Успішний вхід:", enteredEmail);
    }, 2000);

    if (enteredPassword !== enteredConfirmPassword) {
      Alert.alert("Помилка!", "Паролі не збігаються");
      return;
    }

    const { data, error } = await supabase.auth.signUp({
      email: enteredEmail,
      password: enteredPassword,
      options: {
        data: {
          full_name: enteredName,
          role: role,
        },
      },
    });

    setIsLoading(false);

    if (error) {
      Alert.alert("Помилка!", error.message);
    } else {
      Alert.alert("Успіх!", "перевірте пошту для підтвердження реєстрації");
      navigation.navigate("Login");
    }
  }

  return (
    <TouchableWithoutFeedback onPress={() => Keyboard.dismiss()}>
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            alignItems: "center",
            justifyContent: "center",
            padding: 10,
          }}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.textTop}>Створіть акаунт</Text>
          <View style={styles.inputContainer}>
            <View style={styles.roleContainer}>
              <Pressable
                onPress={() => setRole("athlete")}
                style={[
                  styles.roleButton,
                  role === "athlete"
                    ? styles.activeButton
                    : styles.inactiveButton,
                ]}
              >
                <Text style={styles.roleButtonText}>Спортсмен</Text>
              </Pressable>
              <Pressable
                onPress={() => setRole("trainer")}
                style={[
                  styles.roleButton,
                  role === "trainer"
                    ? styles.activeButton
                    : styles.inactiveButton,
                ]}
              >
                <Text style={styles.roleButtonText}>Тренер</Text>
              </Pressable>
            </View>

            <View>
              <Text style={styles.text}>введіть ваше імʼя:</Text>
            </View>

            <View style={styles.textInputWrapper}>
              <TextInput
                value={enteredName}
                onChangeText={setEnteredName}
                style={styles.textInput}
                underlineColorAndroid="transparent"
                autoCapitalize="words"
                autoCorrect={false}
                autoFocus={true}
                textContentType="name"
                autoComplete="name"
                returnKeyType="next"
                onSubmitEditing={() => emailRef.current.focus()}
                blurOnSubmit={false}
              />
            </View>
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
                textContentType="emailAddress"
                autoComplete="email"
                returnKeyType="next"
                ref={emailRef}
                onSubmitEditing={() => passwordRef.current.focus()}
                blurOnSubmit={false}
              />
            </View>

            <Text style={styles.text}>введіть ваш пароль:</Text>

            <View style={styles.textInputWrapper}>
              <TextInput
                value={enteredPassword}
                onChangeText={setEnteredPassword}
                style={styles.textInput}
                underlineColorAndroid="transparent"
                autoCapitalize="none"
                autoCorrect={false}
                secureTextEntry={true}
                textContentType="newPassword"
                returnKeyType="next"
                ref={passwordRef}
                onSubmitEditing={() => passwordConfirmRef.current.focus()}
                blurOnSubmit={false}
              />
            </View>

            <Text style={styles.text}>введіть пароль ще раз:</Text>

            <View style={[styles.textInputWrapper, { marginBottom: 5 }]}>
              <TextInput
                value={enteredConfirmPassword}
                onChangeText={setEnteredConfirmPassword}
                style={styles.textInput}
                underlineColorAndroid="transparent"
                autoCapitalize="none"
                autoCorrect={false}
                secureTextEntry={true}
                textContentType="newPassword"
                returnKeyType="done"
                ref={passwordConfirmRef}
                onSubmitEditing={submitHandler}
              />
            </View>

            <View style={styles.fullWidthButton}>
              <PrimaryButton onPress={submitHandler} isLoading={isLoading}>
                Зареєструватись
              </PrimaryButton>
            </View>

            <PrimaryButton
              mode="flat"
              style={styles.tinyButtonContainer}
              textStyle={styles.tinyButtonText}
              onPress={() => navigation.navigate("Login")}
            >
              Вже маєте акаунт? Увійти!
            </PrimaryButton>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </TouchableWithoutFeedback>
  );
}

export default Register;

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
    minHeight: 400,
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
    paddingTop: 30,
  },
  roleButton: {
    flex: 1,
    paddingVertical: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  roleContainer: {
    flexDirection: "row",
    backgroundColor: Colors.mainLight,
    borderRadius: 30,
    padding: 5,
    width: "80%",
    maxWidth: 300,
    alignSelf: "center",
    marginBottom: 20,
  },
  activeButton: {
    backgroundColor: Colors.accent,
    borderRadius: 25,
  },
  inactiveButton: {
    backgroundColor: "transparent",
  },
  roleButtonText: {
    color: Colors.black,
    textAlign: "center",
  },
});
