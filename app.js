'use strict';

const cfg = window.BLAGO_CONFIG || {};
const translations = window.BLAGO_I18N;
const supportedLanguages = ['ru', 'en', 'he'];
const languageLabels = {ru: 'Выбор языка', en: 'Choose language', he: 'בחירת שפה'};
const isBusinessPage = location.pathname.includes('/business/');
const staticRoute = location.pathname.match(/^\/business\/static\/(he|en|ru)\/(?:([^/]+)\/)?$/);
const propertyParam = () => (staticRoute ? staticProperty : new URLSearchParams(location.search).get('property')) || (staticRoute?.[2] ? decodeURIComponent(staticRoute[2]) : null);
const staticUrl = (lang,id,section="/business/") => section+'static/'+lang+'/'+(id?encodeURIComponent(id)+'/':'');
const staticProperty = staticRoute?.[2] ? decodeURIComponent(staticRoute[2]) : null;
const staticPath = (language, id = null) => '/business/static/' + language + '/' + (id ? encodeURIComponent(id) + '/' : '');
let currentLanguage = getInitialLanguage();
let propertiesData = null;
const t = key => translations[currentLanguage][key] ?? translations.ru[key] ?? key;
const safeUrl = value => { try { const url = new URL(value, location.href); return ['https:', 'http:'].includes(url.protocol) ? url.href : ''; } catch { return ''; } };
const el = (tag, text, className) => { const node = document.createElement(tag); if (text !== undefined) node.textContent = text; if (className) node.className = className; return node; };

function getInitialLanguage() {
  if (staticRoute) return staticRoute[1];
  const queryLanguage = new URLSearchParams(location.search).get('lang');
  if (staticRoute) return staticRoute[1];
  if (supportedLanguages.includes(queryLanguage)) return queryLanguage;
  try { const saved = localStorage.getItem('blagoLanguage'); if (supportedLanguages.includes(saved)) return saved; } catch {}
  const browserLanguage = (navigator.language || '').toLowerCase();
  if (browserLanguage.startsWith('he')) return 'he';
  if (browserLanguage.startsWith('en')) return 'en';
  return 'ru';
}

function localizeProperty(property, field) {
  return property.translations?.[currentLanguage]?.[field] || property[field] || '';
}

function applyLanguage() {
  const dictionary = translations[currentLanguage];
  document.documentElement.lang = currentLanguage;
  document.documentElement.dir = currentLanguage === 'he' ? 'rtl' : 'ltr';
  document.title = dictionary.pageTitle;
  const propertyId = propertyParam();
  const seoUrl = new URL(staticPath(currentLanguage, propertyId), 'https://blago-home.co.il');
  document.querySelector('link[rel="canonical"]').href = seoUrl.href;
  document.querySelectorAll('link[hreflang]').forEach(link => {
    link.href = new URL(staticPath(link.hreflang === 'x-default' ? 'he' : link.hreflang, propertyId), seoUrl.origin).href;
  });
  for (const [key, value] of Object.entries({'og:title':dictionary.pageTitle,'og:description':dictionary.metaDescription,'og:url':seoUrl.href,'og:locale':{he:'he_IL',en:'en_US',ru:'ru_RU'}[currentLanguage]})) {
    let meta = document.querySelector('meta[property="'+key+'"]');
    if (!meta) { meta = document.createElement('meta'); meta.setAttribute('property',key); document.head.append(meta); }
    meta.content = value;
  }
  document.querySelector('meta[name="description"]').content = dictionary.metaDescription;
  document.querySelectorAll('[data-i18n]').forEach(node => { const value = dictionary[node.dataset.i18n]; if (value !== undefined && !Array.isArray(value)) node.textContent = value; });
  document.querySelectorAll('[data-i18n-html]').forEach(node => { const value = dictionary[node.dataset.i18nHtml]; if (value !== undefined) node.innerHTML = value; });
  document.querySelectorAll('[data-i18n-aria]').forEach(node => { const value = dictionary[node.dataset.i18nAria]; if (value !== undefined) node.setAttribute('aria-label', value); });
  document.querySelectorAll('[data-brand-link]').forEach(node => { node.href = (isBusinessPage ? 'business/' : './') + '?lang=' + currentLanguage; node.setAttribute('aria-label', dictionary.brandHome); });
  document.querySelectorAll('[data-tourist-link]').forEach(node => { node.href = './?lang=' + currentLanguage; });
  document.getElementById('menu').setAttribute('aria-label', dictionary.openMenu);
  const languageSelect = document.getElementById('language-select');
  languageSelect.value = currentLanguage;
  languageSelect.setAttribute('aria-label', languageLabels[currentLanguage]);
}

