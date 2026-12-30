import { Redirect } from 'expo-router';
import { inStudio, useLook } from '../../src/design/live';
import { Home } from '../../src/home/Home';
import { useSettings } from '../../src/state/settings';
export default function Today() { const welcomed = useSettings((s) => s.welcomed); const look = useLook(useSettings((s) => s.seasonal)); return welcomed || inStudio ? <Home look={look} /> : <Redirect href="/welcome" />; }
