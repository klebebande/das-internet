// Keep the gallery as ordinary HTML so it works without JavaScript.
// The live site. Matches CNAME and the CSP in index.html.
const site = 'https://dasinternet.online/';
const gallery = document.querySelector('#gallery');
const upload = document.querySelector('#upload');
const galleryBlock = /<div class="gallery">([\s\S]*?)<\/div>/g;
let photos = [];

function readPhotos(source) {
    const markup = uniqueBlock(source, galleryBlock)[1];
    const figure = /<figure><a href="(src\/gallery\/[a-f0-9-]+\.png)"><img src="\1" alt="[^"]*" loading="lazy"><\/a><figcaption>([^<]*)<\/figcaption><\/figure>/g;
    if (markup.replace(figure, '').trim()) throw Error('Unexpected gallery markup. Check about.html.');
    return Array.from(markup.matchAll(figure), m => ({ path: m[1], caption: decode(m[2]) }));
}

function galleryHTML() {
    const items = photos.map(({ path, caption }) => {
        const text = escapeText(caption);
        const alt = text.replaceAll('"', '&quot;') || 'Open full-size photo';
        return `<figure><a href="${path}"><img src="${path}" alt="${alt}" loading="lazy"></a><figcaption>${text}</figcaption></figure>`;
    });
    return '<div class="gallery">' + items.join('\n') + '</div>';
}

function showPhotos() {
    gallery.replaceChildren();
    for (const photo of photos) {
        const row = document.createElement('figure');
        const image = new Image();
        image.src = photo.preview || site + photo.path;
        image.alt = photo.caption || 'Gallery photo';
        const caption = document.createElement('input');
        caption.placeholder = 'Optional caption';
        caption.setAttribute('aria-label', 'Photo caption');
        caption.value = photo.caption;
        caption.oninput = () => { photo.caption = caption.value; };
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.textContent = 'Remove photo';
        remove.onclick = () => {
            photos = photos.filter(item => item !== photo);
            row.remove();
            updatePreview();
        };
        row.append(image, caption, remove);
        gallery.append(row);
    }
}

async function preparePhoto(file) {
    if (file.size > 10000000) throw Error('Choose PNG files under 10 MB each.');
    const header = new DataView(await file.slice(0, 24).arrayBuffer());
    if (header.byteLength < 24 || header.getUint32(0) !== 0x89504e47 || header.getUint32(4) !== 0x0d0a1a0a) {
        throw Error('Only PNG photos are supported.');
    }
    if (header.getUint32(16) * header.getUint32(20) > 40000000) throw Error('Choose a photo under 40 megapixels.');
    const image = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();
    return { path: 'src/gallery/' + crypto.randomUUID() + '.png', caption: '', preview: canvas.toDataURL('image/png') };
}

upload.onchange = () => run(async () => {
    const files = Array.from(upload.files);
    upload.value = '';
    statusLine.textContent = 'Preparing PNGs locally…';
    const batch = [];
    for (const file of files) batch.push(await preparePhoto(file));
    photos.push(...batch);
    showPhotos();
    statusLine.textContent = 'Review the photos before publishing.';
});

async function publishPhotos() {
    for (const photo of photos) {
        if (!photo.preview || photo.uploaded) continue;
        statusLine.textContent = 'Uploading photos to GitHub…';
        await saveFile(photo.path, photo.preview.split(',')[1]);
        photo.uploaded = true;
    }
}