function photo(photoData, name) {
  const frame = el('div', undefined, 'photo' + (photoData.top === undefined ? ' regular' : ''));
  if (photoData.top !== undefined) {
    frame.style.setProperty('--top', photoData.top + '%');
    frame.style.setProperty('--mobile-top', (photoData.mobileTop ?? photoData.top) + '%');
  }
  const image = el('img'); image.src = safeUrl(photoData.src); image.alt = name; image.loading = 'lazy'; frame.append(image); return frame;
}

function playLabel() {
  return {ru: 'Воспроизвести видео', en: 'Play video', he: 'הפעלת וידאו'}[currentLanguage];
}

function videoPreview(videoData, name, posterPhoto) {
  const frame = posterPhoto ? photo(posterPhoto, name) : el('div', undefined, 'photo regular');
  const url = safeUrl(videoData?.url);
  if (!url) return frame;
  const play = el('button', '▶', 'media-play');
  play.type = 'button';
  play.setAttribute('aria-label', playLabel());
  play.onclick = () => {
    const video = el('video');
    video.src = url;
    video.controls = true;
    video.autoplay = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.setAttribute('aria-label', name);
    frame.classList.add('playing');
    frame.replaceChildren(video);
    video.play().catch(() => {});
  };
  frame.append(play);
  return frame;
}

function amenities(property) {
  const list = el('div', undefined, 'amenities');
  window.BLAGO_FEATURES.legacyAmenities(property,currentLanguage).forEach(item => list.append(el('span', item)));
  return list;
}

async function getProperties() {
  if (propertiesData) return propertiesData;
  if (cfg.supabaseUrl && cfg.supabaseAnonKey) {
    const response = await fetch(cfg.supabaseUrl + '/rest/v1/website_properties?order=sort_order.asc', { headers: { apikey: cfg.supabaseAnonKey } });
    if (!response.ok) throw Error(t('loadError'));
    propertiesData = await response.json();
  } else {
    const response = await fetch('data/properties.json');
    if (!response.ok) throw Error(t('catalogError'));
    propertiesData = await response.json();
  }
  return propertiesData;
}

function detailUrl(id) { if (staticRoute) return staticUrl(currentLanguage,id); return (isBusinessPage ? 'business/' : './') + '?property=' + encodeURIComponent(id) + '&lang=' + currentLanguage; }

async function render() {
  try {
    const properties = (await getProperties()).filter(property => property.visible);
    const id = propertyParam();
    if (id) return renderDetail(properties, id);
    const cards = document.getElementById('cards');
    const caption = document.querySelector('[data-i18n="catalogCaption"]');
    const totals = ['capacity','separate_beds'].map(key => {
      const values = properties.map(p => p[key] == null || p[key] === '' ? NaN : Number(p[key]));
      return values.length && values.every(v => Number.isInteger(v) && v > 0) ? values.reduce((a,b)=>a+b,0) : null;
    });
    if (caption && totals.every(v => v !== null)) {
      const [guests,beds] = totals;
      const summary = {he:`קיבולת כוללת: עד ${guests} אורחים, ${beds} מקומות שינה נפרדים.`,en:`Total capacity: up to ${guests} guests, ${beds} separate sleeping places.`,ru:`Общая вместимость: до ${guests} гостей, ${beds} отдельных спальных мест.`}[currentLanguage];
      caption.textContent = t('catalogCaption') + ' ' + summary;
    }
    cards.replaceChildren();
    if (!properties.length) cards.append(el('p', t('empty'), 'empty'));
    properties.forEach(property => {
      const card = el('article', undefined, 'card');
      const name = localizeProperty(property, 'name') || property.name;
      if (property.photos?.length) {
        const photoLink = el('a', undefined, 'card-photo-link');
        photoLink.href = detailUrl(property.id);
        photoLink.setAttribute('aria-label', `${t('details')}: ${name}`);
        photoLink.append(photo(property.photos[0], name));
        card.append(photoLink);
      }
      const content = el('div', undefined, 'card-content');
      content.append(el('h3', name), el('p', localizeProperty(property, 'location') || t('eilatIsrael').split(',')[0], 'location'));
      const price = localizeProperty(property, 'price');
      if (price) content.append(el('p', price, 'price'));
      const amenityList=amenities(property); if(amenityList.childElementCount)content.append(amenityList);
      const link = el('a', t('details'), 'outline'); link.href = detailUrl(property.id); content.append(link); card.append(content); cards.append(card);
    });
  } catch (error) {
    const target = document.getElementById('cards') || document.querySelector('main');
    target.replaceChildren(el('p', error.message, 'empty'));
  }
}

