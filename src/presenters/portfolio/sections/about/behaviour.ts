// 01 // about: Nam rendered as a monitored production service.
// Every panel is readable as soon as it is on screen. The numbers and charts
// draw themselves once, then the widgets keep running live while visible.
import { defineBehaviour } from '@/presenters/portfolio/shell/contract';
import { gsap, ScrollTrigger } from '@/presenters/shared/lib';
import { onAbort } from '@/presenters/shared/abort';
import { $$, $req } from '@/presenters/shared/dom';
import { MEDIA } from '@/presenters/shared/env';
import { createLoop, fitToViewport, whileVisible } from '@/presenters/shared/motion';
import { formatClock } from '@/presenters/shared/time';
import { LOG_LINES, PROCESSES } from './content';
import { chartLines } from './widgets/chart';
import { createGauge } from './widgets/gauge';
import { createHeatmap } from './widgets/heatmap';
import { createHtop } from './widgets/htop';
import { createLogStream } from './widgets/logs';
import { createUptime } from './widgets/uptime';

export default defineBehaviour({
  mount(root, ctx) {
    if (!root) return;
    const { reducedMotion } = ctx.env;
    const { signal } = ctx;
    const dash = $req('.js-dash', root);
    const spark = $req<SVGPathElement>('.js-spark', root);

    /* widgets (the View renders the static markup, they only animate it) */
    const htop = createHtop($req('.js-htop', root), PROCESSES);
    const lines = chartLines($req<SVGSVGElement>('.js-chart', root));
    const heat = createHeatmap($req<HTMLCanvasElement>('.js-heat', root));
    const gauge = createGauge({
      arc: $req<SVGElement>('.js-gauge-arc', root),
      needle: $req<SVGElement>('.js-needle', root),
      value: $req('.js-gauge-val', root),
      state: $req('.js-gauge-state', root),
    });
    const logs = createLogStream($req('.js-logs', root), LOG_LINES, formatClock);
    const clock = createUptime(
      { clock: $req('.js-clock', root), big: $req('.js-uptime', root), seconds: $req('.js-uptime-s', root) },
      { since: ctx.profile.careerStart, formatTime: formatClock },
    );

    clock.tick();
    for (let i = 0; i < 4; i++) logs.push();
    heat.size();
    addEventListener('resize', () => heat.size(), { signal });

    const fit = fitToViewport(dash, { reserve: 28, min: 0.75 });
    fit();
    ScrollTrigger.addEventListener('refreshInit', fit);
    onAbort(signal, () => ScrollTrigger.removeEventListener('refreshInit', fit));

    if (reducedMotion) {
      heat.setReveal(1);
      lines.forEach((l) => (l.style.strokeDashoffset = '0'));
      spark.style.strokeDashoffset = '0';
      gauge.set(86);
      htop.settle();
      return;
    }

    const live = createLoop([
      [() => clock.tick(), 1000],
      [() => htop.tick(), 900],
      [() => logs.push(), 1500],
      [() => gauge.tick(), 2600],
      [() => heat.twinkle(), 450],
    ]);

    // the View renders the final numbers; start the count-up at zero
    const sliEls = $$('.js-sli', dash).map((el) => ({ el, to: Number(el.dataset.to) }));
    const sli = { p: 0 };
    const renderSli = () => sliEls.forEach((x) => (x.el.textContent = String(Math.round(x.to * sli.p))));
    renderSli();
    const heatReveal = { v: 0 };
    const renderHeat = () => heat.setReveal(heatReveal.v);

    // draw the data in, once; `on` gives the trigger for a panel's data
    const drawIn = (on: (panel: string) => ScrollTrigger.Vars) => {
      const draw = { strokeDashoffset: 0, duration: 1, ease: 'power2.out' };
      gsap.to(sli, { p: 1, duration: 1, ease: 'power2.out', onUpdate: renderSli, scrollTrigger: on('.p-sli') });
      gsap.fromTo(spark, { strokeDashoffset: 1 }, { ...draw, scrollTrigger: on('.p-uptime') });
      gsap.fromTo(lines, { strokeDashoffset: 1 }, { ...draw, scrollTrigger: on('.p-chart') });
      gsap.to(heatReveal, {
        v: 1,
        duration: 1.2,
        ease: 'power1.out',
        onUpdate: renderHeat,
        scrollTrigger: on('.p-heat'),
      });
    };

    const mm = gsap.matchMedia();
    // desktop: the dashboard is about one screen, so everything draws together
    mm.add(MEDIA.desktop, () => drawIn(() => ({ trigger: root, start: 'top 65%' })));
    // phones: it is several screens tall, so each chart waits for its own panel
    mm.add(MEDIA.mobile, () => drawIn((panel) => ({ trigger: $req(panel, root), start: 'top 85%' })));

    whileVisible(
      root,
      {
        onShow: () => {
          if (live.running) return;
          live.start();
          htop.tick();
          gauge.tick();
        },
        onHide: () => live.stop(),
      },
      signal,
    );

    return () => {
      mm.revert();
      htop.kill();
      gauge.kill();
    };
  },
});
