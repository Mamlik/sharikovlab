(() => {
  const canvas = document.querySelector('.curve');
  const ctx = canvas.getContext('2d');
  const toggle = document.querySelector('.playback');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const cover = canvas.closest('.cover');
  const source = new Image();
  const plate = document.createElement('canvas');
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

  const drawTime = 1400;
  const duration = drawTime + 720;
  const axis = 900;

  // Brighten the finished texture progressively along X, including the
  // part that replaces the moving trail. Keep the axis at its original level.
  function preparePlate() {
    plate.width = width;
    plate.height = height;
    const paint = plate.getContext('2d');
    const gain = paint.createLinearGradient(0, 0, width, 0);
    gain.addColorStop(0, 'transparent');
    gain.addColorStop(.4, 'rgba(0,0,0,.08)');
    gain.addColorStop(.7, 'rgba(0,0,0,.36)');
    gain.addColorStop(.9, 'rgba(0,0,0,.8)');
    paint.drawImage(source, 0, 0);
    paint.globalCompositeOperation = 'destination-in';
    paint.fillStyle = gain;
    paint.fillRect(0, 0, width, axis);
    paint.globalCompositeOperation = 'screen';
    paint.drawImage(source, 0, 0);
  }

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
    const warm = ctx.createLinearGradient(0, 0, width, 0);
    warm.addColorStop(0, '#4d0500');
    warm.addColorStop(.38, '#c62802');
    warm.addColorStop(.58, '#ff5b04');
    warm.addColorStop(.75, '#ffac2a');
    warm.addColorStop(.88, '#fffbd8');
    ctx.strokeStyle = warm;
    for (let i = 0; i < 30; i++) {
      const t = i / 30;
      ctx.lineWidth = 3 + (32 + 410 * heat ** 3) * t ** 2;
      ctx.globalAlpha = (.034 + .065 * heat) * (1 - t) ** 1.4;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.lineWidth = 1.2 + 1.6 * heat;
    ctx.stroke();

    const radius = 30 + 245 * heat ** 3;
    const light = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, radius);
    light.addColorStop(0, '#fffde1');
    light.addColorStop(2 / radius, '#fff1aa');
    light.addColorStop(6 / radius, 'rgba(255,148,45,.84)');
    light.addColorStop(.26, 'rgba(255,130,24,.38)');
    light.addColorStop(.55, 'rgba(255,62,0,.08)');
    light.addColorStop(1, 'rgba(255,35,0,0)');
    ctx.fillStyle = light;
    ctx.fillRect(head.x - radius, head.y - radius, radius * 2, radius * 2);
  }

  function render(time) {
    // The tip reaches the visible peak just before it leaves the canvas.
    // Use the animation clock for the light too, so pausing freezes both.
    const rise = Math.max(0, (time - (drawTime - 160)) / 160);
    const decay = Math.max(0, (duration - time) / (duration - drawTime));
    const intensity = Math.min(rise, decay, 1);
    cover.style.setProperty('--flash', intensity ** 2 * (3 - 2 * intensity));
    if (time >= drawTime + 260) {
      ctx.drawImage(plate, 0, 0);
      return;
    }
    const progress = time / drawTime;
    const distance = 2310 * (.58 * progress + .42 * progress ** 2);
    const head = point(distance);

    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    if (time > 0) drawTrail(distance, head, Math.min(1, head.x / 1440));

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

  source.onload = () => {
    preparePlate();
    ready = true;
    render(elapsed);
    toggle.hidden = false;
    sync();
  };
  source.onerror = () => {
    const fallback = new Image();
    fallback.className = 'curve';
    fallback.alt = '';
    fallback.src = 'assets/incandescence.jpg';
    canvas.replaceWith(fallback);
  };
  source.src = 'assets/curve.webp';
})();
