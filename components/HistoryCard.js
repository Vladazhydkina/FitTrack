import { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

const formatDuration = (totalSeconds) => {
  if (!totalSeconds) return "";
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  if (m > 0 && s > 0) return `${m} хв ${s} с`;
  if (m > 0) return `${m} хв`;
  return `${s} с`;
};

const HistoryCard = ({
  planName,
  date,
  duration,
  exercisesCount,
  totalTonnage,
  exercises,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => setIsExpanded(!isExpanded)}
      activeOpacity={0.8}
    >
      <View style={styles.row}>
        <Text style={styles.title} numberOfLines={1}>
          {planName}
        </Text>
        <Text style={styles.date}>{date}</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>час тренування</Text>
        <Text style={styles.value}>{duration}</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>виконано вправ</Text>
        <Text style={styles.value}>{exercisesCount}</Text>
      </View>

      {isExpanded && (
        <View style={styles.detailsContainer}>
          <View style={styles.divider} />

          <View style={styles.tonnageRow}>
            <Text style={styles.tonnageLabel}>Загальний тоннаж:</Text>
            <Text style={styles.tonnageValue}>{totalTonnage} кг</Text>
          </View>

          {exercises &&
            exercises.map((exercise, index) => (
              <View key={index} style={styles.exerciseBlock}>
                <Text style={styles.exerciseName}>{exercise.name}</Text>

                {exercise.sets.map((set, setIndex) => (
                  <View key={setIndex} style={styles.setRow}>
                    <Text style={styles.setText}>Підхід {set.setNumber}</Text>

                    {set.duration > 0 ? (
                      <Text style={[styles.setText, { flex: 2 }]}>
                        {formatDuration(set.duration)}
                      </Text>
                    ) : (
                      <>
                        <Text style={styles.setText}>{set.weight} кг</Text>
                        <Text style={styles.setText}>{set.reps} повт.</Text>
                      </>
                    )}
                  </View>
                ))}
              </View>
            ))}
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#2A2A2A",
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
    flex: 1,
    marginRight: 10,
  },
  date: { color: "rgba(255, 255, 255, 0.5)", fontSize: 12 },
  label: { color: "rgba(255, 255, 255, 0.6)", fontSize: 14 },
  value: { color: "rgba(255, 255, 255, 0.8)", fontSize: 14 },
  detailsContainer: { marginTop: 8 },
  divider: {
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    marginVertical: 12,
  },
  tonnageRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  tonnageLabel: { color: "#E0E080", fontSize: 14, fontWeight: "600" },
  tonnageValue: { color: "#E0E080", fontSize: 14, fontWeight: "bold" },
  exerciseBlock: { marginBottom: 16 },
  exerciseName: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
    marginBottom: 8,
  },
  setRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    marginBottom: 4,
  },
  setText: {
    color: "rgba(255, 255, 255, 0.7)",
    fontSize: 13,
    flex: 1,
    textAlign: "center",
  },
});

export default HistoryCard;
