const fs = require('fs');
const path = require('path');

const localesDir = path.resolve(__dirname, '..', 'src', 'Locales');

const translations = {
  en: 'Guest Reviews',
  ne: 'अतिथि समीक्षा',
  hi: 'अतिथि समीक्षाएँ',
  es: 'Opiniones de huéspedes',
  fra: 'Avis des clients',
  de: 'Gästebewertungen',
  it: 'Recensioni degli ospiti',
  pt: 'Avaliações de hóspedes',
  nl: 'Gastenbeoordelingen',
  rs: 'Отзывы гостей',
  ch: '住客点评',
  ja: 'ゲストレビュー',
  ko: '고객 이용후기',
  ar: 'آراء النزلاء',
  he: 'חוות דעת אורחים'
};

const files = fs.readdirSync(localesDir).filter(f => f.endsWith('.json'));

files.forEach(f => {
  const lang = f.replace('.json', '');
  const filePath = path.join(localesDir, f);
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));

  if (data.footer && data.footer.quickLinks && data.footer.quickLinks.links) {
    const label = translations[lang] || 'Guest Reviews';
    if (!data.footer.quickLinks.links.reviews) {
      data.footer.quickLinks.links.reviews = label;
      fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n', 'utf8');
      console.log(`✓ Added reviews to ${f}: "${label}"`);
    } else {
      console.log(`- ${f} already has reviews key`);
    }
  }
});

