import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Colors from "../constants/colors";

function PrimaryButton({
  children,
  onPress,
  style,
  textStyle,
  mode,
  isLoading,
}) {
  const isFlat = mode === "flat";

  return (
    <View style={[styles.buttonOuterContainer, style]}>
      <Pressable
        onPress={onPress}
        android_ripple={{ color: Colors.accent }}
        style={({ pressed }) => [
          styles.buttonInnerContainer,
          isFlat && styles.flatInnerStyle,
          pressed && styles.pressed,
        ]}
      >
        {isLoading ? (
          <ActivityIndicator
            size="small"
            color={isFlat ? Colors.mainLight : Colors.white}
          />
        ) : (
          <Text style={[styles.buttonText, textStyle]}>{children}</Text>
        )}
      </Pressable>
    </View>
  );
}

export default PrimaryButton;

const styles = StyleSheet.create({
  buttonOuterContainer: {
    borderRadius: 20,
    margin: 4,
    overflow: "hidden",
  },
  buttonInnerContainer: {
    backgroundColor: Colors.mainLight,
    paddingVertical: 12,
    paddingHorizontal: 16,
    elevation: 5,
    shadowColor: Colors.accent,
    shadowOffset: { height: 2, width: 0 },
    shadowRadius: 6,
    shadowOpacity: 0.7,
  },
  buttonText: {
    textAlign: "center",
    color: Colors.black,
    paddingHorizontal: 15,
  },
  pressed: {
    opacity: 0.5,
  },
  flatInnerStyle: {
    backgroundColor: "transparent",
    elevation: 0,
    shadowOpacity: 0,
  },
});
