// 03 // stack — the toolset drawn as the system it builds.
// The whole diagram is visible from the start, with packets flowing, CI running
// and pods self-healing while on screen. Desktop: pinned; scrolling sends one
// request through the system and back. Phones: stacked boxes, no wires; the
// boxes on the request's path light up as they pass.
import { defineBehaviour } from '@/presenters/portfolio/shell/contract';
import { gsap, ScrollTrigger } from '@/presenters/shared/lib';
import { $req } from '@/presenters/shared/dom';
import { MEDIA } from '@/presenters/shared/env';
import { createLoop, fitToViewport, whileVisible } from '@/presenters/shared/motion';
import { WIRES } from './content';
import { createWires } from './widgets/wires';
import { attachTooltip } from './widgets/tooltip';
import { createPipeline } from './widgets/pipeline';
import { createCluster } from './widgets/cluster';
import { createMetrics } from './widgets/metrics';
import { createIdentity } from './widgets/identity';
import { createRequest, finalCaption, requestBoxes } from './widgets/request';

export default defineBehaviour({
  mount(root, ctx) {
    if (!root) return;
    const { reducedMotion } = ctx.env;
    const { signal } = ctx;
    const arch = $req('.js-arch', root);
    const board = $req('.js-arch-board', root);
    const caption = $req('.js-arch-step', root);

    const wires = createWires(board, $req<SVGSVGElement>('.js-wires', root), WIRES);
    attachTooltip({ board, tip: $req('.js-arch-tip', root), frame: arch, roles: ctx.roles, signal });
    const pipeline = createPipeline(board);
    const cluster = createCluster(board, signal);
    const metrics = createMetrics(board);
    const identity = createIdentity(board, signal);
    const fit = fitToViewport(arch, { reserve: 24 });
    const relayout = () => {
      fit();
      wires.layout();
    };

    if (reducedMotion) {
      relayout();
      caption.textContent = finalCaption();
      addEventListener('resize', relayout, { signal });
      return;
    }

    const loop = createLoop([
      [() => pipeline.tick(), 750],
      [() => cluster.tick(), 2200],
      [() => metrics.tick(), 700],
      [() => identity.tick(), 2600],
    ]);

    const mm = gsap.matchMedia();
    mm.add(MEDIA.desktop, () => {
      relayout();
      if (loop.running) wires.play(); // back from the phone layout, which has no wires
      const scroll = { progress: 0 };
      const request = createRequest({ board, caption, wires });
      request.reset();
      const onRefresh = () => {
        relayout();
        request.render(scroll.progress); // keep the packet on its re-routed wire
      };
      ScrollTrigger.addEventListener('refresh', onRefresh);
      document.fonts?.ready.then(() => {
        if (!signal.aborted) wires.layout();
      });

      gsap.to(scroll, {
        progress: 1,
        ease: 'none',
        onUpdate: () => request.render(scroll.progress),
        scrollTrigger: {
          trigger: root,
          start: 'top top',
          end: () => `+=${innerHeight * 2}`,
          pin: true,
          scrub: 0.6,
        },
      });
      return () => {
        ScrollTrigger.removeEventListener('refresh', onRefresh);
        request.reset();
      };
    });

    mm.add(MEDIA.mobile, () => {
      fit();
      caption.textContent = finalCaption();
      const boxes = requestBoxes(board);
      boxes.forEach((box) =>
        ScrollTrigger.create({ trigger: box, start: 'top center', end: 'bottom center', toggleClass: 'is-hit' }),
      );
      return () => boxes.forEach((box) => box.classList.remove('is-hit'));
    });

    // after the pin above exists, so the visible range includes the pinned scroll
    whileVisible(
      root,
      {
        onShow: () => {
          if (loop.running) return;
          loop.start();
          metrics.tick();
          wires.play();
        },
        onHide: () => {
          loop.stop();
          wires.pause();
        },
      },
      signal,
    );

    return () => mm.revert();
  },
});
