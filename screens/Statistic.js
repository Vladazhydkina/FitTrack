import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Calendar } from "react-native-calendars";
import { BarChart, LineChart, PieChart } from "react-native-gifted-charts";
import { SafeAreaView } from "react-native-safe-area-context";
import { setupCalendarLocale } from "../constants/calendarLocale";
import Colors from "../constants/colors";
import { supabase } from "../supabase";
setupCalendarLocale();

// Перетворюємо формат з БД у загальну кількість секунд
const parseDurationToSeconds = (durationStr) => {
  if (!durationStr) return 0;
  const parts = durationStr.split(":");

  // Якщо формат "ХВ:СЕК" (наприклад, "45:30")
  if (parts.length === 2) {
    return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
  }
  // Якщо раптом формат "ГОД:ХВ:СЕК" (наприклад, "01:15:30")
  else if (parts.length === 3) {
    return (
      parseInt(parts[0], 10) * 3600 +
      parseInt(parts[1], 10) * 60 +
      parseInt(parts[2], 10)
    );
  }
  return 0;
};

// Перетворюємо секунди назад у красивий текст
const formatDurationText = (totalSeconds) => {
  if (totalSeconds === 0) return "0 хв";

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);

  if (hours > 0) {
    // Якщо тренування тривало більше години
    return `${hours} год ${minutes} хв`;
  } else {
    // Якщо менше години (наприклад, 45 хв)
    return `${minutes} хв`;
  }
};

// Знаходимо початок тижня (Понеділок 00:00) для будь-якої дати
const getStartOfWeekTime = (dateString) => {
  const d = new Date(dateString);
  const day = d.getDay();
  // В JavaScript неділя - це 0. Робимо зсув, щоб понеділок був першим днем
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.getFullYear(), d.getMonth(), diff, 0, 0, 0, 0).getTime();
};

const monthNames = [
  "Січень",
  "Лютий",
  "Березень",
  "Квітень",
  "Травень",
  "Червень",
  "Липень",
  "Серпень",
  "Вересень",
  "Жовтень",
  "Листопад",
  "Грудень",
];

const getMonthYearString = (date) => {
  return `${monthNames[date.getMonth()]} ${date.getFullYear()}`;
};

