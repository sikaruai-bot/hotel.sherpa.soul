const fs = require('fs');
const r = fs.readFileSync('src/Components/RoomsComponents/RoomDetails.jsx', 'utf8');
console.log('RoomDetails has nav?', r.includes('<nav') || r.includes('Navbar'));
console.log('RoomDetails has footer?', r.includes('<footer') || r.includes('Footer'));
