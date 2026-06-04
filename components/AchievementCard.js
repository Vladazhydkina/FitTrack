import { Image, StyleSheet, Text, View } from "react-native";
import Colors from "../constants/colors";
function AchievementCard({
  title,
  description,
  progress,
  target,
  iconPending,
  iconCompleted,
}) {
  const isCompleted = progress >= target;

  return (
    <View style={[styles.card, isCompleted && styles.cardCompleted]}>
      <Image
        source={isCompleted ? iconCompleted : iconPending}
        style={styles.icon}
        resizeMode="contain"
      />

      <View style={styles.textContainer}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
      </View>

      <View style={styles.progressContainer}>
        <Text style={styles.progressText}>
          {progress}/{target}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#222222",
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "transparent",
  },
  cardCompleted: {
    borderColor: Colors.accent,
  },
  icon: {
    width: 60,
    height: 60,
    marginRight: 16,
  },
  textContainer: {
    flex: 1,
    justifyContent: "center",
  },
  title: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "bold",
    marginBottom: 4,
  },
  description: {
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 12,
    lineHeight: 16,
  },
  progressContainer: {
    marginLeft: 10,
    justifyContent: "center",
    alignItems: "flex-end",
  },
  progressText: {
    color: "rgba(255, 255, 255, 0.8)",
    fontSize: 14,
    fontWeight: "500",
  },
});

export default AchievementCard;
