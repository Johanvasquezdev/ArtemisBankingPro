const upload = document.querySelector('[data-identity-upload]');
const input = upload.querySelector('input');
const preview = document.querySelector('[data-identity-preview]');
const imageSlot = preview.querySelector('[data-preview-image]');
const filename = preview.querySelector('[data-file-name]');
const remove = preview.querySelector('[data-remove-file]');
const error = document.getElementById('identity-file-error');
let previewUrl;

function showFile() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = undefined;
    const file = input.files[0];
    const validType = file && (/^image\/(png|jpeg)$/.test(file.type) || (!file.type && /\.(png|jpe?g)$/i.test(file.name)));
    const message = file && (!validType ? 'Selecciona una imagen PNG o JPG.' : file.size > 10 * 1024 * 1024 ? 'La imagen supera los 10 MB.' : '');
    input.setCustomValidity(message || '');
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
    error.textContent = message || '';
    error.hidden = !message;
    preview.hidden = !file || Boolean(message);

    if (preview.hidden) {
        imageSlot.replaceChildren();
        filename.textContent = '';
        return;
    }
    previewUrl = URL.createObjectURL(file);
    const image = new Image();
    image.alt = 'Vista previa del documento';
    image.src = previewUrl;
    imageSlot.replaceChildren(image);
    filename.textContent = file.name;
}

input.addEventListener('change', showFile);
upload.addEventListener('dragenter', () => upload.classList.add('is-dragging'));
upload.addEventListener('dragleave', () => upload.classList.remove('is-dragging'));
upload.addEventListener('drop', () => upload.classList.remove('is-dragging'));
remove.addEventListener('click', () => {
    input.value = '';
    showFile();
    input.focus();
});
