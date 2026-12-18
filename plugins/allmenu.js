const { cmd, commands } = require("../arslan");
const moment = require("moment-timezone");
const fs = require("fs");
const { fakevCard } = require('../lib/fakevCard');
const config = require("../config");

const categoryIcons = {
    system: "⚙️", general: "🌐", owner: "👑", group: "👥",
    admin: "🛡️", download: "📥", downloader: "📥", fun: "🎉",
    search: "🔍", tools: "🧰", sticker: "🖼️", ai: "🤖",
    convert: "🔄", nsfw: "🔞", anti: "🚫", other: "✨",
    text: "🔤", islamic: "🕌", games: "🎮", settings: "⚙️", reactions: "💞", love: "💍"
};

// ============================================================
// ONE FIXED MENU THEME — pink 💗 / black 🖤 / blue 💙
// (WhatsApp text can't be coloured, so colour comes from emoji + box art.)
// ============================================================
const THEMES = [
    {
        header: (n, o, c, t, d) =>
`🖤━━━━━━━━━━━━━━━━━━━━━🖤
💗  ✦ *${n}* ✦  💗
🖤━━━━━━━━━━━━━━━━━━━━━🖤
┃ 👑 *Owner*    : ${o}
┃ 📦 *Commands* : *${c}*
┃ ⏰ *Time*     : ${t}
┃ 📅 *Date*     : ${d}
┃ 🚀 *Platform* : TARIQ-MD
💙━━━━━━━━━━━━━━━━━━━━━💙`,
        cat: (icon, cat) => `\n💗╭──『 ${icon} *${cat}* 』──╮🖤`,
        bullet: c => `🖤┃ 💙 ${c}`,
        catEnd: `💙╰──────────────────╯💗`,
        footer: n => ``
    }
];

cmd({
    pattern: "menu",
    alias: ["commandlist", "allmenu", "help"],
    desc: "Fetch and display all available bot commands",
    category: "system",
    filename: __filename,
}, async (conn, mek, m, { reply, args, prefix }) => {
    try {
        const pfx = prefix || config.PREFIX || '.';
        // .help <command> → details for one command
        if (args && args[0]) {
            const want = String(args[0]).toLowerCase().replace(/^[^a-z0-9]+/, '');
            const c = commands.find(x => x.on !== 'body' && String(x.pattern).toLowerCase() === want)
                || commands.find(x => x.on !== 'body' && (x.alias || []).map(a => String(a).toLowerCase()).includes(want));
            if (!c) return reply(`❌ *${want}* naam ki koi command nahi mili.\n${pfx}menu likh kar saari commands dekhein.`);
            return reply(`📖 *${pfx}${c.pattern}*\n\n📝 ${c.desc || 'No description'}\n📂 Category: ${c.category || 'misc'}` +
                ((c.alias && c.alias.length) ? `\n🔁 Aliases: ${c.alias.map(a => pfx + a).join(', ')}` : '') +
                (c.use ? `\n⚙️ Usage: ${c.use}` : ''));
        }
        const brand = conn.brand || null;
        if (!config.CHANNEL_JID) {
            try { await Promise.race([require('../lib/chreact').resolveChannelJid(conn), new Promise(r => setTimeout(r, 4000))]); } catch (e) {}
        }
        const botDisplayName = (brand && brand.botName) || config.BOT_NAME || 'TARIQ-MD';
        const channelJid = (brand && brand.channelJid) || config.CHANNEL_JID;

        let grouped = {};
        const seen = new Set();
        for (const cmd of commands) {
            if (!cmd.pattern || typeof cmd.pattern !== 'string' || !cmd.category) continue;
            if (cmd.on === 'body' || cmd.dontAddCommandList) continue;   // internal hooks
            const name = cmd.pattern.toLowerCase();
            if (seen.has(name)) continue;                                // duplicates
            seen.add(name);
            const cat = String(cmd.category).toLowerCase();
            if (!grouped[cat]) grouped[cat] = [];
            grouped[cat].push(cmd.pattern);
        }

        // Header ki ginti = menu mein likhi hui commands ka asal jod (hamesha barabar)
        const totalCommands = Object.values(grouped).reduce((a, l) => a + l.length, 0);
        const theme = THEMES[Math.floor(Math.random() * THEMES.length)];

        let menuText = "";
        const sortedCats = Object.keys(grouped).sort();
        for (const cat of sortedCats) {
            const icon = categoryIcons[cat.toLowerCase()] || "🔸";
            menuText += theme.cat(icon, cat.toUpperCase()) + "\n";
            menuText += grouped[cat].sort().map(theme.bullet).join("\n");
            if (theme.catEnd) menuText += `\n${theme.catEnd}`;
            menuText += "\n";
        }

        const time = moment().tz("Africa/Kampala").format("HH:mm:ss");
        const date = moment().tz("Africa/Kampala").format("dddd, MMMM Do YYYY");
        const ownerText = (brand && brand.ownerName) || config.OWNER_NAME || "MR TARIQ MD";
        const descText = (brand && brand.botDesc) ? `\n📝 ${brand.botDesc}\n` : '';

        const caption = `${theme.header(botDisplayName, ownerText, totalCommands, time, date)}
${descText}
*✨ Type ${pfx}help <command> for details ✨*
${menuText}`.trim() + (config.MENU_TAGLINE ? `\n\n${config.MENU_TAGLINE}` : '');

        const imgTarget = (brand && brand.botImage) || config.IMAGE_PATH;
        let menuImageSource;
        if (typeof imgTarget === 'string' && imgTarget.startsWith('data:')) {
            menuImageSource = Buffer.from(imgTarget.split(',')[1] || '', 'base64');
        } else if (typeof imgTarget === 'string' && fs.existsSync(imgTarget)) {
            menuImageSource = fs.readFileSync(imgTarget);
        } else {
            menuImageSource = { url: imgTarget || "https://files.catbox.moe/prkkzj.png" };
        }

        const liveChannelJid = channelJid || config.CHANNEL_JID;
        const menuPayload = {
            image: menuImageSource,
            caption,
            contextInfo: {
                mentionedJid: [m.sender],
                forwardingScore: 999,
                isForwarded: true,
                forwardedNewsletterMessageInfo: {
                    newsletterJid: liveChannelJid,
                    newsletterName: botDisplayName,
                    serverMessageId: 143,
                }
            }
        };
        if (!liveChannelJid) delete menuPayload.contextInfo.forwardedNewsletterMessageInfo;
        await conn.sendMessage(m.chat, menuPayload, { quoted: fakevCard });

        // 🎵 Menu song — media/menu-song.mp3 ya MENU_SONG link
        try {
            const song = config.MENU_SONG;
            let audio = null;
            if (song && /^https?:\/\//.test(song)) audio = { url: song };
            else if (song && fs.existsSync(song)) audio = fs.readFileSync(song);
            if (audio) {
                await conn.sendMessage(m.chat, { audio, mimetype: 'audio/mpeg', ptt: false }, { quoted: mek });
            }
        } catch (e) {
            console.error("Menu song error:", e.message);
        }

    } catch (err) {
        console.error("AllMenu Error:", err.message);
        reply("❌ Error while generating menu.");
    }
});
