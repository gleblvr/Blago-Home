'use strict';

const cfg = window.BLAGO_CONFIG || {};
const translations = window.BLAGO_TOURIST_I18N;
const supportedLanguages = ['he', 'en', 'ru'];
const languageLabels = {he: 'בחירת שפה', en: 'Choose language', ru: 'Выбор языка'};
const staticRoute = location.pathname.match(/^\/static\/(he|en|ru)\/(?:([^/]+)\/)?$/);
const propertyParam = () => (staticRoute ? staticProperty : new URLSearchParams(location.search).get('property')) || (staticRoute?.[2] ? decodeURIComponent(staticRoute[2]) : null);
const staticUrl = (lang,id,section="/") => section+'static/'+lang+'/'+(id?encodeURIComponent(id)+'/':'');
const staticProperty = staticRoute?.[2] ? decodeURIComponent(staticRoute[2]) : null;
const staticPath = (language, id = null) => '/static/' + language + '/' + (id ? encodeURIComponent(id) + '/' : '');
let currentLanguage = getInitialLanguage();
let propertiesData = null;
const t = key => translations[currentLanguage][key] ?? translations.he[key] ?? key;
const safeUrl = value => { try { const url = new URL(value, location.href); return ['https:', 'http:'].includes(url.protocol) ? url.href : ''; } catch { return ''; } };
const el = (tag, text, className) => { const node = document.createElement(tag); if (text !== undefined) node.textContent = text; if (className) node.className = className; return node; };

function getInitialLanguage() {
  if (staticRoute) return staticRoute[1];
  const queryLanguage = new URLSearchParams(location.search).get('lang');
  if (staticRoute) return staticRoute[1];
  if (supportedLanguages.includes(queryLanguage)) return queryLanguage;
  try { const saved = localStorage.getItem('blagoTouristLanguage'); if (supportedLanguages.includes(saved)) return saved; } catch {}
  return 'he';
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
  document.querySelectorAll('[data-brand-link]').forEach(node => { node.href = staticRoute ? staticPath(currentLanguage) : '?lang=' + currentLanguage; node.setAttribute('aria-label', dictionary.brandHome); });
  document.querySelectorAll('[data-business-link]').forEach(node => { node.href = '/business/static/' + currentLanguage + '/'; });
  document.getElementById('menu').setAttribute('aria-label', dictionary.openMenu);
  const languageSelect = document.getElementById('language-select');
  languageSelect.value = currentLanguage;
  languageSelect.setAttribute('aria-label', languageLabels[currentLanguage]);
}

function photo(photoData, name) {
  const frame = el('div', undefined, 'tour-photo' + (photoData.top === undefined ? ' regular' : ''));
  if (photoData.top !== undefined) {
    frame.style.setProperty('--top', photoData.top + '%');
    frame.style.setProperty('--mobile-top', (photoData.mobileTop ?? photoData.top) + '%');
  }
  const image = el('img');
  image.src = safeUrl(photoData.src); image.alt = name; image.loading = 'lazy';
  frame.append(image);
  return frame;
}

function playLabel() {
  return {he: 'הפעלת וידאו', en: 'Play video', ru: 'Воспроизвести видео'}[currentLanguage];
}

