const { cmd } = require('../arslan');
const { sleep } = require('../lib/functions');
const config = require('../config');

function fmtUptime(s) {
  const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600),
        m = Math.floor(s % 3600 / 60), sec = Math.floor(s % 60);
  return `${d ? d + 'd ' : ''}${h}h ${m}m ${sec}s`;
}

function bar(ms) {
  const level = ms < 150 ? 10 : ms < 300 ? 8 : ms < 600 ? 6 : ms < 1000 ? 4 : 2;
  return '▰'.repeat(level) + '▱'.repeat(10 - level);
}

function card(ms) {
  const status = ms < 150 ? '⚡ Ultra Fast' : ms < 400 ? '🚀 Fast' : ms < 800 ? '🟡 Normal' : '🐢 Slow';
  return (
`╭━━━━〔 👑 *𝗧𝗔𝗥𝗜𝗤 𝗠𝗗 𝗣𝗜𝗡𝗚* 👑 〕━━━━╮
┃
┃ ⚡ *Speed*   : ${ms} ms
┃ 📶 *Signal*  : ${bar(ms)}
┃ 🎯 *Status*  : ${status}
┃ ⏳ *Uptime*  : ${fmtUptime(process.uptime())}
┃
╰━━━━━━━━━━━━━━━━━━━━━━━╯
${config.FOOTER_TEXT || ''}`);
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
    const msg = await conn.sendMessage(from, { text: "*⏳ Pinging...*" }, { quoted: mek });
    let ping = Date.now() - t0;

    // live update (edits the same message)
    for (let i = 0; i < 10; i++) {
      await conn.relayMessage(from, {
        protocolMessage: {
          key: msg.key,
          type: 14,
          editedMessage: { conversation: card(ping) }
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
