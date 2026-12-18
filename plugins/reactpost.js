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
        const jid = meta.id;

        // Har connected bot number (alag WhatsApp account) se ek react = zyada reactions.
        const socks = new Set([conn]);
        try { for (const s of (global.__p29Sockets ? global.__p29Sockets.values() : [])) if (s && s.user) socks.add(s); } catch (e) {}
        const all = [...socks];
        await reply(`⏳ ${all.length} bot numbers se react bheja ja raha hai...`);

        let ok = 0, fail = 0, lastErr = '';
        for (const s of all) {
            try {
                // reaction ke liye account channel ka follower hona chahiye
                try {
                    if (typeof s.newsletterFollow === 'function') await s.newsletterFollow(jid);
                } catch (e) { /* already following */ }
                const emoji = list[Math.floor(Math.random() * list.length)];
                await s.newsletterReactMessage(jid, String(postId), emoji);
                ok++;
            } catch (e) {
                fail++; lastErr = e.message;
                console.error('[postreact]', e.message);
            }
            await new Promise(r => setTimeout(r, 700));
        }
        if (!ok) return reply(`❌ Koi react nahi laga.\n_${String(lastErr).slice(0, 150)}_`);
        return reply(`✅ ${ok} reacts bhej diye${fail ? `, ${fail} fail` : ''}.`);
    } catch (e) {
        console.error('[postreact]', e.message);
        return reply(`❌ React nahi lag saka: ${e.message}`);
    }
});
