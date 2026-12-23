// Shared AI image generator (PrinceTech flux) for the .manga / .popart / ... commands
const axios = require('axios');

async function generateImage(prompt, style = '') {
    const full = style ? `${prompt}, ${style.replace(/[-_]+/g, ' ')} style` : prompt;
    const { data } = await axios.get('https://api.princetechn.com/api/ai/fluximg', {
        params: { apikey: 'prince', prompt: full },
        timeout: 90000,
    });
    const url = data?.result?.image_url;
    if (!url) throw new Error('Image server se jawab nahi mila, thori der baad try karein.');
    const img = await axios.get(url, { responseType: 'arraybuffer', timeout: 60000 });
    return Buffer.from(img.data);
}

module.exports = { generateImage };
