// 計算は内部的にすべて mL で行う: 薬の量 = 水の量 ÷ 倍率
const $ = (id) => document.getElementById(id);
const inputs = { water: $('water'), ratio: $('ratio'), chem: $('chem') };
const tabs = document.querySelectorAll('.tabs button');
const chips = document.querySelectorAll('.chips button');

const LABELS = {
  chem: '必要な薬の量',
  water: '必要な水の量',
  ratio: '希釈倍率',
};

let mode = 'chem';
const units = { water: 'L', chem: 'mL' };

const toHalf = (s) => s.replace(/[０-９．]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));

// 全角数字・カンマを許容して数値化。不正・0以下は null
function parse(el) {
  const s = toHalf(el.value).replace(/[,，\s]/g, '');
  const n = Number(s);
  return s !== '' && Number.isFinite(n) && n > 0 ? n : null;
}

// 入力値を mL に換算
function ml(key) {
  const n = parse(inputs[key]);
  return n && (units[key] === 'L' ? n * 1000 : n);
}

// 有効数字3桁程度（整数部は丸めない）でカンマ区切り
function fmt(n) {
  const digits = n >= 100 ? 0 : n >= 10 ? 1 : n >= 1 ? 2 : Math.min(6, 2 - Math.floor(Math.log10(n)));
  return n.toLocaleString('ja-JP', { maximumFractionDigits: digits });
}

// 体積(mL)を読みやすい単位に。main と併記用 sub を返す
function volume(v) {
  if (v >= 1000) return { main: `${fmt(v / 1000)} L`, sub: `${fmt(v)} mL` };
  return { main: `${fmt(v)} mL`, sub: v >= 100 ? `${fmt(v / 1000)} L` : '' };
}

// 入力中も整数部にカンマを付ける（例: 5000 → 5,000）
function addCommas(el) {
  const raw = toHalf(el.value).replace(/[^\d.]/g, '');
  const [int, ...rest] = raw.split('.');
  const formatted = int.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ',')
    + (rest.length ? '.' + rest.join('') : '');
  if (formatted !== el.value) el.value = formatted;
}

function render() {
  const w = ml('water');
  const c = ml('chem');
  const r = parse(inputs.ratio);

  let out = null;
  if (mode === 'chem' && w && r) out = volume(w / r);
  if (mode === 'water' && c && r) out = volume(c * r);
  if (mode === 'ratio' && w && c) out = { main: `${fmt(w / c)} 倍`, sub: '' };

  $('result-label').textContent = LABELS[mode];
  $('result-main').textContent = out ? out.main : '—';
  $('result-sub').textContent = out && out.sub ? `（${out.sub}）` : ' ';

  chips.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.r) === r)));
}

function setMode(next) {
  mode = next;
  tabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.mode === mode)));
  document.querySelectorAll('.field').forEach((f) => {
    f.hidden = f.dataset.field === mode;
  });
  render();
}

tabs.forEach((t) => t.addEventListener('click', () => setMode(t.dataset.mode)));

Object.values(inputs).forEach((el) =>
  el.addEventListener('input', () => {
    addCommas(el);
    render();
  })
);

// 倍率ワンタップ
chips.forEach((b) =>
  b.addEventListener('click', () => {
    inputs.ratio.value = Number(b.dataset.r).toLocaleString('ja-JP');
    render();
  })
);

// mL / L 切替（入力済みの数値はそのまま、単位だけ切り替える）
document.querySelectorAll('.seg').forEach((seg) => {
  const key = seg.dataset.unitFor;
  seg.querySelectorAll('button').forEach((b) =>
    b.addEventListener('click', () => {
      units[key] = b.dataset.u;
      seg.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      render();
    })
  );
});

setMode('chem');

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
