import { useEffect, useState } from 'react';
import { fetchPack, have, type PackName } from './pack';
/** True once a data file can be read. Draws again when it arrives. */
export function usePack(name: PackName, wanted = true): boolean {
  const [ok, set] = useState(have(name)); useEffect(() => { if (ok || !wanted) return; let on = true; fetchPack(name).then(() => { if (on) set(true); }).catch(() => {}); return () => { on = false; }; }, [name, ok, wanted]); return ok || have(name);
}
