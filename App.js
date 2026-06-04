import { Ionicons } from "@expo/vector-icons";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useEffect, useState } from "react";
import { ActivityIndicator, StatusBar, StyleSheet, View } from "react-native";
import "react-native-gesture-handler";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { MenuProvider } from "react-native-popup-menu";
import { SafeAreaProvider } from "react-native-safe-area-context";
import Colors from "./constants/colors";
import Achievements from "./screens/Achievements";
import ActiveWorkout from "./screens/ActiveWorkout";
import AddExercice from "./screens/AddExercice";
import Login from "./screens/Auth/Login";
import Register from "./screens/Auth/Register";
import Welcome from "./screens/Auth/Welcome";
import CreateExercice from "./screens/CreateExercice";
import FinishWorkout from "./screens/FinishWorkout";
import History from "./screens/History";
import InputPlanCode from "./screens/InputPlanCode";
import MainScreen from "./screens/Main";
import MyPlans from "./screens/MyPlans";
import PlanName from "./screens/PlanName";
import Statistic from "./screens/Statistic";
import { supabase } from "./supabase";

const Stack = createNativeStackNavigator();
const BottomTabs = createBottomTabNavigator();

//це меню самої нижньої панелі
function BottomTabNav({ userRole }) {
  return (
    <BottomTabs.Navigator
      screenContainerStyle={{ backgroundColor: Colors.mainDark }}
      screenOptions={{
        tabBarStyle: {
          backgroundColor: Colors.lightDark,
          borderTopWidth: 0,
        },
        tabBarActiveTintColor: Colors.accent,
        tabBarHideOnKeyboard: true,
      }}
    >
      <BottomTabs.Screen
        name="MainTab"
        component={HomeStack}
        options={{
          headerShown: false,
          title: "Home",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home-sharp" size={size} color={color} />
          ),
        }}
      />
      <BottomTabs.Screen
        name="Statistic"
        component={Statistic}
        options={{
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="stats-chart-outline" size={size} color={color} />
          ),
        }}
      />
      <BottomTabs.Screen
        name="History"
        component={History}
        options={{
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="calendar-outline" size={size} color={color} />
          ),
        }}
      />
      <BottomTabs.Screen
        name="Achievements"
        component={Achievements}
        options={{
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="trophy-outline" size={size} color={color} />
          ),
        }}
      />
    </BottomTabs.Navigator>
  );
}

//тут нижня панель буде відображатись
function HomeStack() {
  return (
    <Stack.Navigator
      screenOptions={{ contentStyle: { backgroundColor: Colors.mainDark } }}
    >
      <Stack.Screen
        name="MainScreen"
        component={MainScreen}
        options={{
          headerTransparent: true,
          headerTitle: "",
          headerTintColor: Colors.accent,
          headerBackTitleVisible: true,
          headerBackTitle: "Back",
        }}
      />
      <Stack.Screen
        name="MyPlans"
        component={MyPlans}
        options={{
          headerTransparent: true,
          headerTitle: "",
          headerTintColor: Colors.accent,
          headerBackTitleVisible: true,
          headerBackTitle: "Back",
        }}
      />
      <Stack.Screen
        name="PlanName"
        component={PlanName}
        options={{
          headerTransparent: true,
          headerTitle: "",
          headerTintColor: Colors.accent,
          headerBackTitleVisible: true,
          headerBackTitle: "Back",
        }}
      />
      <Stack.Screen
        name="InputPlanCode"
        component={InputPlanCode}
        options={{
          headerTransparent: true,
          headerTitle: "",
          headerTintColor: Colors.accent,
          headerBackTitleVisible: true,
          headerBackTitle: "Back",
        }}
      />
    </Stack.Navigator>
  );
}

//тут нижня панель не буде відображатись
function AppStack({ userRole }) {
  return (
    <Stack.Navigator
      initialRouteName="BottomTabNav"
      screenOptions={{ contentStyle: { backgroundColor: Colors.mainDark } }}
    >
      <Stack.Screen
        name="BottomTabNav"
        component={BottomTabNav}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="AddExercice"
        component={AddExercice}
        options={{
          headerTransparent: true,
          headerTitle: "",
          headerTintColor: Colors.accent,
          headerBackTitleVisible: true,
          headerBackTitle: "Back",
        }}
      />
      <Stack.Screen
        name="CreateExercice"
        component={CreateExercice}
        options={{
          headerTransparent: true,
          headerTitle: "",
          headerTintColor: Colors.accent,
          headerBackTitleVisible: true,
          headerBackTitle: "Back",
        }}
      />
      <Stack.Screen
        name="ActiveWorkout"
        component={ActiveWorkout}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="FinishWorkout"
        component={FinishWorkout}
        options={{
          headerShown: false,
        }}
      />
    </Stack.Navigator>
  );
}

function AuthStack() {
  return (
    <Stack.Navigator
      initialRouteName="Welcome"
      screenOptions={{ contentStyle: { backgroundColor: Colors.mainDark } }}
    >
      <Stack.Screen
        name="Welcome"
        component={Welcome}
        options={{
          headerTransparent: true,
          headerTitle: "",
          headerTintColor: Colors.accent,
          headerBackTitleVisible: true,
          headerBackTitle: "Back",
        }}
      />
      <Stack.Screen
        name="Login"
        component={Login}
        options={{
          headerTransparent: true,
          headerTitle: "",
          headerTintColor: Colors.accent,
          headerBackTitleVisible: true,
          headerBackTitle: "Back",
        }}
      />
      <Stack.Screen
        name="Register"
        component={Register}
        options={{
          headerTransparent: true,
          headerTitle: "",
          headerTintColor: Colors.accent,
          headerBackTitleVisible: true,
          headerBackTitle: "Back",
        }}
      />
    </Stack.Navigator>
  );
}

export default function App() {
  const [session, setSession] = useState(null);
  const [isReady, setIsReady] = useState(false);
  const [userRole, setUserRole] = useState(null);

  useEffect(() => {
    async function checkSession() {
      const { data } = await supabase.auth.getSession();

      if (data.session) {
        setSession(data.session);
        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", data.session.user.id)
          .single();

        if (profile) {
          setUserRole(profile.role);
        }
      }
      setIsReady(true);
    }
    checkSession();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setSession(session);
        if (session) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("role")
            .eq("id", session.user.id)
            .single();

          if (profile) {
            setUserRole(profile.role);
          }
        } else {
          setUserRole(null);
        }
      },
    );
    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  if (!isReady) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: Colors.mainDark,
        }}
      >
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }
  console.log("Поточна сесія:", !!session, "Роль користувача:", userRole);
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <MenuProvider>
        <BottomSheetModalProvider>
          <SafeAreaProvider style={styles.rootScreen}>
            <StatusBar
              barStyle="light-content"
              backgroundColor={Colors.mainDark}
            />
            <NavigationContainer>
              {!session ? <AuthStack /> : <AppStack userRole={userRole} />}
            </NavigationContainer>
          </SafeAreaProvider>
        </BottomSheetModalProvider>
      </MenuProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  rootScreen: {
    flex: 1,
    backgroundColor: Colors.mainDark,
  },
});
