import { memo, useId } from 'react';
import { SvgXml } from 'react-native-svg';
import { draw, type Art, type Ink } from './art';
export const Drawn = memo(function Drawn({ kind, ink, art, fit = 'xMidYMid meet' }: { kind?: string; ink?: Omit<Ink, 'uid'>; art?: (uid: string) => Art; flip?: boolean; fit?: string; speed?: number }) {
  const uid = `d${useId().replace(/\W/g, '')}`; const a = art ? art(uid) : draw(kind!, { ...ink!, uid }); return <SvgXml width="100%" height="100%" xml={`<svg viewBox="0 0 ${a.w} ${a.h}" preserveAspectRatio="${fit}">${a.svg.replace(/<filter[\s\S]*?<\/filter>/g, '').replace(/ (class|style|filter)="[^"]*"/g, '')}</svg>`} />;
});
