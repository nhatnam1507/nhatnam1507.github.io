// The output ports the use cases own. Outer layers implement them as plain
// functions and the controllers (app routes, scripts) pass them in, so source
// dependencies point inward while control flows outward.
import type { Profile } from '@/domain/types';

/** Where the CV comes from (a gateway implements it). */
export type LoadProfile = () => Promise<Profile>;

/** How a use case's output is shown (a presenter implements it). Generic in `R`, so the core never sees React. */
export type Present<Output, R> = (output: Output) => R;
