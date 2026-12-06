/**
 * In-page extraction script, passed to page.evaluate() as a STRING so that the TypeScript
 * runner (tsx/esbuild) cannot inject helpers that do not exist inside the browser.
 *
 * It collects structure and metadata only. It never reads input values (except the visible
 * label of submit/button inputs), cookies, localStorage, sessionStorage or headers.
 */

export interface FieldInfo {
  tag: string;
  type?: string;
  name?: string;
  id?: string;
  label?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  pattern?: string;
  minLength?: number;
  maxLength?: number;
  min?: string;
  max?: string;
  step?: string;
  autocomplete?: string;
  multiple?: boolean;
  accept?: string;
  helpText?: string;
  options?: string[];
  optionCount?: number;
}

export interface Extraction {
  meta: Record<string, string | undefined>;
  headings: { level: number; text: string; visible: boolean }[];
  landmarks: Record<string, number>;
  navigation: { label: string; selector: string; links: { text: string; href: string }[] }[];
  links: { text: string; href: string; region: string; target?: string; visible: boolean }[];
  buttons: { text: string; tag: string; type?: string; ariaLabel?: string; disabled: boolean; inForm: boolean; selector: string; visible: boolean }[];
  forms: { index: number; id?: string; name?: string; action: string; method: string; selector: string; fields: FieldInfo[] }[];
  fieldsOutsideForms: FieldInfo[];
  widgets: { tag: string; role?: string; text: string; ariaExpanded?: string; ariaHasPopup?: string; ariaControls?: string; toggle?: string; selector: string; visible: boolean }[];
  tables: { selector: string; headers: string[]; rowCount: number }[];
  images: { total: number; missingAlt: number };
  iframes: string[];
  styles: Record<string, string | number>[];
  palette: { colors: [string, number][]; backgrounds: [string, number][]; fonts: [string, number][]; fontSizes: [string, number][] };
  cssVariables: Record<string, string>;
  mediaQueries: string[];
  mainTextExcerpt: string;
  documentSize: { width: number; height: number };
}

