// La foto se reduce y se guarda en este navegador, incluso sin conexión.
const app = document.querySelector('.respiro');
const picker = document.querySelector('#background-file');
const choose = document.querySelector('.choose-background');
const reset = document.querySelector('.reset-background');
const status = document.querySelector('.background-status');
const storageKey = '1respiro.background';
const jpegPrefix = 'data:image/jpeg;base64,';

function showBackground(photo) {
    if (photo) app.style.setProperty('--personal-background', 'url("' + photo + '")');
    else app.style.removeProperty('--personal-background');
    app.classList.toggle('personal-background', Boolean(photo));
    reset.hidden = !photo;
}

try {
    const saved = localStorage.getItem(storageKey);
    if (saved?.startsWith(jpegPrefix)) showBackground(saved);
} catch {
    // La guía de respiración también funciona sin acceso al almacenamiento.
}

async function preparePhoto(file) {
    const source = URL.createObjectURL(file);
    try {
        const image = new Image();
        image.src = source;
        await image.decode();
        const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const context = canvas.getContext('2d', { alpha: false });
        context.fillStyle = '#080f1c';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL('image/jpeg', 0.78);
    } finally {
        URL.revokeObjectURL(source);
    }
}

// El acceso directo y los ajustes comparten el mismo selector de archivo.
const header = app.querySelector('.controls');
const brand = header.querySelector('.brand');
const toolbar = document.createElement('div');
toolbar.className = 'background-toolbar';
const shortcut = document.createElement('button');
shortcut.className = 'background-shortcut';
shortcut.type = 'button';
shortcut.textContent = 'Elegir mi fondo';
const quickStatus = document.createElement('p');
quickStatus.className = 'background-quick-status';
quickStatus.setAttribute('role', 'status');

brand.before(toolbar);
const options = app.querySelector('.device-options');
const summary = options.querySelector('summary');
const panel = document.createElement('div');
panel.className = 'device-panel';
panel.append(...Array.from(options.children).filter(child => child !== summary));
options.append(panel);
summary.textContent = 'Ajustes';
toolbar.append(brand, shortcut, options, quickStatus);

document.addEventListener('pointerdown', event => {
    if (options.open && !options.contains(event.target)) options.open = false;
});
options.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
        options.open = false;
        summary.focus();
    }
});
let feedback = status;
function openPicker(messageArea) {
    feedback = messageArea;
    status.textContent = '';
    quickStatus.textContent = '';
    picker.click();
}
shortcut.addEventListener('click', () => openPicker(quickStatus));
choose.addEventListener('click', () => openPicker(status));
picker.addEventListener('change', async () => {
    const file = picker.files[0];
    picker.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        feedback.textContent = 'Elegí una foto JPG, PNG o WebP.';
        return;
    }
    shortcut.disabled = choose.disabled = reset.disabled = true;
    feedback.textContent = 'Preparando la foto…';
    try {
        const photo = await preparePhoto(file);
        try {
            localStorage.setItem(storageKey, photo);
        } catch {
            feedback.textContent = 'No se pudo guardar la foto. Revisá el espacio disponible o los permisos del navegador.';
            return;
        }
        showBackground(photo);
        feedback.textContent = 'Tu fondo quedó guardado en este dispositivo.';
    } catch {
        feedback.textContent = 'No pudimos abrir esa imagen. Probá con otra foto.';
    } finally {
        shortcut.disabled = choose.disabled = reset.disabled = false;
    }
});

reset.addEventListener('click', () => {
    try {
        localStorage.removeItem(storageKey);
        showBackground(null);
        quickStatus.textContent = '';
        status.textContent = 'Volviste al fondo original.';
        choose.focus({ preventScroll: true });
    } catch {
        status.textContent = 'No se pudo quitar la foto guardada. Revisá los permisos del navegador.';
    }
});
