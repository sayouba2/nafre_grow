import { Platform, View, Text, StyleSheet } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { NavigationContainer, DefaultTheme } from '@react-navigation/native'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { useFonts } from 'expo-font'
import { Brand } from './components/ui/Screen'
import { AppProvider, useApp } from './context/AppContext'
import TabBar from './components/navigation/TabBar'
import {
  colors,
  type,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from './theme'
import OnboardingScreen from './screens/OnboardingScreen'
import HomeScreen from './screens/HomeScreen'
import AdviceScreen from './screens/AdviceScreen'
import Button from './components/ui/Button'
import JourneyScreen from './screens/JourneyScreen'
import InspectionScreen from './screens/InspectionScreen'
import FollowUpScreen from './screens/FollowUpScreen'
import AnomalyDetailScreen from './screens/AnomalyDetailScreen'
import ProfileScreen from './screens/ProfileScreen'
import SmsSettingsScreen from './screens/SmsSettingsScreen'

const Tab = createBottomTabNavigator()
const Stack = createNativeStackNavigator()

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.bg,
    card: colors.surface,
    border: colors.border,
    text: colors.text,
    primary: colors.primary,
  },
}

const stackScreenOptions = {
  headerShown: false,
  animation: Platform.OS === 'web' ? 'none' : 'ios_from_right',
  gestureEnabled: true,
  fullScreenGestureEnabled: true,
  contentStyle: { backgroundColor: colors.bg },
}

function ParcoursStack() {
  return (
    <Stack.Navigator screenOptions={stackScreenOptions}>
      <Stack.Screen name="Timeline" component={JourneyScreen} />
      <Stack.Screen name="Inspection" component={InspectionScreen} getId={({ params }) => params?.stageId?.toString()} />
      <Stack.Screen name="Anomalies" component={FollowUpScreen} />
      <Stack.Screen name="AnomalyDetail" component={AnomalyDetailScreen} getId={({ params }) => params?.anomalyId?.toString()} />
    </Stack.Navigator>
  )
}

function ProfilStack() {
  return (
    <Stack.Navigator screenOptions={stackScreenOptions}>
      <Stack.Screen name="ProfilMain" component={ProfileScreen} />
      <Stack.Screen
        name="AjouterCulture"
        component={OnboardingScreen}
        options={{ animation: 'fade_from_bottom' }}
      />
      <Stack.Screen name="AlertesSMS" component={SmsSettingsScreen} />
    </Stack.Navigator>
  )
}

function MainTabs() {
  const { openAnomalyCount } = useApp()
  return (
    <Tab.Navigator
      tabBar={(props) => <TabBar {...props} badgeCount={openAnomalyCount} />}
      screenOptions={{
        headerShown: false,
        animation: Platform.OS === 'web' ? 'none' : 'shift',
      }}
    >
      <Tab.Screen name="Accueil" component={HomeScreen} />
      <Tab.Screen name="Conseils" component={AdviceScreen} />
      <Tab.Screen name="Parcours" component={ParcoursStack} options={{ popToTopOnBlur: true }} />
      <Tab.Screen name="Profil" component={ProfilStack} />
    </Tab.Navigator>
  )
}

function OnboardingFlow() {
  return (
    <Stack.Navigator screenOptions={stackScreenOptions}>
      <Stack.Screen name="Onboarding" component={OnboardingScreen} />
    </Stack.Navigator>
  )
}

function Splash({ error, onRetry }) {
  return (
    <View style={styles.splash}>
      <StatusBar style="dark" />
      <Brand />
      {error ? (
        <>
          <Text accessibilityRole="alert" style={styles.loading}>Impossible d’ouvrir les parcelles enregistrées sur cet appareil.</Text>
          <Button title="Réessayer" icon="refresh-cw" onPress={onRetry} full={false} />
        </>
      ) : <Text accessibilityRole="progressbar" style={styles.loading}>Chargement de tes parcelles…</Text>}
    </View>
  )
}

function Root() {
  const { ready, hasProfile, startupError, initialize } = useApp()
  if (!ready) return <Splash error={startupError} onRetry={initialize} />
  return (
    <NavigationContainer theme={navTheme}>
      {hasProfile ? <MainTabs /> : <OnboardingFlow />}
    </NavigationContainer>
  )
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  })

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        {fontsLoaded || fontError ? (
          <AppProvider>
            <Root />
          </AppProvider>
        ) : (
          <Splash />
        )}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}

const styles = StyleSheet.create({
  splash: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg, gap: 16, padding: 24 },
  loading: { ...type.caption, color: colors.textMuted, textAlign: 'center' },
})
