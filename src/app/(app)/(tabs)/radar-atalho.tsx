import { Redirect } from 'expo-router';

// Aba "Radar" do celular: o Radar mora fora das abas (tem telas internas); a aba só leva até ele.
export default function RadarAtalho() { return <Redirect href="/radar" />; }
