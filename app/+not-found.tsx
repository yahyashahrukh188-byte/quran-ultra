import { Redirect } from 'expo-router';
/** An address the app does not know opens on Today. */
export default function NotFound() { return <Redirect href="/" />; }
