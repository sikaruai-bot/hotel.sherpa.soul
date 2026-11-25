const fs = require('fs');
const files = [
  'src/Components/HomeComponents/HomeHero.jsx',
  'src/Components/HomeComponents/HomeDirectOffer.jsx',
  'src/Components/HomeComponents/HomeStats.jsx',
  'src/Components/HomeComponents/HomeRooms.jsx',
  'src/Components/HomeComponents/HomeFacilities.jsx',
  'src/Components/HomeComponents/HomeLocation.jsx',
  'src/Components/HomeComponents/HomeTrekkers.jsx',
  'src/Components/HomeComponents/HomeGoogleReviews.jsx',
  'src/Components/HomeComponents/HomeFAQ.jsx',
  'src/Components/HomeComponents/HomeBookingCTA.jsx',
  'src/Components/Navbar.jsx',
  'src/Components/Footer.jsx',
  'src/Components/HelperComponents/ActionButtons.jsx',
  'src/Pages/BookNowPage.jsx',
  'src/Pages/RoomsPage.jsx'
];

files.forEach(f => {
  if (fs.existsSync(f)) {
    const c = fs.readFileSync(f, 'utf8');
    const matches = [];
    if (c.includes('typeof window')) matches.push('typeof window');
    if (c.includes('Date.now()')) matches.push('Date.now()');
    if (c.includes('Math.random()')) matches.push('Math.random()');
    if (c.includes('localStorage.')) matches.push('localStorage');
    if (matches.length) {
      console.log(f + ': ' + matches.join(', '));
    }
  }
});
