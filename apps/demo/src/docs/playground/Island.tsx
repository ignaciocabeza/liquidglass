// The playground as an Astro island: specs hold functions, so the island
// looks its spec up by slug instead of taking it as a prop.
import { type DocEvent, type DocProp, Playground } from './engine.tsx';
import { SPECS } from './specs.tsx';

export default function PlaygroundIsland({ slug, name, props, events }: { slug: string; name: string; props: DocProp[]; events?: DocEvent[] }) {
  const spec = SPECS[slug];
  return spec ? <Playground spec={spec} name={name} props={props} events={events} /> : null;
}
