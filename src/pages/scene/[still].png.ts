// The still pictures, drawn when the site is built: every size of the scene at dusk and at night.
import type { APIContext } from 'astro';
import { rgb } from '../../lib/pixels.ts';
import { png } from '../../lib/png.ts';
import { colours, draw, layouts, type Name } from '../../lib/scene.ts';

const names = Object.keys(layouts) as Name[], times = ['dusk', 'night'] as const;
export const getStaticPaths = () => names.flatMap((name) => (name === 'card' ? ['dusk'] as const : times).map((time) => ({ params: { still: `${name}-${time}` }, props: { name, time } })));

export function GET({ props }: APIContext<{ name: Name; time: typeof times[number] }>) {
  const scene = draw(props.name);
  // the browser makes the squares bigger, except in the picture for shared links, which other sites show as it is
  const file = png(scene.at(0, props.time === 'night'), scene.w, scene.h, colours[props.time].map(rgb), props.name === 'card' ? 3 : 1);
  return new Response(new Uint8Array(file), { headers: { 'Content-Type': 'image/png' } });
}
