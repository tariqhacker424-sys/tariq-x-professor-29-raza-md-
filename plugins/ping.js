const { cmd } = require('../arslan');
const { sleep } = require('../lib/functions');
const config = require('../config');

function fmtUptime(s) {
  const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600),
        m = Math.floor(s % 3600 / 60), sec = Math.floor(s % 60);
  return `${d ? d + 'd ' : ''}${h}h ${m}m ${sec}s`;
}

function card(ms) {
  return `👑 *TARIQ-MD*\n⚡ ${ms} ms  •  ⏳ ${fmtUptime(process.uptime())}\n\n${config.FOOTER_TEXT || ''}`.trim();
}

cmd({
  pattern: "ping",
  desc: "Live ping speed monitor",
  category: "main",
  react: "👑",
  filename: __filename
}, async (conn, mek, m, { from, reply }) => {
  try {
    await conn.sendMessage(from, { react: { text: "👑", key: m.key } });

    // real round-trip: time taken for WhatsApp to accept a message
    const t0 = Date.now();
    // same "View channel" forward tag the .menu uses
    const brand = conn.brand || null;
    const channelJid = (brand && brand.channelJid) || config.CHANNEL_JID;
    const botName = (brand && brand.botName) || config.BOT_NAME || 'TARIQ-MD';
    const contextInfo = channelJid ? {
      forwardingScore: 999,
      isForwarded: true,
      forwardedNewsletterMessageInfo: {
        newsletterJid: channelJid,
        newsletterName: botName,
        serverMessageId: 143,
      }
    } : undefined;
    const msg = await conn.sendMessage(from, { text: "*⏳ Pinging...*", ...(contextInfo ? { contextInfo } : {}) }, { quoted: mek });
    let ping = Date.now() - t0;

    // live update (edits the same message)
    for (let i = 0; i < 10; i++) {
      await conn.relayMessage(from, {
        protocolMessage: {
          key: msg.key,
          type: 14,
          editedMessage: contextInfo
            ? { extendedTextMessage: { text: card(ping), contextInfo } }
            : { conversation: card(ping) }
        }
      }, {});
      await sleep(1500);
      const s = Date.now();
      await conn.sendPresenceUpdate('available', from).catch(() => {});
      ping = Date.now() - s;
    }

    await conn.sendMessage(from, { react: { text: "😍", key: m.key } });
  } catch (e) {
    console.error("Ping Error:", e.message);
    await conn.sendMessage(from, { react: { text: "❌", key: m.key } }).catch(() => {});
    reply("*Ping failed — try again.*");
  }
});
