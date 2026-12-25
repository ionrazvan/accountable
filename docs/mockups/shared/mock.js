// Figures worked out from data.js, and the parts every option shares. Options differ in CSS and in their funnel.
const usd = n => '$' + Math.round(n).toLocaleString('en-US');
const day = iso => new Date(iso + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).replace('Sept', 'Sep');
const sum = (list, f) => list.reduce((total, x) => total + f(x), 0);
const isOpen = d => !['Won', 'Lost'].includes(d.stage);
const isLate = d => isOpen(d) && d.close < TODAY;
const stats = list => ({ count: list.length, value: sum(list, d => d.value), expected: sum(list, d => d.value * d.prob / 100) });
const stageDeals = s => DEALS.filter(d => d.stage === s);
const OPEN = stats(DEALS.filter(isOpen));
const WON = { value: sum(MONTHS, m => m[1]), count: sum(MONTHS, m => m[2]) };
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// Each open or won deal counts towards its stage and every one before it.
const FUNNEL = STAGES.slice(0, 5).map((s, i) => {
  const reached = STAGES.slice(i, 4).map(x => stats(stageDeals(x.name)));
  return { ...s, value: WON.value + sum(reached, r => r.value), count: WON.count + sum(reached, r => r.count) };
});

const PATHS = {
  Dashboard: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  Organizations: '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18"/><path d="M3 22h18M10 6h4M10 10h4M10 14h4M10 22v-4h4v4"/>',
  Contacts: '<circle cx="9" cy="7" r="4"/><path d="M2 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2M16 3.1a4 4 0 0 1 0 7.8M22 21v-2a4 4 0 0 0-3-3.9"/>',
  Deals: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2M2 13h20"/>',
  Pipeline: '<rect x="3" y="3" width="5" height="18" rx="1"/><rect x="10" y="3" width="5" height="12" rx="1"/><rect x="17" y="3" width="5" height="7" rx="1"/>',
  call: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3-8.7A2 2 0 0 1 4.100 2h3a2 2 0 0 1 2 1.700c.1 1 .4 1.900.7 2.800a2 2 0 0 1-.5 2.100L8.100 9.900a16 16 0 0 0 6 6l1.300-1.300a2 2 0 0 1 2.100-.4c.9.3 1.800.6 2.800.7a2 2 0 0 1 1.700 2z"/>',
  email: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  note: '<path d="M15 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9z"/><path d="M15 3v6h6"/>',
  stage: '<path d="m16 3 4 4-4 4M20 7H4M8 21l-4-4 4-4M4 17h16"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
};
const icon = (name, size = 18) => `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name]}</svg>`;
const put = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; return el; };

function renderNav(option, current) {
  const links = { Dashboard: `option-${option}-dashboard.html`, Pipeline: `option-${option}-pipeline.html` };
  put('nav', '<div><div class="brand">Accountable</div>' + ['Dashboard', 'Organizations', 'Contacts', 'Deals', 'Pipeline'].map(name =>
    `<a href="${links[name] || '#'}"${name === current ? ' aria-current="page"' : ''}>${icon(name, 20)}<span>${name}</span></a>`).join('') + '</div>');
}

function renderKpis() {
  const [, now] = MONTHS.at(-1), [, before] = MONTHS.at(-2);
  const overdue = FOLLOW_UPS.filter(f => f[2] < TODAY).length, today = FOLLOW_UPS.filter(f => f[2] === TODAY).length;
  put('kpis', [
    ['Revenue won this month', usd(now), `${plural(MONTHS.at(-1)[2], 'deal')}, ${usd(before)} last month`],
    ['Open pipeline', usd(OPEN.value), `${plural(OPEN.count, 'open deal')}`],
    ['Expected revenue', usd(OPEN.expected), 'Value times probability of close'],
    ['Follow-ups due', overdue + today, `<span class="late">${overdue} overdue</span> ${today} due today`],
  ].map(([label, value, note]) => `<div class="kpi"><h2>${label}</h2><div class="figure">${value}</div><p>${note}</p></div>`).join(''));
}

