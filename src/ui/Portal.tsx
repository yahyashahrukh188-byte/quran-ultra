import { Fragment, type ReactNode, useContext, useEffect, useId, useMemo, useSyncExternalStore } from 'react';
import { ThemeContext } from '../design/theme';

/** Lifts panels above everything else on screen, including the tab bar. */
let nodes: { id: string; node: ReactNode }[] = []; const watchers = new Set<() => void>();
const emit = () => watchers.forEach((w) => w());
const subscribe = (w: () => void) => { watchers.add(w); return () => { watchers.delete(w); }; };
export function Portal({ children: inside }: { children: ReactNode }) {
  // A panel keeps the colours of the page that opened it.
  const id = useId(); const th = useContext(ThemeContext); const children = useMemo(() => <ThemeContext.Provider value={th}>{inside}</ThemeContext.Provider>, [th, inside]);
  useEffect(() => { const i = nodes.findIndex((n) => n.id === id); nodes = i < 0 ? [...nodes, { id, node: children }] : nodes.map((n) => (n.id === id ? { id, node: children } : n)); emit(); }, [id, children]);
  useEffect(() => () => { nodes = nodes.filter((n) => n.id !== id); emit(); }, [id]);
  return null;
}
export function PortalHost() { const list = useSyncExternalStore(subscribe, () => nodes, () => nodes); return <>{list.map((n) => <Fragment key={n.id}>{n.node}</Fragment>)}</>; }
