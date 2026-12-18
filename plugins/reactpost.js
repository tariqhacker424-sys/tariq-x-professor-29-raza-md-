// .postreact <channel post link> [emoji ...] — apne (paired) bot number se channel post par react.
// Har user apne bot se chala sakta hai; owner-only nahi.
const { cmd } = require('../arslan');

const DEFAULTS = ['❤️', '🔥', '😍', '👍', '🥰', '😂'];

function parseEmojis(tokens) {
    const out = [];
    for (const t of tokens.join(' ').replace(/[\[\]()]/g, '').split(/[,+\s]+/)) {
        if (t && /\p{Extended_Pictographic}/u.test(t)) out.push(t);
    }
    return out;
}

cmd({
    pattern: 'postreact',
    alias: ['reactpost', 'rp'],
    desc: 'Channel post par react: .postreact <link> ❤️',
    category: 'main',
    react: '🎯',
    use: '.postreact <channel_post_link> [emoji]',
    filename: __filename
}, async (conn, mek, m, { args, reply }) => {
    const text = (args || []).join(' ');
    const match = text.match(/whatsapp\.com\/channel\/([A-Za-z0-9_-]+)\/(\d+)/i);
    if (!match) {
        return reply('❌ Channel *post* ka poora link dein.\n\nExample:\n.postreact https://whatsapp.com/channel/XXXX/123 ❤️');
    }
    const [, code, postId] = match;
    const emojis = parseEmojis(args.filter(a => !/whatsapp\.com/i.test(a)));
    const list = emojis.length ? emojis : DEFAULTS;
    const emoji = list[Math.floor(Math.random() * list.length)];
    try {
        if (typeof conn.newsletterMetadata !== 'function' || typeof conn.newsletterReactMessage !== 'function') {
            return reply('❌ Is bot version mein channel react support nahi hai.');
        }
        const meta = await conn.newsletterMetadata('invite', code);
        if (!meta || !meta.id) return reply('❌ Channel nahi mila, link check karein.');
        await conn.newsletterReactMessage(meta.id, String(postId), emoji);
        return reply(`✅ React bhej diya ${emoji}`);
    } catch (e) {
        console.error('[postreact]', e.message);
        return reply('❌ React nahi lag saka. Channel par shayad ye emoji allowed nahi, ya post ID galat hai.');
    }
});
