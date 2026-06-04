import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import {
  Menu,
  MenuOption,
  MenuOptions,
  MenuTrigger,
} from "react-native-popup-menu";
import Colors from "../constants/colors";

function ExerciseItem({ title, onEdit, onDelete, onLongPress, disabled }) {
  return (
    <TouchableOpacity
      style={styles.conteiner}
      onLongPress={onLongPress}
      disabled={disabled}
      delayLongPress={200}
      activeOpacity={0.9}
    >
      <Text style={styles.title}>{title}</Text>

      <Menu>
        <MenuTrigger customStyles={triggerStyles}>
          <Ionicons
            name="ellipsis-horizontal-circle-outline"
            size={28}
            color={Colors.accent}
          />
        </MenuTrigger>

        <MenuOptions customStyles={optionsStyles}>
          <MenuOption onSelect={onEdit}>
            <Text style={styles.menuText}>Редагувати</Text>
          </MenuOption>

          <View style={styles.divider} />

          <MenuOption onSelect={onDelete}>
            <Text style={[styles.menuText, { color: "red" }]}>Видалити</Text>
          </MenuOption>
        </MenuOptions>
      </Menu>
    </TouchableOpacity>
  );
}

export default ExerciseItem;

const styles = StyleSheet.create({
  conteiner: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: Colors.lightDark,
    paddingHorizontal: 25,
    paddingVertical: 20,
    borderRadius: 15,
    marginBottom: 15,
    width: "100%",
  },
  title: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: "bold",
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