function renderDetail(properties, id) {
  const property = properties.find(item => item.id === id);
  const main = document.querySelector('main'); main.replaceChildren();
  const section = el('section', undefined, 'detail wrap');
  const back = el('a', t('back'), 'back'); back.href = (staticRoute ? staticPath(currentLanguage) : (isBusinessPage ? 'business/' : './') + '?lang=' + currentLanguage) + '#properties'; if (staticRoute) back.href = staticUrl(currentLanguage,null)+'#properties'; section.append(back);
  if (!property) { section.append(el('h1', t('notFound')), el('p', t('notFoundText'))); main.append(section); return; }
  const name = localizeProperty(property, 'name') || property.name;
  document.title = name + ' — BLAGO home';
  // Keep property-specific search metadata in sync with the visible description.
  const factsForSearch = window.BLAGO_FEATURES.facts(property,currentLanguage,true).rows;
  const numericFacts = factsForSearch.filter(f => ['capacity','separate_beds','bedrooms'].includes(f.key)).map(f => f.label + ': ' + f.value);
  const searchLead = {he:'דירה למגורי עובדים באילת ללא תיווך',en:'Direct worker accommodation in Eilat',ru:'Жильё для рабочих в Эйлате без маклера'}[currentLanguage];
  const detailDescription = [name,searchLead,...numericFacts,localizeProperty(property,'description').trim()].filter(Boolean).join('. ');
  if (detailDescription) document.querySelector('meta[name="description"]').content = detailDescription;
  document.querySelector('meta[property="og:title"]').content = document.title;
  if (detailDescription) document.querySelector('meta[property="og:description"]').content = detailDescription;
  section.append(el('div', t('detailEyebrow'), 'eyebrow'), el('h1', name));
  const gallery = el('div', undefined, 'gallery');
  (property.photos || []).forEach(item => gallery.append(photo(item, name)));
  if (property.video) gallery.append(videoPreview(property.video, name, property.photos?.[0]));
  section.append(gallery);
  if(!window.BLAGO_FEATURES.hasAmenityData(property))section.append(amenities(property));
  const info = el('div', undefined, 'detail-info'); info.append(el('h2', t('about')), el('p', localizeProperty(property, 'description')));
  const facts=window.BLAGO_FEATURES.render(property,currentLanguage,true);if(facts)info.append(facts);
  info.append(el('h3', localizeProperty(property, 'price') || t('conditions')));section.append(info); main.append(section);
}

async function setLanguage(language) {
  if (!supportedLanguages.includes(language)) return;
  if (staticRoute) { location.assign(staticPath(language, staticProperty) + location.hash); return; }
  currentLanguage = language;
  try { localStorage.setItem('blagoLanguage', language); } catch {}
  if (staticRoute) { location.assign(staticUrl(language,propertyParam())+location.hash); return; }
  const url = new URL(location.href); url.searchParams.set('lang', language); history.replaceState({}, '', url);
  applyLanguage();
  await render();
}

document.getElementById('year').textContent = new Date().getFullYear();
document.getElementById('menu').onclick = () => { const nav = document.getElementById('nav'); const open = nav.classList.toggle('open'); document.getElementById('menu').setAttribute('aria-expanded', String(open)); };
document.querySelectorAll('nav a').forEach(link => link.addEventListener('click', () => { document.getElementById('nav').classList.remove('open'); document.getElementById('menu').setAttribute('aria-expanded', 'false'); }));
document.getElementById('language-select').addEventListener('change', event => setLanguage(event.target.value));
document.querySelectorAll('.copy-phone').forEach(button => button.addEventListener('click', async () => {
  const status = button.closest('.footer-contacts').querySelector('.copy-status');
  try { await navigator.clipboard.writeText(button.dataset.phone); status.textContent = t('copied'); }
  catch { status.textContent = button.dataset.phone; }
}));
applyLanguage();
render();