function videoPreview(videoData, name, posterPhoto) {
  const frame = posterPhoto ? photo(posterPhoto, name) : el('div', undefined, 'tour-photo regular');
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

async function getProperties() {
  if (propertiesData) return propertiesData;
  if (cfg.supabaseUrl && cfg.supabaseAnonKey) {
    const response = await fetch(cfg.supabaseUrl + '/rest/v1/website_properties?order=sort_order.asc', {headers:{apikey:cfg.supabaseAnonKey}});
    if (!response.ok) throw Error(t('loadError'));
    propertiesData = await response.json();
  } else {
    const response = await fetch('data/properties.json');
    if (!response.ok) throw Error(t('loadError'));
    propertiesData = await response.json();
  }
  return propertiesData;
}

function detailUrl(id) { if (staticRoute) return staticUrl(currentLanguage,id); return '?property=' + encodeURIComponent(id) + '&lang=' + currentLanguage; }

async function render() {
  try {
    const properties = (await getProperties()).filter(property => property.visible);
    const id = propertyParam();
    if (id) return renderDetail(properties, id);
    const cards = document.getElementById('cards');
    cards.replaceChildren();
    if (!properties.length) cards.append(el('p', t('empty'), 'tour-empty'));
    properties.forEach(property => {
      const name = localizeProperty(property, 'name') || property.name;
      const card = el('article', undefined, 'tour-card');
      if (property.photos?.length) {
        const photoLink = el('a', undefined, 'tour-card-photo-link');
        photoLink.href = detailUrl(property.id);
        photoLink.setAttribute('aria-label', `${t('details')}: ${name}`);
        photoLink.append(photo(property.photos[0], name));
        card.append(photoLink);
      }
      const content = el('div', undefined, 'tour-card-content');
      content.append(el('h3', name), el('p', localizeProperty(property, 'location') || t('eilatIsrael'), 'tour-location'), el('p', t('priceRequest'), 'tour-price'));
      const link = el('a', t('details'), 'tour-card-link'); link.href = detailUrl(property.id);
      content.append(link); card.append(content); cards.append(card);
    });
  } catch (error) {
    const target = document.getElementById('cards') || document.querySelector('main');
    target.replaceChildren(el('p', error.message, 'tour-empty'));
  }
}

function appendTour(section, path) {
  const url = path + '&lang=' + currentLanguage;
  const [open, close] = {
    ru: ['Открыть 3D-тур', 'Закрыть 3D-тур'],
    en: ['Explore in 3D', 'Close 3D tour'],
    he: ['פתיחת סיור תלת־ממדי', 'סגירת סיור תלת־ממדי']
  }[currentLanguage];
  const button = el('button', open, 'mango-toggle');
  button.type = 'button';
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-controls', 'mango-viewer');
  const panel = el('div');
  panel.id = 'mango-viewer';
  panel.hidden = true;
  button.onclick = () => {
    if (panel.hidden) {
      const frame = el('iframe');
      frame.title = section.querySelector('h1').textContent + ' · ' + open;
      frame.allowFullscreen = true;
      frame.src = url;
      if (typeof window.gtag === 'function') window.gtag('event', 'tour_start', {site_language:currentLanguage,property_id:propertyParam()});
      panel.append(frame);
      panel.hidden = false;
      button.textContent = close;
      button.scrollIntoView({block: 'start'});
    } else {
      panel.replaceChildren();
      panel.hidden = true;
      button.textContent = open;
    }
    button.setAttribute('aria-expanded', String(!panel.hidden));
  };
  section.append(button, panel);
}

function renderDetail(properties, id) {
  const property = properties.find(item => item.id === id);
  const main = document.querySelector('main'); main.replaceChildren();
  const section = el('section', undefined, 'tour-detail tour-wrap');
  const back = el('a', t('back'), 'tour-back'); back.href = (staticRoute ? staticPath(currentLanguage) : '?lang=' + currentLanguage) + '#properties'; if (staticRoute) back.href = staticUrl(currentLanguage,null)+'#properties'; section.append(back);
  if (!property) { section.append(el('h1', t('notFound')), el('p', t('notFoundText'))); main.append(section); return; }
  const name = localizeProperty(property, 'name') || property.name;
  document.title = name + ' — BLAGO home';
  // Keep property-specific search metadata in sync with the visible description.
  const factsForSearch = window.BLAGO_FEATURES.facts(property,currentLanguage,false).rows;
  const numericFacts = factsForSearch.filter(f => ['capacity','separate_beds','bedrooms'].includes(f.key)).map(f => f.label + ': ' + f.value);
  const searchLead = {he:'דירת נופש באילת ללא תיווך',en:'Direct holiday apartment rental in Eilat',ru:'Аренда квартиры в Эйлате без маклера'}[currentLanguage];
  const detailDescription = [name,searchLead,...numericFacts,localizeProperty(property,'description').trim()].filter(Boolean).join('. ');
  if (detailDescription) document.querySelector('meta[name="description"]').content = detailDescription;
  document.querySelector('meta[property="og:title"]').content = document.title;
  if (detailDescription) document.querySelector('meta[property="og:description"]').content = detailDescription;
  section.append(el('div', t('detailEyebrow'), 'tour-kicker'), el('h1', name));
  if (id === 'property-338ac7a2-8233-4798-bb04-50374a65e88e') appendTour(section, '/tour/mango-v9/?v=3');
  else if (id === 'la-1') appendTour(section, '/tour/la-1/?v=1');
  const gallery = el('div', undefined, 'tour-gallery');
  (property.photos || []).forEach(item => gallery.append(photo(item, name)));
  if (property.video) gallery.append(videoPreview(property.video, name, property.photos?.[0]));
  section.append(gallery);
  const info = el('div', undefined, 'tour-detail-copy');
  info.append(el('h2', t('about')), el('p', localizeProperty(property, 'description')));
  const facts=window.BLAGO_FEATURES.render(property,currentLanguage,false);if(facts)info.append(facts);
  info.append(el('h3', t('priceRequest')));section.append(info);main.append(section);
}

async function setLanguage(language) {
  if (!supportedLanguages.includes(language)) return;
  if (staticRoute) { location.assign(staticPath(language, staticProperty) + location.hash); return; }
  currentLanguage = language;
  try { localStorage.setItem('blagoTouristLanguage', language); } catch {}
  if (staticRoute) { location.assign(staticUrl(language,propertyParam())+location.hash); return; }
  const url = new URL(location.href); url.searchParams.set('lang', language); history.replaceState({}, '', url);
  applyLanguage(); await render();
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