export const EXTRACT_SCRIPT = String.raw`(() => {
  const MAX = 300;
  const clean = (s, n) => (s || '').replace(/\s+/g, ' ').trim().slice(0, n || 200);
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none';
  };
  const cssPath = (el) => {
    const parts = [];
    let e = el;
    while (e && e.nodeType === 1 && parts.length < 4) {
      let p = e.tagName.toLowerCase();
      if (e.id) { parts.unshift(p + '#' + e.id); break; }
      const cls = Array.from(e.classList).filter(c => !/^\d/.test(c)).slice(0, 2);
      if (cls.length) p += '.' + cls.join('.');
      parts.unshift(p);
      e = e.parentElement;
    }
    return parts.join(' > ');
  };
  const labelFor = (el) => {
    if (el.id) {
      const l = document.querySelector('label[for="' + CSS.escape(el.id) + '"]');
      if (l) return clean(l.textContent);
    }
    const parent = el.closest('label');
    if (parent) return clean(parent.textContent);
    const lb = el.getAttribute('aria-labelledby');
    if (lb) return clean(lb.split(/\s+/).map(id => (document.getElementById(id) || {}).textContent || '').join(' '));
    return clean(el.getAttribute('aria-label') || el.getAttribute('title') || '');
  };
  const num = (v) => (v === null || v === undefined || v === '' || Number(v) < 0 ? undefined : Number(v));
  const attr = (el, a) => el.getAttribute(a) || undefined;
  const fieldInfo = (el) => {
    const tag = el.tagName.toLowerCase();
    const type = tag === 'input' ? (el.getAttribute('type') || 'text').toLowerCase() : (tag === 'select' ? 'select' : tag === 'textarea' ? 'textarea' : attr(el, 'type'));
    if (type === 'hidden') return { tag, type, name: attr(el, 'name') };
    const info = {
      tag, type,
      name: attr(el, 'name'), id: el.id || undefined,
      label: labelFor(el) || undefined,
      placeholder: attr(el, 'placeholder'),
      required: el.required || el.getAttribute('aria-required') === 'true' || undefined,
      disabled: el.disabled || undefined,
      readOnly: el.readOnly || undefined,
      pattern: attr(el, 'pattern'),
      minLength: num(el.getAttribute('minlength')),
      maxLength: num(el.getAttribute('maxlength')),
      min: attr(el, 'min'), max: attr(el, 'max'), step: attr(el, 'step'),
      autocomplete: attr(el, 'autocomplete'),
      multiple: el.multiple || undefined,
      accept: attr(el, 'accept'),
    };
    const describedBy = el.getAttribute('aria-describedby');
    if (describedBy) info.helpText = clean(describedBy.split(/\s+/).map(id => (document.getElementById(id) || {}).textContent || '').join(' '), 200) || undefined;
    if (tag === 'select') {
      const opts = Array.from(el.options);
      info.optionCount = opts.length;
      info.options = opts.slice(0, 50).map(o => clean(o.textContent, 80));
    }
    if (tag === 'button' || (tag === 'input' && ['submit', 'button', 'reset'].includes(type))) {
      info.label = clean(tag === 'input' ? el.value : el.textContent, 80);
    }
    return info;
  };
  const region = (el) => el.closest('header,[role=banner]') ? 'header' : el.closest('footer,[role=contentinfo]') ? 'footer'
    : el.closest('nav,[role=navigation]') ? 'nav' : el.closest('aside,[role=complementary]') ? 'aside' : el.closest('main,[role=main]') ? 'main' : 'other';
  const q = (s) => Array.from(document.querySelectorAll(s));
  const metaContent = (sel) => { const m = document.querySelector(sel); return m ? (m.getAttribute('content') || m.getAttribute('href') || undefined) : undefined; };

  const meta = {
    title: document.title,
    description: metaContent('meta[name="description"]'),
    canonical: metaContent('link[rel="canonical"]'),
    lang: document.documentElement.lang || undefined,
    viewport: metaContent('meta[name="viewport"]'),
    ogTitle: metaContent('meta[property="og:title"]'),
    ogType: metaContent('meta[property="og:type"]'),
    generator: metaContent('meta[name="generator"]'),
    robots: metaContent('meta[name="robots"]'),
    favicon: metaContent('link[rel~="icon"]'),
  };

  const headings = q('h1,h2,h3,h4,h5,h6').slice(0, MAX).map(h => ({ level: Number(h.tagName[1]), text: clean(h.textContent), visible: visible(h) }));
  const landmarks = {};
  for (const s of ['header', 'nav', 'main', 'footer', 'aside', 'section', 'article', 'form', 'dialog', '[role=banner]', '[role=navigation]', '[role=main]', '[role=contentinfo]', '[role=search]']) landmarks[s] = q(s).length;

  const navigation = q('nav,[role=navigation]').slice(0, 20).map(n => ({
    label: clean(n.getAttribute('aria-label') || ''),
    selector: cssPath(n),
    links: Array.from(n.querySelectorAll('a[href]')).slice(0, 150).map(a => ({ text: clean(a.textContent || a.getAttribute('aria-label') || a.title, 100), href: a.href })),
  }));

  const links = q('a[href]').slice(0, MAX * 2).map(a => ({
    text: clean(a.textContent || a.getAttribute('aria-label') || a.title, 120),
    href: a.href, region: region(a), target: a.target || undefined, visible: visible(a),
  }));

  const buttons = q('button,[role=button],input[type=submit],input[type=button],input[type=reset]').slice(0, MAX).map(b => ({
    text: clean(b.tagName === 'INPUT' ? b.value : (b.textContent || b.getAttribute('aria-label') || b.title), 100),
    tag: b.tagName.toLowerCase(), type: b.getAttribute('type') || undefined,
    ariaLabel: b.getAttribute('aria-label') || undefined,
    disabled: !!b.disabled || b.getAttribute('aria-disabled') === 'true',
    inForm: !!b.closest('form'), selector: cssPath(b), visible: visible(b),
  }));

  const isField = (e) => ['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(e.tagName);
  const forms = Array.from(document.forms).slice(0, 50).map((f, index) => ({
    index, id: f.id || undefined, name: f.getAttribute('name') || undefined,
    action: f.getAttribute('action') ? f.action : '',
    method: (f.getAttribute('method') || 'get').toLowerCase(),
    selector: cssPath(f),
    fields: Array.from(f.elements).filter(isField).slice(0, 150).map(fieldInfo),
  }));
  const fieldsOutsideForms = q('input,select,textarea').filter(e => !e.form).slice(0, 150).map(fieldInfo);

  const widgets = q('[aria-expanded],[aria-haspopup],[role=tab],[role=tablist],[role=dialog],[role=menu],[role=menubar],[role=combobox],[role=listbox],[role=switch],details,dialog,[data-toggle],[data-bs-toggle],[aria-controls]')
    .slice(0, MAX).map(el => ({
      tag: el.tagName.toLowerCase(), role: el.getAttribute('role') || undefined,
      text: clean(el.textContent, 80),
      ariaExpanded: el.getAttribute('aria-expanded') || undefined,
      ariaHasPopup: el.getAttribute('aria-haspopup') || undefined,
      ariaControls: el.getAttribute('aria-controls') || undefined,
      toggle: el.getAttribute('data-bs-toggle') || el.getAttribute('data-toggle') || undefined,
      selector: cssPath(el), visible: visible(el),
    }));

  const tables = q('table,[role=table],[role=grid]').slice(0, 30).map(t => ({
    selector: cssPath(t),
    headers: Array.from(t.querySelectorAll('th,[role=columnheader]')).slice(0, 40).map(th => clean(th.textContent, 60)),
    rowCount: t.querySelectorAll('tr,[role=row]').length,
  }));

  const imgs = q('img');
  const images = { total: imgs.length, missingAlt: imgs.filter(i => !i.hasAttribute('alt')).length };
  const iframes = q('iframe[src]').slice(0, 30).map(f => f.src);

  const pick = (sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return { selector: sel, fontFamily: cs.fontFamily, fontSize: cs.fontSize, fontWeight: cs.fontWeight, lineHeight: cs.lineHeight,
      color: cs.color, backgroundColor: cs.backgroundColor, borderRadius: cs.borderRadius, border: cs.border, boxShadow: cs.boxShadow,
      padding: cs.padding, margin: cs.margin, maxWidth: cs.maxWidth, width: Math.round(r.width), height: Math.round(r.height) };
  };
  const styles = ['body', 'header', 'nav', 'main', 'footer', 'h1', 'h2', 'h3', 'p', 'a', 'button', '.btn', 'input[type=text],input[type=email],input:not([type])', 'select', 'textarea',
    '.container', '[class*=container]', '[class*=card]', 'table', 'th', 'td'].map(pick).filter(Boolean);

  const freq = (arr) => { const m = new Map(); for (const v of arr) if (v) m.set(v, (m.get(v) || 0) + 1); return Array.from(m.entries()).sort((a, b) => b[1] - a[1]).slice(0, 20); };
  const sample = q('body *').filter(visible).slice(0, 2000).map(el => getComputedStyle(el));
  const palette = {
    colors: freq(sample.map(s => s.color)),
    backgrounds: freq(sample.map(s => s.backgroundColor).filter(c => c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent')),
    fonts: freq(sample.map(s => s.fontFamily)),
    fontSizes: freq(sample.map(s => s.fontSize)),
  };

  const cssVariables = {};
  const mediaQueries = new Set();
  for (const sheet of Array.from(document.styleSheets)) {
    let rules;
    try { rules = sheet.cssRules; } catch (e) { continue; }
    for (const rule of Array.from(rules || [])) {
      if (rule.selectorText === ':root' && rule.style) {
        for (const prop of Array.from(rule.style)) if (prop.startsWith('--') && Object.keys(cssVariables).length < 300) cssVariables[prop] = rule.style.getPropertyValue(prop).trim();
      }
      if (rule.media && rule.media.mediaText && mediaQueries.size < 100) mediaQueries.add(rule.media.mediaText);
    }
  }

  const mainEl = document.querySelector('main,[role=main]') || document.body;
  return {
    meta, headings, landmarks, navigation, links, buttons, forms, fieldsOutsideForms, widgets, tables, images, iframes,
    styles, palette, cssVariables, mediaQueries: Array.from(mediaQueries),
    mainTextExcerpt: clean(mainEl ? mainEl.innerText : '', 1500),
    documentSize: { width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight },
  };
})()`;
