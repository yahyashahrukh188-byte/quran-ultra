import { type ComponentRef, type ReactNode, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../design/theme';
import { IconButton, T, rim } from './kit';
import { Portal } from './Portal';

/** Where they begin. From there on the browser moves them by itself, so this never changes again. */
const LOW = { transform: [{ translateY: 2000 }], willChange: 'transform' } as object; const SHADE = { backgroundColor: 'rgba(0,0,0,0.42)', opacity: 0, transitionProperty: 'opacity', transitionDuration: '260ms' } as object;
/** A panel that rises and follows the finger back down. */
export function Sheet({ open, onClose, title, children, tall, left }: { open: boolean; onClose: () => void; title?: string; children: ReactNode; tall?: boolean; left?: ReactNode }) {
  const th = useTheme(); const { height, width } = useWindowDimensions(); const ins = useSafeAreaInsets();
  const [mounted, setMounted] = useState(open); const panel = useRef<ComponentRef<typeof View>>(null); const shade = useRef<ComponentRef<typeof View>>(null); const close = useRef(onClose); close.current = onClose;
  // It is laid out first, out of sight, and moves once that is done.
  useEffect(() => {
    const quick = matchMedia('(prefers-reduced-motion: reduce)').matches; const p = () => panel.current as unknown as HTMLElement | null, d = () => shade.current as unknown as HTMLElement | null;
    if (open) { setMounted(true); let n = 0, left = 30; const go = () => { const e = p(); if (!e && left-- > 0) { n = requestAnimationFrame(go); return; } n = requestAnimationFrame(() => requestAnimationFrame(() => { if (!e) return; e.style.transition = 'none'; e.style.transform = 'translate3d(0,105%,0)'; void e.offsetHeight; e.style.transition = quick ? 'none' : 'transform .46s cubic-bezier(.2,1.06,.35,1)'; e.style.transform = 'translate3d(0,0,0)'; const s = d(); if (s) s.style.opacity = '1'; })); }; n = requestAnimationFrame(go); return () => cancelAnimationFrame(n); }
    const e = p(), s = d(); if (e) { e.style.transition = quick ? 'none' : 'transform .26s cubic-bezier(.4,0,.9,.6)'; e.style.transform = 'translate3d(0,105%,0)'; } if (s) s.style.opacity = '0'; const t = setTimeout(() => setMounted(false), quick ? 0 : 280); return () => clearTimeout(t);
  }, [open]);
  const grip = useRef<{ y: number; at: number; d: number } | null>(null);
  const drag = { style: { touchAction: 'none' }, onPointerDown: (e: React.PointerEvent) => { if ((e.target as Element).closest('[role=button]')) return; (e.currentTarget as Element).setPointerCapture(e.pointerId); grip.current = { y: e.clientY, at: performance.now(), d: 0 }; },
    onPointerMove: (e: React.PointerEvent) => { const g = grip.current, n = panel.current as unknown as HTMLElement | null; if (!g || !n) return; g.d = Math.max(0, e.clientY - g.y); n.style.transition = 'none'; n.style.transform = `translate3d(0,${g.d}px,0)`; },
    onPointerUp: () => { const g = grip.current, n = panel.current as unknown as HTMLElement | null; grip.current = null; if (!g || !n) return; if (g.d > 110 || (g.d > 24 && g.d / (performance.now() - g.at) > 0.7)) close.current(); else { n.style.transition = 'transform .34s cubic-bezier(.2,.9,.3,1)'; n.style.transform = 'translate3d(0,0,0)'; } } };
  if (!mounted) return null;
  return (
    <Portal><View style={[StyleSheet.absoluteFill, { zIndex: 40 }]} pointerEvents={open ? 'auto' : 'none'} accessibilityViewIsModal>
      <View ref={shade} style={[StyleSheet.absoluteFill, SHADE]}><Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Close" accessibilityRole="button" /></View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end' }} pointerEvents="box-none">
        <View ref={panel} style={[{ maxHeight: height * (tall ? 0.92 : 0.84), height: tall ? height * 0.92 : undefined, width: Math.min(width, 640), alignSelf: 'center', borderTopLeftRadius: 30, borderTopRightRadius: 30, borderCurve: 'continuous', overflow: 'hidden', marginBottom: -40, borderTopWidth: StyleSheet.hairlineWidth, borderColor: th.glassEdge, backgroundColor: Platform.OS === 'web' ? (th.clear ? (th.dark ? (th.clear === 1 ? th.raised + 'E0' : 'rgba(18,23,22,0.80)') : 'rgba(252,252,248,0.90)') : th.raised) : th.raised, boxShadow: rim(th, true) }, Platform.OS === 'web' && !!th.clear && ({ backdropFilter: 'blur(26px) saturate(1.7)', WebkitBackdropFilter: 'blur(26px) saturate(1.7)' } as object), LOW]}>
          <div {...(drag as object)}><View style={{ paddingTop: 9, paddingHorizontal: 20 }}><View style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: th.faint, opacity: 0.6 }} />
            {title ? <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52 }}>{left}<T v="heading" style={{ flex: 1 }} accessibilityRole="header" numberOfLines={1}>{title}</T><IconButton name="close" label="Close" size={19} color={th.soft} onPress={onClose} style={{ marginRight: -12 }} /></View> : <View style={{ height: 14 }} />}</View></div>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: ins.bottom + 66 }} showsVerticalScrollIndicator={false}>{children}</ScrollView>
        </View>
      </KeyboardAvoidingView>
    </View></Portal>
  );
}
