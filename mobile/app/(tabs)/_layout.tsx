import { Tabs } from 'expo-router'
import { Dumbbell, Home, TrendingUp, UserRound } from 'lucide-react-native'

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#2a6b4a',
        tabBarInactiveTintColor: '#8f8e8b',
        tabBarStyle: {
          backgroundColor: '#ffffff',
          borderTopColor: '#edece7',
          height: 64,
          paddingBottom: 10,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      {/* Tabs principales */}
      <Tabs.Screen
        name="home"
        options={{
          title: 'Inicio',
          tabBarIcon: ({ color, size }) => <Home size={size} color={color} strokeWidth={2} />,
        }}
      />
      <Tabs.Screen
        name="workout"
        options={{
          title: 'Mi rutina',
          tabBarIcon: ({ color, size }) => <Dumbbell size={size} color={color} strokeWidth={2} />,
        }}
      />
      <Tabs.Screen
        name="progreso"
        options={{
          title: 'Progreso',
          tabBarIcon: ({ color, size }) => <TrendingUp size={size} color={color} strokeWidth={2} />,
        }}
      />
      <Tabs.Screen
        name="perfil"
        options={{
          title: 'Perfil',
          tabBarIcon: ({ color, size }) => <UserRound size={size} color={color} strokeWidth={2} />,
        }}
      />

      {/* Tabs legacy — ocultas del tab bar */}
      <Tabs.Screen name="index" options={{ href: null }} />
      <Tabs.Screen name="rutina" options={{ href: null }} />
      <Tabs.Screen name="historial" options={{ href: null }} />
    </Tabs>
  )
}
