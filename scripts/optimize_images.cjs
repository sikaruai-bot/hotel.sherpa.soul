const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

async function optimizeImages() {
  console.log('🖼️ Starting image optimization with sharp...');

  // 1. Hero 480w generation for mobile viewports (Lighthouse mobile simulation)
  const heroSource = path.join(__dirname, '..', 'public', 'hero', 'hero_deluxe_room.webp');
  const hero480Dest = path.join(__dirname, '..', 'public', 'hero', 'hero_deluxe_room-480w.webp');
  if (fs.existsSync(heroSource)) {
    const inputBuf = fs.readFileSync(heroSource);
    const buf480 = await sharp(inputBuf)
      .resize({ width: 480, withoutEnlargement: true })
      .webp({ quality: 80, effort: 6 })
      .toBuffer();
    fs.writeFileSync(hero480Dest, buf480);
    console.log(`✓ Generated mobile hero 480w: ${(buf480.length / 1024).toFixed(1)} KB`);
  }

  // 2. Specific key images with targeted dimension constraints
  const specificTargets = [
    {
      file: 'public/qr.webp',
      width: 256,
      height: 256,
      quality: 80
    },
    {
      file: 'public/logo.webp',
      width: 400,
      quality: 82
    },
    {
      file: 'src/assets/logo.webp',
      width: 400,
      quality: 82
    },
    {
      file: 'public/triple.webp',
      width: 800,
      quality: 80
    },
    {
      file: 'public/changes_photo/singleBedWithSofa.webp',
      width: 800,
      quality: 80
    },
    {
      file: 'public/changes_photo/doubleBed.webp',
      width: 800,
      quality: 80
    },
    {
      file: 'public/changes_photo/deluxeRoom_ai.webp',
      width: 800,
      quality: 80
    },
    {
      file: 'public/changes_photo/doubleBedRoom.webp',
      width: 800,
      quality: 80
    },
    {
      file: 'src/assets/shared_kitchen_new.webp',
      width: 600,
      quality: 80
    },
    {
      file: 'src/assets/frontdesk_new.webp',
      width: 600,
      quality: 80
    }
  ];

  let savedBytes = 0;

  for (const target of specificTargets) {
    const fullPath = path.join(__dirname, '..', target.file);
    if (!fs.existsSync(fullPath)) continue;

    const inputBuf = fs.readFileSync(fullPath);
    const originalSize = inputBuf.length;
    let pipeline = sharp(inputBuf);
    if (target.width || target.height) {
      pipeline = pipeline.resize({
        width: target.width,
        height: target.height,
        withoutEnlargement: true
      });
    }
    const optimizedBuffer = await pipeline
      .webp({ quality: target.quality || 80, effort: 6 })
      .toBuffer();

    if (optimizedBuffer.length < originalSize) {
      fs.writeFileSync(fullPath, optimizedBuffer);
      const diff = originalSize - optimizedBuffer.length;
      savedBytes += diff;
      console.log(
        `✓ Optimized ${target.file}: ${(originalSize / 1024).toFixed(1)} KB -> ${(optimizedBuffer.length / 1024).toFixed(1)} KB (Saved ${(diff / 1024).toFixed(1)} KB)`
      );
    }
  }

  // Copy shared_kitchen_new.webp and frontdesk_new.webp to public/ to avoid 404s
  const kitchenSrc = path.join(__dirname, '..', 'src', 'assets', 'shared_kitchen_new.webp');
  const kitchenDst = path.join(__dirname, '..', 'public', 'shared_kitchen_new.webp');
  if (fs.existsSync(kitchenSrc)) {
    fs.copyFileSync(kitchenSrc, kitchenDst);
    console.log(`✓ Copied shared_kitchen_new.webp to public/`);
  }

  const frontdeskSrc = path.join(__dirname, '..', 'src', 'assets', 'frontdesk_new.webp');
  const frontdeskDst = path.join(__dirname, '..', 'public', 'frontdesk_new.webp');
  if (fs.existsSync(frontdeskSrc)) {
    fs.copyFileSync(frontdeskSrc, frontdeskDst);
    console.log(`✓ Copied frontdesk_new.webp to public/`);
  }

  // 3. General optimization for other large webp images > 60KB in public/
  function walkDir(dir) {
    let results = [];
    for (const f of fs.readdirSync(dir)) {
      const p = path.join(dir, f);
      const s = fs.statSync(p);
      if (s.isDirectory()) results = results.concat(walkDir(p));
      else if (f.endsWith('.webp') && s.size > 60000) results.push({ path: p, size: s.size, name: f });
    }
    return results;
  }

  const heavyWebps = walkDir(path.join(__dirname, '..', 'public'));
  for (const img of heavyWebps) {
    // Avoid double optimizing files handled in specificTargets
    if (specificTargets.some(t => path.resolve(__dirname, '..', t.file) === path.resolve(img.path))) continue;

    try {
      const inputBuf = fs.readFileSync(img.path);
      const origSize = inputBuf.length;
      const optBuf = await sharp(inputBuf)
        .webp({ quality: 80, effort: 6 })
        .toBuffer();

      if (optBuf.length < origSize * 0.95) {
        fs.writeFileSync(img.path, optBuf);
        const diff = origSize - optBuf.length;
        savedBytes += diff;
        console.log(`✓ Recompressed ${path.basename(img.path)}: ${(origSize / 1024).toFixed(1)} KB -> ${(optBuf.length / 1024).toFixed(1)} KB (Saved ${(diff / 1024).toFixed(1)} KB)`);
      }
    } catch (e) {
      console.warn(`Could not optimize ${img.name}:`, e.message);
    }
  }

  console.log(`🎉 Image optimization complete! Total direct savings: ${(savedBytes / 1024).toFixed(1)} KB`);
}

optimizeImages();
