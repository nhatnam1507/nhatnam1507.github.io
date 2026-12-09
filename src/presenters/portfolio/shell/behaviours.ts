// Client-side half of each block: id → Behaviour. Order lives only in
// registry.ts; the `satisfies` makes a missing section a type error.
import type { Behaviour, SectionId } from './contract';
import hero from '@/presenters/portfolio/sections/hero/behaviour';
import about from '@/presenters/portfolio/sections/about/behaviour';
import experience from '@/presenters/portfolio/sections/experience/behaviour';
import stack from '@/presenters/portfolio/sections/stack/behaviour';
import marquee from '@/presenters/portfolio/sections/marquee/behaviour';
import credentials from '@/presenters/portfolio/sections/credentials/behaviour';
import contact from '@/presenters/portfolio/sections/contact/behaviour';

export const behaviours = {
  hero,
  about,
  experience,
  stack,
  marquee,
  credentials,
  contact,
} satisfies Record<SectionId, Behaviour>;
