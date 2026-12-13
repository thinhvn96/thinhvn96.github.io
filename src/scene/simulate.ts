// Plays the scenarios on a case study diagram. Without JavaScript the steps are a plain list.
const sim = document.querySelector<HTMLElement>('.sim');
const svg = sim?.querySelector<SVGSVGElement>('.diagram');
const button = sim?.querySelector<HTMLButtonElement>('.play');
if (sim && svg && button) start(sim, svg, button);

function start(sim: HTMLElement, svg: SVGSVGElement, button: HTMLButtonElement) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const scenarios = [...sim.querySelectorAll<HTMLElement>('.scenario')];
  const parts = [...svg.querySelectorAll<SVGElement>('[data-node], [data-edge]')];
  const wires = [...svg.querySelectorAll<SVGPolylineElement>('.wire')];
  let open = scenarios[0], index = 0, playing = false, frame = 0, timer = 0;

  const steps = () => [...open.querySelectorAll('li')];
  const halt = () => {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    svg.querySelectorAll('.pulse').forEach((p) => p.remove());
  };

  function label() {
    const done = !playing && index === steps().length - 1;
    button.textContent = button.dataset[playing ? 'pause' : done ? 'replay' : 'play']!;
  }

  function show(next: number) {
    halt();
    index = next;
    const all = steps();
    all.forEach((li, i) => {
      li.classList.toggle('past', i < index);
      li.classList.toggle('now', i === index);
      if (i === index) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    const step = all[index];
    const moves = step.dataset.moves?.split(',').map((m) => m.split(' ')) ?? [];
    const nodes = [...moves.flat(), ...(step.dataset.at?.split(' ') ?? [])];
    const along = moves.map(([from, to]) => {
      const wire = wires.find((w) => w.dataset.edge === `${from} ${to}`);
      return { wire: wire ?? wires.find((w) => w.dataset.edge === `${to} ${from}`)!, back: !wire };
    });
    svg.classList.add('focused');
    for (const tone of ['warn', 'ok']) svg.classList.toggle(tone, step.classList.contains(tone));
    for (const part of parts)
      part.classList.toggle('on', part.dataset.edge ? along.some((a) => a.wire === part) : nodes.includes(part.dataset.node!));

    if (!calm.matches && along.length) {
      const last = wires.at(-1)!; // keep messages above the wires and behind the blocks
      const pulses = along.map((a) => {
        const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        dot.setAttribute('r', '9');
        dot.classList.add('pulse');
        last.after(dot);
        return { ...a, dot, length: a.wire.getTotalLength() };
      });
      let begin = 0;
      const tick = (now: number) => {
        begin ||= now;
        const t = Math.min((now - begin) / 1300, 1);
        const eased = t * t * (3 - 2 * t);
        for (const p of pulses) {
          const at = p.wire.getPointAtLength(p.length * (p.back ? 1 - eased : eased));
          p.dot.setAttribute('cx', String(at.x));
          p.dot.setAttribute('cy', String(at.y));
        }
        if (t < 1) frame = requestAnimationFrame(tick);
        else pulses.forEach((p) => p.dot.remove());
      };
      frame = requestAnimationFrame(tick);
    }
    if (playing) {
      if (index === all.length - 1) playing = false;
      // Time to read the step, at least as long as the message travels.
      else timer = window.setTimeout(() => show(index + 1), Math.max(2400, (step.textContent?.length ?? 0) * 55));
    }
    label();
  }

  function choose(scenario: HTMLElement, play: boolean) {
    open = scenario;
    for (const s of scenarios) {
      s.classList.toggle('open', s === open);
      s.querySelector('button')!.setAttribute('aria-expanded', String(s === open));
    }
    playing = play;
    show(0);
  }

  for (const s of scenarios) {
    const heading = s.querySelector('h3')!;
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.textContent = heading.textContent;
    heading.replaceChildren(toggle);
    toggle.addEventListener('click', () => { seen.disconnect(); choose(s, true); });
  }
  button.addEventListener('click', () => {
    seen.disconnect();
    if (playing) { playing = false; halt(); label(); return; }
    playing = true;
    show(index === steps().length - 1 ? 0 : index);
  });

  sim.classList.add('ready');
  // Start by itself once, when the diagram comes into view.
  const seen = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) { seen.disconnect(); choose(open, true); }
  }, { threshold: 0.6 });
  choose(open, false);
  if (!calm.matches) seen.observe(svg);
}
