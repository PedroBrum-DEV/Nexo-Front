import { Redirect } from 'expo-router';
// Endereço que não existe (ou de uma tela que saiu do app): volta para o começo.
export default function NotFound() { return <Redirect href="/" />; }
