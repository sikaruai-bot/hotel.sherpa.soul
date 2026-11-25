const fs = require('fs');

const code = fs.readFileSync('dist/assets/index-gstLIb2B.js', 'utf-8');

// Find strings or function names to identify what's inside
const keywords = [
  'HomeHero', 'HomeRooms', 'HomeFacilities', 'HomeLocation', 'HomeTrekkers',
  'HomeGoogleReviews', 'HomeFAQ', 'HomeBookingCTA', 'HomeStats', 'HomeDirectOffer',
  'CMSProvider', 'Navbar', 'Footer', 'RoomsCard', 'RoomsPage'
];

keywords.forEach(k => {
  console.log(`Contains ${k}:`, code.includes(k));
});
