// The same math as the app: the whole dose counts at once, then halves every half-life.
{
  const $ = (id) => document.getElementById(id);
  const mg = $("mg"), bed = $("bed"), when = $("when"), half = $("half"), line = $("line");
  const radios = [...document.querySelectorAll('input[name="drink"]')];
  const clock = (min) => {
    const m = ((Math.round(min) % 1440) + 1440) % 1440, h = Math.floor(m / 60);
    return `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
  };

  function draw(dose, start, end, hl, limit) {
    const W = 560, H = 250, L = 12, R = 12, T = 30, B = 34, span = Math.max(end - start, 30) + 120;
    const top = Math.max(dose, limit * 1.6), x = (m) => L + ((m - start) / span) * (W - L - R), y = (v) => H - B - (v / top) * (H - T - B);
    const pts = Array.from({ length: 61 }, (_, i) => { const m = start + (span * i) / 60; return `${x(m).toFixed(1)},${y(dose * 0.5 ** ((m - start) / 60 / hl)).toFixed(1)}`; });
    const atBed = dose * 0.5 ** ((end - start) / 60 / hl), color = atBed <= limit ? "#0e8a5f" : "#d3304a", bx = x(end);
    $("chart").innerHTML = `
      <polygon points="${x(start)},${y(0)} ${pts.join(" ")} ${x(start + span)},${y(0)}" fill="${color}" opacity=".13"/>
      <line x1="${L}" x2="${W - R}" y1="${y(limit)}" y2="${y(limit)}" stroke="#5d5672" stroke-dasharray="5 5"/>
      <text x="${L + 6}" y="${y(limit) + (y(0) - y(limit) > 24 ? 19 : -7)}">Sleep line</text>
      <line x1="${bx}" x2="${bx}" y1="${T}" y2="${y(0)}" stroke="#5d5672" stroke-dasharray="2 5"/>
      <polyline points="${pts.join(" ")}" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="${bx}" cy="${y(atBed)}" r="8" fill="${color}" stroke="#fff" stroke-width="3"/>
      <text x="${L}" y="${H - 9}">${clock(start)}</text>
      <text x="${bx}" y="${H - 9}" text-anchor="${bx < 150 ? "start" : "middle"}">${bx < 150 ? "" : "Bed "}${bx < 90 ? "" : clock(end)}</text>`;
  }

  function update() {
    const dose = Math.min(Math.max(Number(mg.value) || 0, 0), 800), hl = Number(half.value), limit = Number(line.value);
    const [h, m] = (bed.value || "23:00").split(":").map(Number);
    // A bedtime before noon belongs to the following day.
    const end = h * 60 + m + (h < 12 ? 1440 : 0);
    when.max = end;
    const start = Math.min(Number(when.value), end);
    const atBed = dose * 0.5 ** ((end - start) / 60 / hl), fits = atBed <= limit;
    const call = dose <= limit ? null : Math.floor((end - hl * 60 * Math.log2(dose / limit)) / 5) * 5;

    radios.forEach((r) => { r.checked = Number(r.value) === dose; });
    $("whenOut").textContent = clock(start);
    when.setAttribute("aria-valuetext", clock(start));
    $("halfOut").textContent = `${hl} hours`;
    $("lineOut").textContent = `${limit} mg`;
    $("atBed").textContent = atBed > 0 && atBed < 1 ? "under 1 mg" : `${Math.round(atBed)} mg`;
    // Anything before 4 AM isn't a useful time for a drink that day.
    $("lastCall").textContent = call === null ? "Any time" : call < 240 ? "Doesn’t fit today" : clock(call);
    $("verdict").textContent = fits ? "This one fits your night." : "This would linger past bedtime.";
    $("verdict").className = `verdict ${fits ? "ok" : "late"}`;
    draw(dose, start, end, hl, limit);
  }

  radios.forEach((r) => r.addEventListener("change", () => { mg.value = r.value; update(); }));
  [mg, bed, when, half, line].forEach((el) => el.addEventListener("input", update));
  update();
}
