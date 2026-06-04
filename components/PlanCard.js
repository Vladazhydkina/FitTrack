import { Ionicons } from "@expo/vector-icons";
import { Dimensions, StyleSheet, Text, View } from "react-native";
import {
    Menu,
    MenuOption,
    MenuOptions,
    MenuTrigger,
} from "react-native-popup-menu";
import PrimaryButton from "../components/PrimaryButton";
import Colors from "../constants/colors";

function PlanCard({
  title,
  onStart,
  onEdit,
  onDelete,
  userRole,
  onCopyCode,
  onOptionsPress,
  isImported,
}) {
  return (
    <View style={styles.cardContainer}>
      {isImported && (
        <View style={styles.badgeContainer}>
          <Text style={styles.badgeText}>від тренера</Text>
        </View>
      )}
      <View style={{ flex: 1, justifyContent: "center" }}>
        <Text style={styles.titleText}>{title}</Text>
      </View>

      <PrimaryButton onPress={onStart}>почати</PrimaryButton>
      <View style={styles.menuWrapper}>
        <Menu>
          <MenuTrigger customStyles={triggerStyles}>
            <Ionicons
              name="ellipsis-horizontal-circle-outline"
              size={28}
              color={Colors.accent}
            />
          </MenuTrigger>

          <MenuOptions customStyles={optionsStyles}>
            {userRole === "trainer" && (
              <>
                <MenuOption onSelect={onCopyCode}>
                  <Text style={styles.menuText}>Скопіювати код</Text>
                </MenuOption>
                <View style={styles.divider} />
              </>
            )}

            <MenuOption onSelect={onEdit}>
              <Text style={styles.menuText}>Редагувати</Text>
            </MenuOption>

            <View style={styles.divider} />

            <MenuOption onSelect={onDelete}>
              <Text style={[styles.menuText, { color: "red" }]}>Видалити</Text>
            </MenuOption>
          </MenuOptions>
        </Menu>
      </View>
    </View>
  );
}

export default PlanCard;

const deviceWidth = Dimensions.get("window").width;

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: Colors.lightDark,
    borderRadius: 16,
    padding: 20,
    minHeight: 140,
    height: 200,
    width: "100%",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
    position: "relative",
  },
  optionsButton: {
    position: "absolute",
    top: 15,
    right: 15,
    padding: 5,
  },
  titleText: {
    color: Colors.white,
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center",
  },
  divider: {
    height: 1,
    backgroundColor: Colors.mainDark,
    marginVertical: 5,
  },
  menuText: {
    color: Colors.white,
    fontSize: 16,
    paddingVertical: 5,
  },
  menuWrapper: {
    position: "absolute",
    top: 15,
    right: 15,
    zIndex: 10,
  },
  badgeContainer: {
    position: "absolute",
    top: 15,
    left: 15,
    borderWidth: 1,
    borderColor: Colors.accent,
    borderRadius: 20,
    paddingVertical: 4,
    paddingHorizontal: 12,
  },
  badgeText: {
    color: Colors.white,
    fontSize: 12,
  },
});

const triggerStyles = {
  triggerTouchable: {
    underlayColor: "transparent",
    activeOpacity: 0.7,
  },
  triggerWrapper: {
    padding: 5,
  },
};

const optionsStyles = {
  optionsContainer: {
    backgroundColor: Colors.gray,
    padding: 10,
    borderRadius: 12,
    width: 150,
    marginTop: 30,
  },
};
