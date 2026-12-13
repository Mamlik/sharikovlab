(() => {
  const canvas = document.querySelector('.curve');
  const ctx = canvas.getContext('2d');
  const toggle = document.querySelector('.playback');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const plate = new Image();
  const {width, height} = canvas;

  // Sample the luminous centreline at 50 px intervals along x + (865 - y).
  // This parameter stays smooth even on the nearly vertical part of the curve.
  const heights = [
    865, 865, 864, 863, 862, 861, 859, 857, 855, 853, 850, 846,
    842, 837, 832, 825, 818, 810, 801, 790, 778, 764, 748, 731,
    712, 692, 670, 647, 622, 596, 569, 541, 511, 481, 449, 416,
    383, 348, 312, 276, 239, 201, 163, 124, 85, 45, 4
  ];
  function point(distance) {
    const n = Math.min(heights.length - 2, Math.max(0, Math.floor(distance / 50)));
    const y = heights[n] + (distance / 50 - n) * (heights[n + 1] - heights[n]);
    return {x: distance + y - heights[0], y};
  }

  const drawTime = 4200;
  const duration = drawTime + 900;
  const axis = 900;

  // Paint a soft, round-ended trail. Each stroke follows the same path,
  // with the narrowest strokes forming the white-hot centre.
  function drawTrail(distance, head, heat) {
    // Older segments are already fully covered by the finished texture.
    const start = Math.max(0, Math.floor((distance - 900) / 50) * 50);
    const from = point(start);
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    for (let d = start + 50; d < distance; d += 50) {
      const p = point(d);
      ctx.lineTo(p.x, p.y);
    }
    ctx.lineTo(head.x, head.y);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalCompositeOperation = 'lighter';
    const warm = ctx.createLinearGradient(0, heights[0], 1155, heights[0] - 1155);
    warm.addColorStop(0, '#4d0500');
    warm.addColorStop(.38, '#a81200');
    warm.addColorStop(.55, '#ff4300');
    warm.addColorStop(.74, '#ff8607');
    warm.addColorStop(1, '#ffb536');
    ctx.strokeStyle = warm;
    for (let i = 0; i < 30; i++) {
      const t = i / 30;
      ctx.lineWidth = 3 + (32 + 410 * heat ** 3) * t ** 2;
      ctx.globalAlpha = (.034 + .04 * heat) * (1 - t) ** 1.4;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.lineWidth = 1.2 + 1.6 * heat;
    ctx.stroke();

    const radius = 30 + 140 * heat ** 2;
    const light = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, radius);
    light.addColorStop(0, '#fffde1');
    light.addColorStop(2 / radius, '#fff1aa');
    light.addColorStop(6 / radius, 'rgba(255,148,45,.84)');
    light.addColorStop(.26, 'rgba(255,106,12,.28)');
    light.addColorStop(.55, 'rgba(255,62,0,.08)');
    light.addColorStop(1, 'rgba(255,35,0,0)');
    ctx.fillStyle = light;
    ctx.fillRect(head.x - radius, head.y - radius, radius * 2, radius * 2);
  }

  function render(time) {
    if (time >= duration) {
      ctx.drawImage(plate, 0, 0);
      return;
    }
    const progress = time / drawTime;
    const distance = 2310 * (.58 * progress + .42 * progress ** 2);
    const head = point(distance);

    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    if (time > 0) drawTrail(distance, head, Math.min(1, distance / 2310));

    // Blend in the original texture only behind the tip. Use the same
    // coordinates for every frame, including the final still and the axis.
    ctx.globalCompositeOperation = 'destination-out';
    const fade = ctx.createLinearGradient(head.x - 280, head.y + 280, head.x, head.y);
    fade.addColorStop(0, 'black');
    fade.addColorStop(.25, 'rgba(0,0,0,.88)');
    fade.addColorStop(.75, 'rgba(0,0,0,.12)');
    fade.addColorStop(1, 'transparent');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'destination-over';
    ctx.drawImage(plate, 0, 0);
    ctx.restore();
    ctx.drawImage(plate, 0, axis, width, height - axis, 0, axis, width, height - axis);
  }

  let elapsed = reduced.matches ? duration : 0;
  let paused = false;
  let visible = false;
  let ready = false;
  let frame;
  let previous;

  function tick(now) {
    if (previous !== undefined) elapsed = Math.min(duration, elapsed + now - previous);
    previous = now;
    render(elapsed);
    if (elapsed < duration) frame = requestAnimationFrame(tick);
    else sync();
  }

  function sync() {
    cancelAnimationFrame(frame);
    previous = undefined;
    const finished = elapsed >= duration;
    const icon = finished ? 'replay' : paused ? 'play' : 'pause';
    toggle.setAttribute('aria-label', icon[0].toUpperCase() + icon.slice(1) + ' animation');
    toggle.querySelector('use').setAttribute('href', '#' + icon);
    if (ready && visible && !document.hidden && !paused && !finished) {
      frame = requestAnimationFrame(tick);
    }
  }

  toggle.addEventListener('click', () => {
    if (elapsed >= duration) {
      elapsed = 0;
      paused = false;
      render(0);
    } else {
      paused = !paused;
    }
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      elapsed = duration;
      if (ready) render(elapsed);
      sync();
    }
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .15;
    sync();
  }, {threshold: .15}).observe(canvas);

  plate.onload = () => {
    ready = true;
    render(elapsed);
    toggle.hidden = false;
    sync();
  };
  plate.onerror = () => {
    const fallback = new Image();
    fallback.className = 'curve';
    fallback.alt = '';
    fallback.src = 'assets/incandescence.jpg';
    canvas.replaceWith(fallback);
  };
  plate.src = 'assets/curve.webp';
})();
