const $ = (s) => document.querySelector(s),
  panel = $('#controls'),
  out = $('#out')
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';')
function field(key, label, value, options) {
  let elem = Array.isArray(options)
    ? '<select>' +
      options
        .map(
          (x) =>
            '<option ' +
            (value === x ? 'selected' : '') +
            '>' +
            esc(x) +
            '</option>',
        )
        .join('') +
      '</select>'
    : options === 'area'
      ? '<textarea maxlength="12000">' + esc(value) + '</textarea>'
      : '<input ' +
        (options
          ? 'type="range" min="' +
            options.min +
            '" max="' +
            options.max +
            '" step="' +
            (options.step || 1) +
            '"'
          : 'maxlength="90"') +
        ' value="' +
        esc(value) +
        '">'
  const el = document.createElement('label')
  el.innerHTML =
    label + (options?.min != null ? '<output></output>' : '') + elem
  panel.append(el)
  const input = el.lastElementChild
  input.id = key
  input.oninput = () => {
    if (el.querySelector('output'))
      el.querySelector('output').value = input.value
    render()
  }
  if (el.querySelector('output')) el.querySelector('output').value = input.value
}
const slider = (key, label, v, min, max, step = 1) =>
  field(key, label, v, { min, max, step })
const val = (k) => $('#' + k).value,
  num = (k) => +val(k)
const hero = (t, v) =>
  '<small>' + esc(t) + '</small><strong>' + esc(v) + '</strong>'
const bar = (label, x, max = 100, display = x) =>
  '<div class="line"><span>' +
  esc(label) +
  '</span><span>' +
  esc(display) +
  '</span></div><i><b style="width:' +
  Math.min(100, Math.max(0, (100 * x) / (max || 1))) +
  '%"></b></i>'
const button = (label, fn, host = panel) => {
  let b = document.createElement('button')
  b.textContent = label
  b.onclick = fn
  host.append(b)
  return b
}
const sum = (a) => a.reduce((x, y) => x + y, 0)
function rng(seed) {
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
function graph(arrays) {
  const lo = Math.min(...arrays.flat()),
    hi = Math.max(...arrays.flat())
  return (
    '<svg viewBox="0 0 500 170" role="img" aria-label="Series from first to last observation">' +
    [20, 85, 150]
      .map((y) => '<path stroke="#39505e" d="M0 ' + y + 'h500"/>')
      .join('') +
    arrays
      .map(
        (a, i) =>
          '<polyline fill="none" stroke="' +
          ['#96efd1', '#ffb684', '#9db5ff'][i] +
          '" stroke-width="3" points="' +
          a
            .map((x, j) =>
              [
                5 + (490 * j) / Math.max(1, a.length - 1),
                150 - (130 * (x - lo)) / (hi - lo || 1),
              ].join(','),
            )
            .join(' ') +
          '"/>',
      )
      .join('') +
    '</svg>'
  )
}
$('#reset').onclick = () => location.reload()

slider('home', 'Home expected goals', 1.7, 0.1, 4, 0.1)
slider('away', 'Away expected goals', 1.2, 0.1, 4, 0.1)
;['Home', 'Draw', 'Away'].forEach((k, i) =>
  slider('a' + i, k + ' odds', [2.1, 3.4, 3.5][i], 1.1, 12, 0.1),
)
function render() {
  const rand = rng(35),
    c = [0, 0, 0],
    m = c.map((_, i) => 1 / num('a' + i))
  function goals(mean) {
    let n = 0,
      p = rand()
    while (p > Math.exp(-mean)) {
      n++
      p *= rand()
    }
    return n
  }
  for (let i = 0; i < 10000; i++) {
    let d = goals(num('home')) - goals(num('away'))
    c[Math.sign(-d) + 1]++
  }
  out.innerHTML =
    hero('Implied margin', (100 * (sum(m) - 1)).toFixed(2) + '%') +
    '<small>10,000 simulations versus normalized market</small>' +
    c
      .map((x, i) =>
        bar(
          ['Home', 'Draw', 'Away'][i],
          x,
          10000,
          (x / 100).toFixed(1) +
            '% vs ' +
            ((100 * m[i]) / sum(m)).toFixed(1) +
            '%',
        ),
      )
      .join('')
  const pmf = (mean) => {
    let p = [Math.exp(-mean)]
    for (let i = 1; i <= 25; i++) p.push((p[i - 1] * mean) / i)
    return p
  }
  const probs = [0, 0, 0],
    scores = [],
    away = pmf(num('away'))
  pmf(num('home')).forEach((a, h) =>
    away.forEach((b, g) => {
      probs[1 + Math.sign(g - h)] += a * b
      scores.push([a * b, h + '–' + g])
    }),
  )
  out.innerHTML +=
    '<p>Poisson probabilities · scores through 25 per side</p>' +
    probs
      .map(
        (p, i) =>
          ['Home', 'Draw', 'Away'][i] + ' ' + (100 * p).toFixed(2) + '%',
      )
      .join(' / ') +
    '<p>Most likely scores</p>' +
    scores
      .sort((a, b) => b[0] - a[0])
      .slice(0, 5)
      .map(([v, k]) => bar(k, v, scores[0][0], (100 * v).toFixed(2) + '%'))
      .join('')
}

render()
