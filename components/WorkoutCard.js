import { Dimensions, StyleSheet, Text, View } from "react-native";
import PrimaryButton from "../components/PrimaryButton";
import Colors from "../constants/colors";

function WorkoutCard(props) {
  return (
    <View style={styles.inputContainer}>
      <View style={styles.textContainer}>
        <Text style={styles.titleText}>{props.title}</Text>
        {props.subtitle && (
          <Text style={styles.subtitleText}>{props.subtitle}</Text>
        )}
      </View>
      <View style={styles.buttonWrapper}>
        <PrimaryButton onPress={props.buttonLink}>
          {props.buttonText}
        </PrimaryButton>
      </View>
    </View>
  );
}

export default WorkoutCard;

const deviceWidth = Dimensions.get("window").width;

const styles = StyleSheet.create({
  inputContainer: {
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: Colors.lightDark,
    height: 200,
    padding: deviceWidth < 450 ? 12 : 25,
    marginTop: deviceWidth < 450 ? 15 : 30,
    marginBottom: deviceWidth < 450 ? 20 : 25,
    marginHorizontal: 25,
    borderRadius: 20,
    elevation: 5,
    shadowColor: Colors.accent,
    shadowOffset: { height: 2, width: 0 },
    shadowRadius: 6,
    shadowOpacity: 0.7,
    maxWidth: "85%",
    width: 800,
  },
  titleText: {
    color: Colors.white,
    fontSize: 15,
    marginBottom: 10,
    marginTop: 10,
    textAlign: "center",
    fontWeight: "bold",
  },
  textContainer: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
  },
  subtitleText: {
    color: Colors.white,
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
  },
  buttonWrapper: {
    alignItems: "center",
    width: "100%",
  },
});
