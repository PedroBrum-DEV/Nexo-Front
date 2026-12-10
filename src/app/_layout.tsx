import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { AuthProvider, useAuth } from '../lib/auth';
import { ThemeProvider, useTheme } from '../lib/ThemeContext';
import { color } from '../lib/theme';
import { NetworkBanner } from '../components/NetworkBanner';
import { useFonts, InstrumentSans_400Regular, InstrumentSans_500Medium, InstrumentSans_600SemiBold, InstrumentSans_700Bold } from '@expo-google-fonts/instrument-sans';
import { InstrumentSerif_400Regular, InstrumentSerif_400Regular_Italic } from '@expo-google-fonts/instrument-serif';

function Root() {
  const { ready } = useAuth();
  const { scheme } = useTheme();
  if (!ready) return <View style={{ flex: 1, backgroundColor: color.page }} />; // lendo a sessão guardada
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <View style={{ flex: 1 }}>
        <NetworkBanner />
        <View style={{ flex: 1 }}><Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bg } }} /></View>
      </View>
    </>
  );
}

export default function Layout() {
  // as fontes vêm no pacote do app (sem depender do Google na hora de abrir); se falharem, o sistema usa a padrão
  const [fontsReady, fontError] = useFonts({ InstrumentSans_400Regular, InstrumentSans_500Medium, InstrumentSans_600SemiBold, InstrumentSans_700Bold, InstrumentSerif_400Regular, InstrumentSerif_400Regular_Italic });
  if (!fontsReady && !fontError) return <View style={{ flex: 1, backgroundColor: '#070D1A' }} />;
  return (
    <ThemeProvider>
      <AuthProvider>
        <Root />
      </AuthProvider>
    </ThemeProvider>
  );
}
