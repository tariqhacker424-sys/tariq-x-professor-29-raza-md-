// Shared AI image generator (PrinceTech flux, Pollinations backup) for the .manga / .popart / ... commands
const axios = require('axios');

async function generateImage(prompt, style = '') {
    const full = style ? `${prompt}, ${style.replace(/[-_]+/g, ' ')} style` : prompt;
    try {
        const { data } = await axios.get('https://api.princetechn.com/api/ai/fluximg', {
            params: { apikey: 'prince', prompt: full },
            timeout: 90000,
        });
        const url = data?.result?.image_url;
        if (!url) throw new Error('no image url');
        const img = await axios.get(url, { responseType: 'arraybuffer', timeout: 60000 });
        return Buffer.from(img.data);
    } catch (e) {
        console.error('[ai-image] PrinceTech failed, trying Pollinations:', e.message);
    }
    // Free limit: har 45 second mein 1 image
    try {
        const img = await axios.get(`https://image.pollinations.ai/prompt/${encodeURIComponent(full)}?nologo=true`,
            { responseType: 'arraybuffer', timeout: 90000 });
        return Buffer.from(img.data);
    } catch (e) {
        console.error('[ai-image] Pollinations failed:', e.message);
        throw new Error('Image server busy hai, 1 minute baad dobara try karein.');
    }
}

module.exports = { generateImage };
