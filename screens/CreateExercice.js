import { Ionicons } from "@expo/vector-icons";
import { useHeaderHeight } from "@react-navigation/elements";
import * as Haptics from "expo-haptics";
import { useRef, useState } from "react";
import {
  Alert,
  Dimensions,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  Menu,
  MenuOption,
  MenuOptions,
  MenuTrigger,
} from "react-native-popup-menu";
import PrimaryButton from "../components/PrimaryButton";
import Colors from "../constants/colors";
import { supabase } from "../supabase";

function CreateExercice({ navigation, route }) {
  console.log("=== Дані, що прийшли з бази:", route.params?.item?.exercises);
  const extraPadding = Platform.OS === "android" ? 50 : 20;
  const headerHeight = useHeaderHeight();
  const isEditing = route.params?.isEditing || false;
  const editItem = route.params?.item;
  const [weight, setWeight] = useState("кг");
  const [weightValue, setWeightValue] = useState(
    isEditing ? editItem.exercises?.current_weight?.toString() : "",
  );
  const [setsValue, setSetsValue] = useState(
    isEditing ? editItem.sets.toString() : "",
  );
  const [repsValue, setRepsValue] = useState(
    isEditing ? editItem.exercises?.current_reps?.toString() : "",
  );
  const [durationValue, setDurationValue] = useState(
    isEditing ? editItem.exercises?.current_duration?.toString() : "",
  );
  const [time, setTime] = useState("хв");
  const inputRef = useRef(null);
  const firstNumberRef = useRef(null);
  const repsRef = useRef(null);
  const setsRef = useRef(null);
  const [title, setTitle] = useState(isEditing ? editItem.exercises?.name : "");
  const [note, setNote] = useState(
    isEditing ? editItem.exercises?.description : "",
  );
  const [category, setCategory] = useState(
    isEditing ? editItem.exercises?.muscle_group : "———",
  );
  const [exerciseType, setExerciseType] = useState(
    isEditing ? editItem.exercises?.exercise_type : "strength",
  );
  const planId = route.params?.planId;
  const nextOrderIndex = route.params?.nextOrderIndex || 0;

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert("Помилка", "Будь ласка, введіть назву вправи");
      return;
    }

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      const exerciseData = {
        name: title,
        description: note,
        muscle_group: category,
        exercise_type: exerciseType,
        current_weight: parseFloat(weightValue) || 0,
        weight_unit: weight,
        current_reps: parseInt(repsValue) || 1,
        current_duration: parseInt(durationValue) || 1,
        duration_unit: time,
        user_id: user.id,
      };
      console.log("=== СПРОБА ЗБЕРЕЖЕННЯ ДАНИХ ===", exerciseData);

      if (isEditing) {
        const { error: exUpdateError } = await supabase
          .from("exercises")
          .update(exerciseData)
          .eq("id", editItem.exercise_id);

        if (exUpdateError) throw exUpdateError;

        const { error: linkUpdateError } = await supabase
          .from("plan_exercises")
          .update({ sets: parseInt(setsValue) || 1 })
          .eq("id", editItem.id);

        if (linkUpdateError) throw linkUpdateError;
      } else {
        const { data, error: exerciseError } = await supabase
          .from("exercises")
          .insert([exerciseData])
          .select();

        if (exerciseError) throw exerciseError;

        const newExerciseId = data[0].id;

        const { error: linkError } = await supabase
          .from("plan_exercises")
          .insert([
            {
              plan_id: planId,
              exercise_id: newExerciseId,
              sets: parseInt(setsValue) || 1,
              order_index: nextOrderIndex,
            },
          ]);

        if (linkError) throw linkError;
      }

      navigation.goBack();
    } catch (error) {
      console.error("Помилка збереження вправи:", error.message);
      Alert.alert("Помилка", "Не вдалося зберегти вправу");
    }
  };

  const handleDeleteGlobal = async () => {
    Alert.alert(
      "Повне видалення вправи",
      "Ви впевнені, що хочете повністю видалити цю вправу? Вона зникне з усіх планів тренувань, але ваша історія та статистика збережуться.",
      [
        { text: "Скасувати", style: "cancel" },
        {
          text: "Видалити повністю",
          style: "destructive",
          onPress: async () => {
            try {
              const { error: exError } = await supabase
                .from("exercises")
                .update({ is_deleted: true })
                .eq("id", editItem.exercise_id);

              if (exError) throw exError;

              const { error: linkError } = await supabase
                .from("plan_exercises")
                .delete()
                .eq("exercise_id", editItem.exercise_id);

              if (linkError) throw linkError;

              console.log("Вправу успішно архівовано!");

              navigation.goBack();
            } catch (error) {
              console.error("Помилка глобального видалення:", error.message);
              Alert.alert("Помилка", "Не вдалося повністю видалити вправу");
            }
          },
        },
      ],
    );
  };

  return (
    <ScrollView
      style={styles.screen}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      showsVerticalScrollIndicator={false}
      automaticallyAdjustKeyboardInsets={true}
      style={{ width: "100%", flex: 1 }}
      contentContainerStyle={{
        paddingTop: headerHeight + extraPadding,
        alignItems: "center",
        paddingBottom: 40,
        flexGrow: 1,
      }}
    >
      <View style={{ width: "100%", alignItems: "center" }}>
        <View style={styles.inputContainer}>
          <View>
            <Text style={styles.text}>Назва вправи</Text>
          </View>
          <View style={styles.textInputWrapper}>
            <TextInput
              style={styles.textInput}
              underlineColorAndroid="transparent"
              autoCapitalize="sentences"
              autoCorrect={true}
              maxLength={40}
              autoFocus={true}
              cursorColor={Colors.accent}
              selectionColor={Colors.accent}
              returnKeyType="next"
              onSubmitEditing={() => inputRef.current?.focus()}
              blurOnSubmit={false}
              value={title}
              onChangeText={setTitle}
            />
            {title.length > 0 && (
              <Pressable onPress={() => setTitle("")}>
                <Ionicons name="close-circle" size={20} color={Colors.gray} />
              </Pressable>
            )}
          </View>
          <View>
            <Text style={styles.text}>Опис/нотатка</Text>
          </View>
          <View style={styles.textInputWrapper}>
            <TextInput
              ref={inputRef}
              style={[styles.textInput, styles.multilineInput]}
              underlineColorAndroid="transparent"
              autoCapitalize="sentences"
              autoCorrect={true}
              maxLength={120}
              multiline={true}
              cursorColor={Colors.accent}
              selectionColor={Colors.accent}
              value={note}
              onChangeText={setNote}
            />
            {note.length > 0 && (
              <Pressable onPress={() => setNote("")}>
                <Ionicons name="close-circle" size={20} color={Colors.gray} />
              </Pressable>
            )}
          </View>

          <View style={styles.CategoryContainer}>
            <Text style={styles.text}>Категорія</Text>

            <Menu>
              <MenuTrigger
                customStyles={{ triggerTouchable: { activeOpacity: 0.7 } }}
              >
                <View style={styles.dropdownButton}>
                  <Text style={styles.dropdownButtonText}>{category}</Text>
                  <Ionicons
                    name="chevron-down"
                    size={16}
                    color={Colors.accent}
                    style={{ marginLeft: 8 }}
                  />
                </View>
              </MenuTrigger>

              <MenuOptions customStyles={optionsStyles}>
                <MenuOption onSelect={() => setCategory("інше")}>
                  <Text style={styles.menuText}>інше</Text>
                </MenuOption>
                <MenuOption onSelect={() => setCategory("Груди")}>
                  <Text style={styles.menuText}>Груди</Text>
                </MenuOption>
                <MenuOption onSelect={() => setCategory("Спина")}>
                  <Text style={styles.menuText}>Спина</Text>
                </MenuOption>
                <MenuOption onSelect={() => setCategory("Ноги")}>
                  <Text style={styles.menuText}>Ноги</Text>
                </MenuOption>
                <MenuOption onSelect={() => setCategory("Плечі")}>
                  <Text style={styles.menuText}>Плечі</Text>
                </MenuOption>
                <MenuOption onSelect={() => setCategory("Кардіо")}>
                  <Text style={styles.menuText}>Кардіо</Text>
                </MenuOption>
                <MenuOption onSelect={() => setCategory("Руки")}>
                  <Text style={styles.menuText}>Руки</Text>
                </MenuOption>
              </MenuOptions>
            </Menu>
          </View>
        </View>

        {/* другий блок */}
        {/* другий блок */}

        <View style={styles.inputContainer}>
          <View style={styles.typeContainer}>
            <Pressable
              onPress={() => {
                setExerciseType("strength");
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
              style={[
                styles.typeButton,
                exerciseType === "strength"
                  ? styles.activeButton
                  : styles.inactiveButton,
              ]}
            >
              <Text style={styles.typeButtonText}>Силові</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setExerciseType("time");
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
              style={[
                styles.typeButton,
                exerciseType === "time"
                  ? styles.activeButton
                  : styles.inactiveButton,
              ]}
            >
              <Text style={styles.typeButtonText}>На час</Text>
            </Pressable>
          </View>

          {exerciseType === "strength" && (
            <View>
              <View style={styles.strengthContainer}>
                <Text style={styles.text}>Вага</Text>
                <View style={styles.rightControlsRow}>
                  <View style={styles.strengthInputContainer}>
                    <TextInput
                      keyboardType="numeric"
                      maxLength={3}
                      style={styles.strengthTextInput}
                      selectionColor={Colors.accent}
                      cursorColor={Colors.accent}
                      placeholder="0"
                      placeholderTextColor={Colors.gray}
                      ref={firstNumberRef}
                      returnKeyType="next"
                      onSubmitEditing={() => repsRef.current?.focus()}
                      blurOnSubmit={false}
                      value={weightValue}
                      onChangeText={setWeightValue}
                    />
                  </View>
                  <Menu>
                    <MenuTrigger
                      customStyles={{
                        triggerTouchable: { activeOpacity: 0.7 },
                      }}
                    >
                      <View style={styles.dropdownButton}>
                        <Text style={styles.dropdownButtonText}>{weight}</Text>
                        <Ionicons
                          name="chevron-down"
                          size={16}
                          color={Colors.accent}
                          style={{ marginLeft: 8 }}
                        />
                      </View>
                    </MenuTrigger>

                    <MenuOptions customStyles={optionsStyles}>
                      <MenuOption onSelect={() => setWeight("кг")}>
                        <Text style={styles.menuText}>кг</Text>
                      </MenuOption>
                      <MenuOption onSelect={() => setWeight("lbs")}>
                        <Text style={styles.menuText}>lbs</Text>
                      </MenuOption>
                    </MenuOptions>
                  </Menu>
                </View>
              </View>
              <View style={styles.strengthContainer}>
                <Text style={styles.text}>Кількість повторів</Text>
                <View style={styles.strengthInputContainer}>
                  <TextInput
                    keyboardType="numeric"
                    maxLength={3}
                    style={styles.strengthTextInput}
                    selectionColor={Colors.accent}
                    cursorColor={Colors.accent}
                    placeholder="10"
                    placeholderTextColor={Colors.gray}
                    ref={repsRef}
                    returnKeyType="next"
                    onSubmitEditing={() => setsRef.current?.focus()}
                    blurOnSubmit={false}
                    value={repsValue}
                    onChangeText={setRepsValue}
                  />
                </View>
              </View>
              <View style={styles.strengthContainer}>
                <Text style={styles.text}>Кількість підходів</Text>
                <View style={styles.strengthInputContainer}>
                  <TextInput
                    keyboardType="numeric"
                    maxLength={3}
                    style={styles.strengthTextInput}
                    selectionColor={Colors.accent}
                    cursorColor={Colors.accent}
                    placeholder="3"
                    placeholderTextColor={Colors.gray}
                    ref={setsRef}
                    returnKeyType="done"
                    onSubmitEditing={() => Keyboard.dismiss()}
                    value={setsValue}
                    onChangeText={setSetsValue}
                  />
                </View>
              </View>
            </View>
          )}

          {exerciseType === "time" && (
            <View>
              <View style={styles.strengthContainer}>
                <Text style={styles.text}>Тривалість</Text>
                <View style={styles.rightControlsRow}>
                  <View style={styles.strengthInputContainer}>
                    <TextInput
                      keyboardType="numeric"
                      maxLength={3}
                      style={styles.strengthTextInput}
                      selectionColor={Colors.accent}
                      cursorColor={Colors.accent}
                      placeholder="0"
                      placeholderTextColor={Colors.gray}
                      ref={firstNumberRef}
                      returnKeyType="next"
                      onSubmitEditing={() => setsRef.current?.focus()}
                      onBlur={false}
                      value={durationValue}
                      onChangeText={setDurationValue}
                    />
                  </View>
                  <Menu>
                    <MenuTrigger
                      customStyles={{
                        triggerTouchable: { activeOpacity: 0.7 },
                      }}
                    >
                      <View style={styles.dropdownButton}>
                        <Text style={styles.dropdownButtonText}>{time}</Text>
                        <Ionicons
                          name="chevron-down"
                          size={16}
                          color={Colors.accent}
                          style={{ marginLeft: 8 }}
                        />
                      </View>
                    </MenuTrigger>

                    <MenuOptions customStyles={optionsStyles}>
                      <MenuOption onSelect={() => setTime("хв")}>
                        <Text style={styles.menuText}>хв</Text>
                      </MenuOption>
                      <MenuOption onSelect={() => setTime("год")}>
                        <Text style={styles.menuText}>год</Text>
                      </MenuOption>
                    </MenuOptions>
                  </Menu>
                </View>
              </View>
              <View style={styles.strengthContainer}>
                <Text style={styles.text}>Кількість підходів</Text>
                <View style={styles.strengthInputContainer}>
                  <TextInput
                    keyboardType="numeric"
                    maxLength={3}
                    style={styles.strengthTextInput}
                    selectionColor={Colors.accent}
                    cursorColor={Colors.accent}
                    placeholder="3"
                    placeholderTextColor={Colors.gray}
                    ref={setsRef}
                    returnKeyType="done"
                    onSubmitEditing={() => Keyboard.dismiss()}
                    value={setsValue}
                    onChangeText={setSetsValue}
                  />
                </View>
              </View>
            </View>
          )}
        </View>
        <View style={styles.fullWidthButton}>
          <PrimaryButton onPress={handleSave}>Зберегти</PrimaryButton>
          {isEditing && (
            <PrimaryButton
              onPress={handleDeleteGlobal}
              textStyle={styles.deleteGlobalButtonText}
            >
              Видалити вправу повністю
            </PrimaryButton>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

export default CreateExercice;

const deviceWidth = Dimensions.get("window").width;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    padding: 10,
  },
  inputContainer: {
    justifyContent: "space-between",
    backgroundColor: Colors.lightDark,
    padding: deviceWidth < 450 ? 12 : 25,
    marginTop: deviceWidth < 450 ? 15 : 30,
    marginHorizontal: 25,
    borderRadius: 20,
    maxWidth: "85%",
    width: 800,
    marginBottom: 30,
  },
  text: {
    color: Colors.white,
    fontSize: 15,
    marginBottom: 0,
    marginTop: 10,
    fontWeight: "bold",
  },
  textInput: {
    fontSize: 20,
    color: Colors.white,
    paddingVertical: 5,
    fontWeight: "bold",
    flex: 1,
  },
  textInputWrapper: {
    width: "100%",
    borderBlockColor: Colors.accent,
    borderBottomWidth: 2,
    marginBottom: 30,
    flexDirection: "row",
    alignItems: "center",
  },
  CategoryContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignContent: "center",
    width: "100%",
  },
  dropdownButtonText: {
    color: Colors.white,
    fontWeight: "bold",
    textAlign: "center",
  },
  dropdownButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderColor: Colors.accent,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 25,
    paddingVertical: 5,
    minWidth: 100,
    overflow: "hidden",
  },
  menuText: {
    color: Colors.white,
    fontSize: 16,
    paddingVertical: 5,
    textAlign: "center",
  },
  activeButton: {
    backgroundColor: Colors.accent,
    borderRadius: 25,
  },
  inactiveButton: {
    backgroundColor: "transparent",
  },
  fullWidthButton: {
    width: "90%",
  },
  multilineInput: {
    paddingTop: 10,
    textAlignVertical: "top",
    paddingBottom: 3,
  },
  typeContainer: {
    flexDirection: "row",
    backgroundColor: Colors.mainLight,
    borderRadius: 30,
    padding: 5,
    width: "70%",
    maxWidth: 300,
    alignSelf: "center",
    marginBottom: 20,
  },
  typeButton: {
    flex: 1,
    paddingVertical: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  typeButtonText: {
    color: Colors.black,
    textAlign: "center",
  },
  strengthContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  strengthInputContainer: {
    borderColor: Colors.accent,
    borderWidth: 1,
    borderRadius: 20,
    width: 70,
    paddingVertical: 5,
  },
  strengthTextInput: {
    color: Colors.white,
    textAlign: "center",
    fontSize: 16,
    fontWeight: "bold",
    paddingVertical: 1,
  },
  rightControlsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  deleteGlobalButtonText: {
    color: "red",
    fontSize: 16,
  },
});

const triggerStyles = {
  triggerWrapper: {
    padding: 5,
    borderColor: Colors.accent,
    borderWidth: 1,
    paddingHorizontal: 25,
    paddingVertical: 5,
    minWidth: 100,
  },
};

const optionsStyles = {
  optionsContainer: {
    backgroundColor: Colors.gray,
    padding: 10,
    borderRadius: 12,
    width: 120,
    marginTop: 30,
  },
};
