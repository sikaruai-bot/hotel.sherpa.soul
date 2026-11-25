const fs = require('fs');
const path = require('path');

// 1. GetInTouch.jsx
const gitPath = path.join(__dirname, '..', 'src', 'Components', 'ContactComponents', 'GetInTouch.jsx');
let git = fs.readFileSync(gitPath, 'utf8');

if (!git.includes('href: "tel:+9779851068219"')) {
  git = git.replace(
    'onClick: handlePhoneClick,',
    'href: "tel:+9779851068219",\n      onClick: handlePhoneClick,'
  );
  git = git.replace(
    'onClick: handleEmailClick,',
    'href: "mailto:info@hotelsherpasoul.com",\n      onClick: handleEmailClick,'
  );
  git = git.replace(
    'onClick: handleMapClick,',
    'href: "https://maps.app.goo.gl/nDB9DnLtb6taeaLRA",\n      onClick: handleMapClick,'
  );

  // Replace container div with a tag
  git = git.replace(
    /<div\s+key=\{index\}\s+onClick=\{info\.onClick\}\s+className="bg-white rounded-2xl p-6 shadow-lg cursor-pointer border border-gray-100"/,
    '<a\n                key={index}\n                href={info.href}\n                onClick={info.onClick}\n                target={info.href && info.href.startsWith("http") ? "_blank" : undefined}\n                rel={info.href && info.href.startsWith("http") ? "noopener noreferrer" : undefined}\n                className="block bg-white rounded-2xl p-6 shadow-lg cursor-pointer border border-gray-100 hover:shadow-xl transition-shadow text-left"'
  );

  // Close tag replace
  git = git.replace(
    /<p className="text-sm text-slate-500">\{info\.description\}<\/p>\s*<\/div>/,
    '<p className="text-sm text-slate-500">{info.description}</p>\n              </a>'
  );

  fs.writeFileSync(gitPath, git, 'utf8');
  console.log('GetInTouch.jsx updated with semantic links');
} else {
  console.log('GetInTouch.jsx already has links');
}
