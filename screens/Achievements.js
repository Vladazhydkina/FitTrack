import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import iconGreyDumbbell from "../assets/images/iconGreyDumbbell.png";
import iconYellowDumbbell from "../assets/images/iconYellowDumbbell.png";
import AchievementCard from "../components/AchievementCard";
import { ACHIEVEMENTS_LIST } from "../constants/achievementsData";
import Colors from "../constants/colors";
import { supabase } from "../supabase";

function Achievements() {
  const [totalWorkouts, setTotalWorkouts] = useState(0);
  const [totalSets, setTotalSets] = useState(0);
  const [streakWeeks, setStreakWeeks] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAchievements = async () => {
      try {
        setLoading(true);

        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();
        if (userError || !user) return;

        const { data, error } = await supabase
          .from("workout_history")
          .select("id, completed_at, workout_logs ( id )")
          .eq("user_id", user.id)
          .not("completed_at", "is", null);

        if (error) throw error;

        if (data) {
          setTotalWorkouts(data.length);

          let setsCount = 0;
          const activeWeeks = new Set();

          data.forEach((workout) => {
            if (workout.workout_logs) {
              setsCount += workout.workout_logs.length;
            }

            if (workout.completed_at) {
              const date = new Date(workout.completed_at);
              const day = date.getDay();
              const diff = date.getDate() - day + (day === 0 ? -6 : 1);
              const monday = new Date(date.setDate(diff));
              monday.setHours(0, 0, 0, 0);
              activeWeeks.add(monday.getTime());
            }
          });

          setTotalSets(setsCount);

          // логіка тижнів
          const sortedWeeks = Array.from(activeWeeks).sort((a, b) => b - a);
          let streak = 0;
          const oneWeekMs = 7 * 24 * 60 * 60 * 1000;

          if (sortedWeeks.length > 0) {
            const now = new Date();
            const todayDay = now.getDay();
            const todayDiff =
              now.getDate() - todayDay + (todayDay === 0 ? -6 : 1);
            const currentMonday = new Date(now.setDate(todayDiff));
            currentMonday.setHours(0, 0, 0, 0);
            const currentMondayMs = currentMonday.getTime();

            let lastActiveWeek = sortedWeeks[0];
            if (
              lastActiveWeek === currentMondayMs ||
              lastActiveWeek === currentMondayMs - oneWeekMs
            ) {
              streak = 1;
              for (let i = 1; i < sortedWeeks.length; i++) {
                if (sortedWeeks[i - 1] - sortedWeeks[i] === oneWeekMs) {
                  streak++;
                } else {
                  break;
                }
              }
            }
          }
          setStreakWeeks(streak);
        }
      } catch (error) {
        console.error("Помилка завантаження нагород:", error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchAchievements();
  }, []);

  const baseAchievements = ACHIEVEMENTS_LIST.map((item) => {
    let currentProgress = 0;

    // яку змінну підставити, залежно від типу нагороди
    switch (item.type) {
      case "workouts":
        currentProgress = totalWorkouts;
        break;
      case "streak":
        currentProgress = streakWeeks;
        break;
      case "sets":
        currentProgress = totalSets;
        break;
      default:
        currentProgress = 0;
    }

    return {
      ...item,

      progress: currentProgress > item.target ? item.target : currentProgress,
    };
  });

  const sortedAchievements = [...baseAchievements].sort((a, b) => {
    const aCompleted = a.progress >= a.target;
    const bCompleted = b.progress >= b.target;

    if (aCompleted && !bCompleted) return 1;
    if (!aCompleted && bCompleted) return -1;
    return 0;
  });

  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.headerTitle}>Нагороди</Text>

      {sortedAchievements.map((item) => (
        <AchievementCard
          key={item.id}
          title={item.title}
          description={item.description}
          progress={item.progress}
          target={item.target}
          iconPending={iconGreyDumbbell}
          iconCompleted={iconYellowDumbbell}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.mainDark,
    padding: 20,
  },
  center: {
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 35,
    marginTop: 65,
    textAlign: "center",
  },
});

export default Achievements;
