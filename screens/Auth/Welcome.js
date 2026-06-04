import { useHeaderHeight } from "@react-navigation/elements";
import { Dimensions, StyleSheet, Text, View } from "react-native";
import PrimaryButton from "../../components/PrimaryButton";
import Colors from "../../constants/colors";

function Welcome({ navigation }) {
  const headerHeight = useHeaderHeight();
  return (
    <View style={styles.screen}>
      <Text style={styles.text}>Вітаємо у FitTrack!</Text>
      <View style={styles.inputContainer}>
        <View style={styles.fullWidthButton}>
          <PrimaryButton
            onPress={() => navigation.navigate("Register")}
            style={styles.regButton}
          >
            Створити акаунт
          </PrimaryButton>

          <PrimaryButton onPress={() => navigation.navigate("Login")}>
            Увійти
          </PrimaryButton>
        </View>
      </View>
    </View>
  );
}

export default Welcome;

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
    paddingTop: deviceWidth < 450 ? 12 : 25,
    paddingHorizontal: deviceWidth < 450 ? 12 : 25,
    paddingBottom: deviceWidth < 450 ? 5 : 10,
    marginTop: deviceWidth < 450 ? 15 : 30,
    minHeight: 200,
    marginHorizontal: 25,
    borderRadius: 20,
    maxWidth: "85%",
    width: 800,
  },
  text: {
    color: Colors.white,
    fontSize: 32,
    marginBottom: 50,
    marginTop: 10,
    textAlign: "center",
    fontWeight: "bold",
  },
  fullWidthButton: {
    width: "100%",
  },
  guestButtonText: {
    color: Colors.mainLight,
    textDecorationLine: "underline",
  },
  regButton: {
    marginBottom: 10,
  },
  guestButtonContainer: {
    marginTop: 20,
  },
});