function renderLine({ height = 230, color = '#06D6A0', area = false } = {}) {
  const el = document.getElementById('line'), W = el.clientWidth, L = 62, R = 24, T = 30, B = 28, max = 60000;
  const x = i => L + i * (W - L - R) / 11, y = v => T + (1 - v / 65000) * (height - T - B);
  const points = MONTHS.map((m, i) => `${x(i)},${y(m[1])}`).join(' ');
  const ticks = [0, 20000, 40000, max].map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${L - 10}" y="${y(v) + 4}" text-anchor="end">${usd(v)}</text>`).join('');
  el.innerHTML = `<svg width="${W}" height="${height}" role="img" aria-label="Revenue won per month">${ticks}
    ${area ? `<polygon points="${x(0)},${y(0)} ${points} ${x(11)},${y(0)}" fill="${color}" opacity=".14"/>` : ''}
    <polyline points="${points}" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
    ${MONTHS.map((m, i) => `<g data-tip="${m[0]} 2026: ${usd(m[1])}"><rect x="${x(i) - 20}" y="${T}" width="40" height="${height - T - B}" fill="transparent"/><circle cx="${x(i)}" cy="${y(m[1])}" r="${i === 11 ? 6 : 4}" fill="${color}" stroke="#fff" stroke-width="2"/></g><text x="${x(i)}" y="${height - 6}" text-anchor="middle">${m[0]}</text>`).join('')}
    <text x="${W - R + 8}" y="${y(61400) - 14}" text-anchor="end" class="strong">${usd(61400)}</text></svg>`;
}

function renderBars({ height = 230, color = '#FFC145' } = {}) {
  const el = document.getElementById('bars'), W = el.clientWidth, T = 26, B = 28, slot = W / 12, w = Math.min(24, slot - 8);
  const base = height - B, h = n => n / 3 * (base - T);
  el.innerHTML = `<svg width="${W}" height="${height}" role="img" aria-label="Deals won per month">
    <line x1="0" x2="${W}" y1="${base}" y2="${base}" class="grid"/>
    ${MONTHS.map((m, i) => { const x = i * slot + (slot - w) / 2, t = base - h(m[2]);
      return `<path data-tip="${m[0]} 2026: ${plural(m[2], 'deal')} won" d="M${x},${base}V${t + 4}q0,-4 4,-4h${w - 8}q4,0 4,4V${base}z" fill="${color}"/><text x="${x + w / 2}" y="${t - 7}" text-anchor="middle" class="strong">${m[2]}</text><text x="${x + w / 2}" y="${height - 6}" text-anchor="middle">${slot < 32 ? m[0][0] : m[0]}</text>`; }).join('')}</svg>`;
}

function renderLists() {
  put('followups', FOLLOW_UPS.map(([what, who, date]) => {
    const when = date < TODAY ? `<span class="pill">Overdue</span>` : date === TODAY ? '<b>Today</b>' : '';
    return `<li><label><input type="checkbox" aria-label="Done: ${what}"><span class="what">${what}<small>${who}</small></span></label><span class="when">${when}<time>${day(date)}</time></span></li>`;
  }).join('') + `<li class="more"><button class="quiet">Show all ${FOLLOW_UPS_TOTAL}</button></li>`);
  put('activity', ACTIVITY.map(([type, what, who, when]) =>
    `<li><span class="kind ${type}">${icon(type, 16)}</span><span class="what">${what}<small>${who}</small></span><time>${when}</time></li>`).join(''));
}

function renderDashboard(option, { line, bars, funnel }) {
  renderNav(option, 'Dashboard');
  renderKpis();
  renderLists(); // before the charts, so they measure the final page width
  renderLine(line);
  renderBars(bars);
  funnel(document.getElementById('funnel'));
}

function renderPipeline(option, header) {
  renderNav(option, 'Pipeline');
  put('totals', `<div><span>Open pipeline</span><b>${usd(OPEN.value)}</b></div><div><span>Expected revenue</span><b>${usd(OPEN.expected)}</b></div>`);
  put('board', STAGES.map(s => {
    const deals = stageDeals(s.name), closed = ['Won', 'Lost'].includes(s.name);
    const cards = deals.map(d => `<a href="#" class="card"><strong>${d.name}</strong><span class="org">${d.org}</span>
      <span class="nums"><b>${usd(d.value)}</b><span class="prob" style="--p:${d.prob}%">${d.prob}%</span></span>
      <span class="date">${day(d.close)}${isLate(d) ? '<span class="pill">Late</span>' : ''}</span></a>`).join('');
    return `<section class="column ${s.name.toLowerCase()}" style="--c:${s.color}">${header(s, stats(deals), closed ? 'Last 90 days' : '')}<div class="cards">${cards}</div><button class="add">${icon('plus', 16)}Add deal</button></section>`;
  }).join(''));
}

// Tooltip for anything with data-tip.
const tip = Object.assign(document.createElement('div'), { className: 'tip', hidden: true });
document.body.append(tip);
document.addEventListener('mousemove', e => {
  const target = e.target.closest('[data-tip]');
  tip.hidden = !target;
  if (target) { tip.textContent = target.dataset.tip; tip.style.left = Math.min(e.clientX + 14, innerWidth - 200) + 'px'; tip.style.top = e.clientY - 38 + 'px'; }
});
