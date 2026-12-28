import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { AuthProvider, useAuth } from '../lib/auth';
import { ThemeProvider, useTheme } from '../lib/ThemeContext';
import { color } from '../lib/theme';
import Intro from '../components/Intro';
import { NetworkBanner } from '../components/NetworkBanner';
import { useFonts, InstrumentSans_400Regular, InstrumentSans_500Medium, InstrumentSans_600SemiBold, InstrumentSans_700Bold } from '@expo-google-fonts/instrument-sans';

function Root() {
  const { ready } = useAuth();
  const { scheme } = useTheme();
  if (!ready) return <View style={{ flex: 1, backgroundColor: '#0A2A40' }} />; // lendo a sessão guardada
  return (
    <Intro>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <View style={{ flex: 1 }}>
        <NetworkBanner />
        <View style={{ flex: 1 }}><Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bg } }} /></View>
      </View>
    </Intro>
  );
}

export default function Layout() {
  // as fontes vêm no pacote do app (sem depender do Google na hora de abrir); se falharem, o sistema usa a padrão
  const [fontsReady, fontError] = useFonts({ InstrumentSans_400Regular, InstrumentSans_500Medium, InstrumentSans_600SemiBold, InstrumentSans_700Bold });
  if (!fontsReady && !fontError) return <View style={{ flex: 1, backgroundColor: '#0A2A40' }} />;
  return (
    <ThemeProvider>
      <AuthProvider>
        <Root />
      </AuthProvider>
    </ThemeProvider>
  );
}
