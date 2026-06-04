import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  View,
} from "react-native";
import HistoryCard from "../components/HistoryCard";
import Colors from "../constants/colors";
import { supabase } from "../supabase";

function History() {
  const [historyData, setHistoryData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        setLoading(true);

        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError || !user) return;

        const { data, error } = await supabase
          .from("workout_history")
          .select(
            `
            id,
            completed_at,
            duration,
            training_plans ( title ),
            workout_logs (
              weight,
              reps,
              duration,  
              set_number,
              exercises ( name )
            )
          `,
          )
          .eq("user_id", user.id)
          .not("completed_at", "is", null)
          .order("completed_at", { ascending: false });

        if (error) throw error;

        // формування данич під картку
        if (data) {
          const formattedData = data.map((workout) => {
            let totalTonnage = 0;
            const groupedExercises = {};

            if (workout.workout_logs) {
              workout.workout_logs.forEach((log) => {
                const exName = log.exercises?.name || "Невідома вправа";
                const logWeight = log.weight || 0;
                const logReps = log.reps || 0;
                const logDuration = log.duration || 0;
                const logSetNumber = log.set_number || 1;

                totalTonnage += logWeight * logReps;

                if (!groupedExercises[exName]) {
                  groupedExercises[exName] = { name: exName, sets: [] };
                }

                groupedExercises[exName].sets.push({
                  setNumber: logSetNumber,
                  weight: logWeight,
                  reps: logReps,
                  duration: logDuration,
                });
              });
            }
            const exercisesArray = Object.values(groupedExercises);

            // сортуємо підходи кожної вправи
            exercisesArray.forEach((ex) => {
              ex.sets.sort((a, b) => a.setNumber - b.setNumber);
            });

            const dateObj = new Date(workout.completed_at);
            const day = String(dateObj.getDate()).padStart(2, "0");
            const month = String(dateObj.getMonth() + 1).padStart(2, "0");
            const formattedDate = `${day}.${month}.`;

            return {
              id: workout.id,
              planName: workout.training_plans?.title || "Вільне тренування",
              date: formattedDate,
              duration: workout.duration || "—",
              exercisesCount: exercisesArray.length,
              totalTonnage: totalTonnage,
              exercises: exercisesArray,
            };
          });

          setHistoryData(formattedData);
        }
      } catch (error) {
        console.error("Помилка завантаження історії:", error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, []);

  const renderItem = ({ item }) => (
    <HistoryCard
      planName={item.planName}
      date={item.date}
      duration={item.duration}
      exercisesCount={item.exercisesCount}
      totalTonnage={item.totalTonnage}
      exercises={item.exercises}
    />
  );

  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.headerTitle}>Історія тренувань</Text>

      {historyData.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>
            У вас ще немає завершених тренувань.
          </Text>
        </View>
      ) : (
        <FlatList
          data={historyData}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.mainDark,
    paddingHorizontal: 20,
  },
  center: {
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 24,
    marginTop: 65,
    textAlign: "center",
  },
  listContent: {
    paddingBottom: 20,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyText: {
    color: "rgba(255, 255, 255, 0.5)",
    fontSize: 16,
    textAlign: "center",
  },
});

export default History;