function Statistic() {
  const [categories, setCategories] = useState(["загальна"]);
  const [activeCategory, setActiveCategory] = useState("загальна");
  const [markedDates, setMarkedDates] = useState({});
  const [activityChartData, setActivityChartData] = useState([]);
  const [chartMax, setChartMax] = useState(10);
  const [chartStep, setChartStep] = useState(2);
  const [statsDate, setStatsDate] = useState(new Date());
  const [weightChartData, setWeightChartData] = useState([]);
  const [weightConfig, setWeightConfig] = useState({
    offset: 0,
    range: 0,
    sections: 4,
    step: 1,
  });

  const [monthlyStats, setMonthlyStats] = useState({
    workoutsCount: 0,
    avgDuration: "0 хв",
    longestDuration: "0 хв",
    streak: 0,
  });

  const [chartData, setChartData] = useState([]);
  const [totalSetsCount, setTotalSetsCount] = useState(0);

  // завантаження категорій з бд
  const fetchCategories = async () => {
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError || !user) return;

      const { data, error } = await supabase
        .from("exercises")
        .select("muscle_group")
        .eq("user_id", user.id)
        .eq("is_deleted", false);

      if (error) throw error;

      if (data) {
        const uniqueCategories = [
          ...new Set(
            data
              .map((item) => {
                if (item.muscle_group === "———") return "Інше";
                return item.muscle_group;
              })
              .filter((cat) => cat),
          ),
        ];

        const hasOther = uniqueCategories.includes("Інше");
        const regularCategories = uniqueCategories.filter(
          (cat) => cat !== "Інше",
        );
        const finalCategories = ["загальна", ...regularCategories];

        if (hasOther) {
          finalCategories.push("Інше");
        }
        setCategories(finalCategories);
      }
    } catch (error) {
      console.error("Помилка завантаження категорій:", error.message);
    }
  };

  // завантаження історії тренувань і відміток у календарі
  const fetchWorkoutDates = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("workout_history")
        .select(
          `
          completed_at,
          workout_logs (
            exercises ( muscle_group )
          )
        `,
        )
        .eq("user_id", user.id);

      if (error) throw error;

      if (data) {
        const newMarkedDates = {};
        const today = new Date();
        const todayString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

        const regularMarkerStyle = {
          customStyles: {
            container: {
              borderWidth: 1,
              borderColor: Colors.accent,
              borderRadius: 20,
            },
            text: { color: Colors.white, fontWeight: "bold" },
          },
        };

        const todayMarkerStyle = {
          customStyles: {
            container: {
              borderWidth: 1,
              borderColor: Colors.accent,
              borderRadius: 20,
            },
            text: { color: Colors.accent, fontWeight: "bold" },
          },
        };

        // фільтр для календаря
        data.forEach((workout) => {
          if (!workout.completed_at) return;

          let hasMatchingCategory = false;

          const catLower = activeCategory ? activeCategory.toLowerCase() : "";
          if (
            !activeCategory ||
            catLower === "загальна" ||
            catLower === "загальна"
          ) {
            hasMatchingCategory = true;
          } else {
            if (workout.workout_logs) {
              hasMatchingCategory = workout.workout_logs.some((log) => {
                const group = log.exercises?.muscle_group;
                const finalGroup = group === "———" ? "Інше" : group;
                return finalGroup === activeCategory;
              });
            }
          }

          // якщо тренування підходить під фільтр малюємо стиль
          if (hasMatchingCategory) {
            const localDate = new Date(workout.completed_at);
            const year = localDate.getFullYear();
            const month = String(localDate.getMonth() + 1).padStart(2, "0");
            const day = String(localDate.getDate()).padStart(2, "0");
            const localDateString = `${year}-${month}-${day}`;

            if (localDateString === todayString) {
              newMarkedDates[localDateString] = todayMarkerStyle;
            } else {
              newMarkedDates[localDateString] = regularMarkerStyle;
            }
          }
        });

        setMarkedDates(newMarkedDates);

        // розрахунок стіка
        if (data.length > 0) {
          const uniqueWeeks = [
            ...new Set(
              data.map((workout) => {
                return getStartOfWeekTime(workout.completed_at);
              }),
            ),
          ].sort((a, b) => b - a);

          const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;
          let currentStreak = 0;
          let expectedWeek = getStartOfWeekTime(new Date());

          if (uniqueWeeks[0] === expectedWeek) {
          } else if (uniqueWeeks[0] === expectedWeek - ONE_WEEK_MS) {
            expectedWeek -= ONE_WEEK_MS;
          } else {
            expectedWeek = null;
          }

          if (expectedWeek !== null) {
            for (let week of uniqueWeeks) {
              if (week === expectedWeek) {
                currentStreak++;
                expectedWeek -= ONE_WEEK_MS;
              } else {
                break;
              }
            }
          }

          setMonthlyStats((prev) => ({ ...prev, streak: currentStreak }));
        }
      }
    } catch (error) {
      console.error("Помилка завантаження дат тренувань:", error.message);
    }
  };

  const handlePrevMonth = () => {
    setStatsDate(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1),
    );
  };

  const handleNextMonth = () => {
    const now = new Date();
    setStatsDate((prev) => {
      const nextMonth = new Date(prev.getFullYear(), prev.getMonth() + 1, 1);
      if (nextMonth > now) return prev;
      return nextMonth;
    });
  };

  const fetchMonthlyStats = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const now = statsDate;
      const startOfMonth = new Date(
        now.getFullYear(),
        now.getMonth(),
        1,
      ).toISOString();
      const endOfMonth = new Date(
        now.getFullYear(),
        now.getMonth() + 1,
        0,
        23,
        59,
        59,
      ).toISOString();

      const { data, error } = await supabase
        .from("workout_history")
        .select(
          `
          duration,
          completed_at,
          workout_logs (
            weight,
            reps,
            exercises ( name, muscle_group )
          )
        `,
        )
        .eq("user_id", user.id)
        .gte("completed_at", startOfMonth)
        .lte("completed_at", endOfMonth);

      if (error) throw error;

      if (data) {
        // дані для карточок
        const workoutsCount = data.length;
        let totalSeconds = 0;
        let maxSeconds = 0;

        let categorySetsCount = 0;
        let categoryMaxWeight = 0;
        let categoryWorkoutsCount = 0;
        let categoryTonnage = 0;
        const exerciseFrequency = {};

        data.forEach((workout) => {
          const secs = parseDurationToSeconds(workout.duration);
          totalSeconds += secs;
          if (secs > maxSeconds) maxSeconds = secs;

          if (workout.workout_logs && activeCategory !== "загальна") {
            let hasCategoryExercise = false;

            workout.workout_logs.forEach((log) => {
              const group = log.exercises?.muscle_group;
              const finalGroup = group === "———" ? "Інше" : group;

              if (finalGroup.toLowerCase() === activeCategory.toLowerCase()) {
                hasCategoryExercise = true;
                categorySetsCount++;

                const currentWeight = log.weight || 0;
                const currentReps = log.reps || 0;

                categoryTonnage += currentWeight * currentReps;

                if (currentWeight > categoryMaxWeight) {
                  categoryMaxWeight = currentWeight;
                }

                const exName = log.exercises?.name;
                if (exName) {
                  exerciseFrequency[exName] =
                    (exerciseFrequency[exName] || 0) + 1;
                }
              }
            });

            if (hasCategoryExercise) {
              categoryWorkoutsCount++;
            }
          }
        });

        let favoriteExercise = "Немає даних";
        let maxFreq = 0;
        for (const [name, count] of Object.entries(exerciseFrequency)) {
          if (count > maxFreq) {
            maxFreq = count;
            favoriteExercise = name;
          }
        }

        const avgSecs = workoutsCount > 0 ? totalSeconds / workoutsCount : 0;

        setMonthlyStats((prev) => ({
          ...prev,
          workoutsCount,
          avgDuration: formatDurationText(avgSecs),
          longestDuration: formatDurationText(maxSeconds),
          categorySetsCount,
          categoryMaxWeight,
          categoryWorkoutsCount,
          favoriteExercise,
          categoryTonnage: Math.round(categoryTonnage),
        }));

        // дані для діаграми
        const itemCounts = {};
        let totalSets = 0;

        const catLower = activeCategory ? activeCategory.toLowerCase() : "";
        const isGeneral =
          !activeCategory || catLower === "загальна" || catLower === "загальна";

        data.forEach((workout) => {
          if (workout.workout_logs) {
            workout.workout_logs.forEach((log) => {
              const group = log.exercises?.muscle_group;
              const exerciseName = log.exercises?.name;

              if (group) {
                const finalGroup = group === "———" ? "Інше" : group;

                if (isGeneral) {
                  itemCounts[finalGroup] = (itemCounts[finalGroup] || 0) + 1;
                  totalSets++;
                } else if (finalGroup.toLowerCase() === catLower) {
                  const finalExerciseName = exerciseName || "Невідома вправа";
                  itemCounts[finalExerciseName] =
                    (itemCounts[finalExerciseName] || 0) + 1;
                  totalSets++;
                }
              }
            });
          }
        });

        const chartColors = [
          "#E0E0E0",
          "#B3B3B3",
          "#8A8A8A",
          "#666666",
          "#4D4D4D",
          "#333333",
        ];

        let newChartData = Object.keys(itemCounts).map((key) => {
          const percentage =
            totalSets > 0 ? Math.round((itemCounts[key] / totalSets) * 100) : 0;
          return {
            value: itemCounts[key],
            label: key,
            percentage: percentage,
          };
        });

        newChartData.sort((a, b) => b.value - a.value);

        // шматочки кругової
        if (!isGeneral && newChartData.length > 5) {
          const top5 = newChartData.slice(0, 5);
          const others = newChartData.slice(5);

          let othersValue = 0;
          others.forEach((item) => (othersValue += item.value));
          const othersPercentage = Math.round((othersValue / totalSets) * 100);

          top5.push({
            value: othersValue,
            label: "Інші вправи",
            percentage: othersPercentage,
          });

          newChartData = top5;
        }

        // прикріплюємо кольори
        newChartData = newChartData.map((item, index) => ({
          ...item,
          color: chartColors[index % chartColors.length],
        }));

        setChartData(newChartData);
        setTotalSetsCount(totalSets);

        //графік активності
        const daysInMonth = new Date(
          now.getFullYear(),
          now.getMonth() + 1,
          0,
        ).getDate();

        let dailyData = Array.from({ length: daysInMonth }, (_, i) => ({
          value: 0,
          label: String(i + 1),
          frontColor: Colors.accent,
          labelTextStyle: {
            color: Colors.mainLight,
            fontSize: 11,
            fontWeight: "500",
          },
        }));

        let maxSetsFound = 0;
        const catLowerAct = activeCategory
          ? activeCategory.toLowerCase()
          : "загальна";

        // розподіляємо підходи по днях
        data.forEach((workout) => {
          if (workout.completed_at) {
            const localDate = new Date(workout.completed_at);
            const dayIndex = localDate.getDate() - 1;

            let setsInThisWorkout = 0;

            if (workout.workout_logs) {
              if (catLowerAct === "загальна" || catLowerAct === "загальне") {
                setsInThisWorkout = workout.workout_logs.length;
              } else {
                setsInThisWorkout = workout.workout_logs.filter((log) => {
                  const group = log.exercises?.muscle_group;
                  const finalGroup = group === "———" ? "Інше" : group;
                  return finalGroup.toLowerCase() === catLowerAct;
                }).length;
              }
            }
            if (dailyData[dayIndex]) {
              dailyData[dayIndex].value += setsInThisWorkout;
            }
          }
        });

        dailyData.forEach((day) => {
          if (day.value > maxSetsFound) {
            maxSetsFound = day.value;
          }
        });

        // +20% до висоти графіка
        const maxWithBuffer = maxSetsFound > 0 ? maxSetsFound * 1.2 : 10;
        const calculatedMax = Math.ceil(maxWithBuffer / 5) * 5;
        const calculatedStep = calculatedMax / 5;

        setChartMax(calculatedMax);
        setChartStep(calculatedStep);
        setActivityChartData(dailyData);

        // динаміка графіка

        const { data: weightData, error: weightError } = await supabase
          .from("weight_history")
          .select("weight, recorded_at")
          .eq("user_id", user.id)
          .gte("recorded_at", startOfMonth)
          .lte("recorded_at", endOfMonth)
          .order("recorded_at", { ascending: true });

        if (weightError) throw weightError;

        const { data: previousWeightData } = await supabase
          .from("weight_history")
          .select("weight, recorded_at")
          .eq("user_id", user.id)
          .lt("recorded_at", startOfMonth)
          .order("recorded_at", { ascending: false })
          .limit(1);

        let combinedWeightData = [];
        if (previousWeightData && previousWeightData.length > 0) {
          combinedWeightData.push(previousWeightData[0]);
        }
        if (weightData && weightData.length > 0) {
          combinedWeightData = [...combinedWeightData, ...weightData];
        }

        if (combinedWeightData.length > 0) {
          const formattedWeightData = combinedWeightData.map((item) => {
            const date = new Date(item.recorded_at);
            const dateString = `${date.getDate()}.${String(date.getMonth() + 1).padStart(2, "0")}`;

            return {
              value: item.weight,
              label: dateString,
              dataPointText: item.weight.toString().replace(".", ","),
            };
          });

          // деталізація графіка зі стовпчиками
          const minWeight = Math.min(
            ...combinedWeightData.map((item) => item.weight),
          );
          const maxWeight = Math.max(
            ...combinedWeightData.map((item) => item.weight),
          );

          const offset = Math.floor(minWeight) - 1;
          let expectedRange = Math.ceil(maxWeight) + 1 - offset;
          if (expectedRange <= 0) expectedRange = 4;

          const sections = 4;
          const range = Math.ceil(expectedRange / sections) * sections;
          const step = range / sections;

          setWeightConfig({ offset, range, sections, step });
          setWeightChartData(formattedWeightData);
        } else {
          setWeightChartData([]);
        }
      }
    } catch (error) {
      console.error("Помилка завантаження статистики місяця:", error.message);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchCategories();
      fetchWorkoutDates();
      fetchMonthlyStats();
    }, [statsDate, activeCategory]),
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* --- блок 1 */}
        {/* горизонтальні кнопочки */}
        <View style={styles.filterContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterScroll}
          >
            {categories.map((category, index) => {
              const isActive = activeCategory === category;

              return (
                <TouchableOpacity
                  key={index}
                  activeOpacity={0.8}
                  onPress={() => setActiveCategory(category)}
                  style={[
                    styles.filterPill,
                    isActive && styles.activeFilterPill,
                  ]}
                >
                  <Text
                    style={[
                      styles.filterText,
                      isActive && styles.activeFilterText,
                    ]}
                  >
                    {category.toLowerCase()}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* клок 2 */}
        {/* календар */}
        <View style={styles.calendarWrapper}>
          <Calendar
            markingType={"custom"}
            markedDates={markedDates}
            firstDay={1}
            theme={{
              calendarBackground: Colors.lightDark,
              textSectionTitleColor: Colors.mainLight,
              dayTextColor: Colors.white,
              todayTextColor: Colors.accent,
              monthTextColor: Colors.mainLight,
              arrowColor: Colors.accent,
              textDisabledColor: "rgba(255, 255, 255, 0.1)",
              textDayFontWeight: "500",
              textMonthFontWeight: "bold",
              textMonthFontSize: 18,
            }}
          />
        </View>

        <View style={styles.monthSelector}>
          <TouchableOpacity onPress={handlePrevMonth} style={styles.arrowBtn}>
            <Text style={styles.arrowText}>{"<"}</Text>
          </TouchableOpacity>

          <Text style={styles.monthText}>{getMonthYearString(statsDate)}</Text>

          <TouchableOpacity onPress={handleNextMonth} style={styles.arrowBtn}>
            <Text style={styles.arrowText}>{">"}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.statsMainCard}>
          {/* блок 3 */}
          {/* кругова діаграма */}
          <View style={styles.chartWrapper}>
            <PieChart
              donut
              data={chartData}
              innerRadius={70}
              radius={90}
              innerCircleColor="#222222"
              centerLabelComponent={() => {
                return (
                  <View
                    style={{ justifyContent: "center", alignItems: "center" }}
                  >
                    <Text style={styles.chartCenterValue}>
                      {totalSetsCount}
                    </Text>
                    <Text style={styles.chartCenterLabel}>всього підходів</Text>
                    <Text style={styles.chartCenterSubLabel}>
                      за цей місяць
                    </Text>
                  </View>
                );
              }}
            />

            <View style={styles.legendContainer}>
              {chartData.map((item, index) => (
                <View key={index} style={styles.legendItem}>
                  <View
                    style={[
                      styles.legendColor,
                      { backgroundColor: item.color },
                    ]}
                  />
                  <Text style={styles.legendText}>
                    {item.label} ({item.percentage}%)
                  </Text>
                </View>
              ))}
            </View>
          </View>

          {/* блок 4 */}
          {/* карточкі категорій */}
          <View style={styles.cardsContainer}>
            {activeCategory === "загальна" ? (
              <>
                <View style={styles.statCard}>
                  <Text style={styles.statValue}>
                    {monthlyStats.workoutsCount || 0}
                  </Text>
                  <Text style={styles.statLabel}>
                    тренувань{"\n"}цього місяця
                  </Text>
                </View>

                <View style={styles.statCard}>
                  <Text style={styles.statValue}>
                    {monthlyStats.streak || 0}
                  </Text>
                  <Text style={styles.statLabel}>
                    тижнів{"\n"}поточна серія
                  </Text>
                </View>

                <View style={styles.statCard}>
                  <Text style={styles.statValue}>
                    {monthlyStats.avgDuration || "0 хв"}
                  </Text>
                  <Text style={styles.statLabel}>
                    середній час{"\n"}тренування
                  </Text>
                </View>

                <View style={styles.statCard}>
                  <Text style={styles.statValue}>
                    {monthlyStats.longestDuration || "0 хв"}
                  </Text>
                  <Text style={styles.statLabel}>найдовше{"\n"}тренування</Text>
                </View>
              </>
            ) : (
              <>
                <View style={styles.statCard}>
                  <Text style={styles.statValue}>
                    {monthlyStats.categoryWorkoutsCount || 0}
                  </Text>
                  <Text style={styles.statLabel}>
                    тренувань{"\n"}цієї категорії
                  </Text>
                </View>

                <View style={styles.statCard}>
                  <Text
                    style={[styles.statValue, { fontSize: 20 }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {monthlyStats.categoryTonnage > 0
                      ? `${monthlyStats.categoryTonnage.toLocaleString("uk-UA")} кг`
                      : "0"}
                  </Text>
                  <Text style={styles.statLabel}>загальний{"\n"}тоннаж</Text>
                </View>

                <View style={styles.statCard}>
                  <Text style={styles.statValue}>
                    {monthlyStats.categoryMaxWeight > 0
                      ? `${monthlyStats.categoryMaxWeight} кг`
                      : "0"}
                  </Text>
                  <Text style={styles.statLabel}>твій{"\n"}рекорд</Text>
                </View>

                <View style={styles.statCard}>
                  <Text
                    style={[styles.statValue, { fontSize: 18 }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {monthlyStats.favoriteExercise}
                  </Text>
                  <Text style={styles.statLabel}>улюблена{"\n"}вправа</Text>
                </View>
              </>
            )}
          </View>
        </View>

        {/* блок 5 */}
        {/* графік активносьі */}
        <View style={styles.activityGraphContainer}>
          <Text style={styles.sectionTitle}>Активність (підходи)</Text>
          <View style={styles.graphWrapper}>
            <BarChart
              data={activityChartData}
              barWidth={8}
              spacing={14}
              roundedTop
              roundedBottom
              hideRules={false}
              rulesColor="rgba(255,255,255,0.15)"
              rulesType="solid"
              yAxisThickness={0}
              xAxisThickness={1}
              xAxisColor="rgba(255,255,255,0.3)"
              yAxisTextStyle={{
                color: "#FFFFFF",
                fontSize: 12,
                fontWeight: "bold",
              }}
              stepValue={chartStep}
              maxValue={chartMax}
              noOfSections={5}
              isAnimated
              animationDuration={800}
            />
          </View>
        </View>

        {/* блок 6*/}
        {/* графік ваги */}
        {(!activeCategory || activeCategory.toLowerCase() === "загальна") && (
          <View style={styles.activityGraphContainer}>
            <Text style={styles.sectionTitle}>Динаміка ваги (кг)</Text>
            <View style={styles.graphWrapper}>
              {weightChartData.length > 0 ? (
                <LineChart
                  data={weightChartData}
                  color={Colors.accent}
                  thickness={3}
                  dataPointsColor="#FFFFFF"
                  textColor="#FFFFFF"
                  textFontSize={12}
                  yAxisTextStyle={{
                    color: "rgba(255, 255, 255, 0.4)",
                    fontSize: 10,
                  }}
                  xAxisLabelTextStyle={{ color: "#FFFFFF", fontSize: 10 }}
                  hideRules={false}
                  rulesColor="rgba(255,255,255,0.1)"
                  yAxisThickness={0}
                  xAxisThickness={1}
                  xAxisColor="rgba(255,255,255,0.3)"
                  isAnimated
                  initialSpacing={20}
                  endSpacing={20}
                  yAxisOffset={weightConfig.offset}
                  maxValue={weightConfig.range}
                  stepValue={weightConfig.step}
                  noOfSections={weightConfig.sections}
                  scrollToEnd={true}
                />
              ) : (
                <Text
                  style={{
                    color: "rgba(255,255,255,0.5)",
                    textAlign: "center",
                    paddingVertical: 30,
                  }}
                >
                  Немає записів ваги за цей період
                </Text>
              )}
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1A1A1A",
  },
  scrollContent: {
    paddingBottom: 40,
  },
  filterContainer: {
    marginTop: 35,
    marginBottom: 20,
  },
  filterScroll: {
    paddingHorizontal: 20,
    alignItems: "center",
  },
  filterPill: {
    backgroundColor: "#2A2A2A",
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 25,
    marginRight: 12,
  },
  activeFilterPill: {
    backgroundColor: "#D4D425",
  },
  filterText: {
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 15,
    fontWeight: "600",
  },
  activeFilterText: {
    color: "#000000",
    fontWeight: "bold",
  },
  calendarWrapper: {
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 20,
    overflow: "hidden",
    marginTop: 25,
  },
  statsMainCard: {
    backgroundColor: "#222222",
    borderRadius: 24,
    marginHorizontal: 20,
    paddingTop: 30,
    paddingBottom: 20,
    marginBottom: 30,
  },

  // для блоку 3
  chartWrapper: {
    alignItems: "center",
    marginBottom: 25,
  },
  chartCenterValue: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "bold",
  },
  chartCenterLabel: {
    color: "rgba(255, 255, 255, 0.7)",
    fontSize: 14,
    marginTop: 2,
  },
  chartCenterSubLabel: {
    color: "rgba(255, 255, 255, 0.4)",
    fontSize: 11,
    marginTop: 2,
  },
  legendContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    marginTop: 20,
    paddingHorizontal: 10,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 8,
    marginBottom: 10,
  },
  legendColor: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 6,
  },
  legendText: {
    color: "rgba(255, 255, 255, 0.7)",
    fontSize: 13,
  },

  // для блоку 4
  cardsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    paddingHorizontal: 15,
  },
  statCard: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    width: "48%",
    borderRadius: 16,
    paddingVertical: 15,
    paddingHorizontal: 10,
    marginBottom: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  statValue: {
    color: "#D4D425",
    fontSize: 22,
    fontWeight: "400",
    marginBottom: 6,
    textAlign: "center",
  },
  statLabel: {
    color: "rgba(255, 255, 255, 0.5)",
    fontSize: 11,
    textAlign: "center",
    lineHeight: 15,
  },

  // для блоку 5 і 6
  activityGraphContainer: {
    marginHorizontal: 20,
    marginBottom: 30,
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 15,
  },
  graphWrapper: {
    backgroundColor: "#222222",
    borderRadius: 24,
    padding: 20,
    paddingBottom: 25,
    overflow: "hidden",
  },
  axisText: {
    color: "rgba(255, 255, 255, 0.4)",
    fontSize: 10,
  },

  // для перемикача місяця
  monthSelector: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 25,
    marginTop: 10,
  },
  arrowBtn: {
    padding: 10,
  },
  arrowText: {
    color: "#D4D425",
    fontSize: 20,
    fontWeight: "bold",
  },
  monthText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "600",
  },
});

export default Statistic;
