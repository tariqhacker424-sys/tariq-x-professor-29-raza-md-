const { cmd } = require('../arslan');
const axios = require('axios');
const { ytdlpJson } = require('./utils/ytdlp');

// Pehle API, woh fail ho to yt-dlp
async function getVideoUrl(link) {
  try {
    const { data } = await axios.get(`https://backend1.tioo.eu.org/fbdown?url=${encodeURIComponent(link)}`, { timeout: 20000 });
    const url = data?.status && (data.HD || data.Normal_video);
    if (url) return url;
    console.error('[fb] API returned no video, trying yt-dlp');
  } catch (e) {
    console.error('[fb] API failed, trying yt-dlp:', e.message);
  }
  const [info] = await ytdlpJson([link]);
  const formats = info?.formats || [];
  // "hd" / "sd" mein video aur audio dono hote hain
  return (formats.find(f => f.format_id === 'hd') || formats.find(f => f.format_id === 'sd'))?.url;
}

cmd({
  pattern: "fb",
  react: "☺️",
  alias: ["facebook", "fbdl"],
  category: "download",
  filename: __filename
}, async (conn, mek, m, { from, q, reply }) => {
  try {
    if (!q) return reply("*AP NE KOI FACEBOOK VIDEO DOWNLOAD KARNI HAI 🤔 TO AP US FACEBOOK VIDEO KA LINK COPY KAR LO 🤗*\n*PHIR ESE LIKHO ☺️*\n\n*FB ❮FACEBOOK VIDEO LINK❯*\n\n*JAB AP ESE LIKHO GE 😇 TO APKI FACEBOOK VIDEO DOWNLOAD KAR KE 😃 YAHA PER BHEJ DE JAYE GE 😍♥️*");

    const link = (q.match(/https?:\/\/\S+/) || [])[0];
    if (!link) return reply("*SIRF FACEBOOK VIDEO KA LINK DO ☺️*");

    const videoUrl = await getVideoUrl(link);
    if (!videoUrl) {
      return reply("*FACEBOOK VIDEO NAHI MIL RAHI 🥺*");
    }

    // 📝 Caption API data se
    const caption = `*👑 FB VIDEO 👑*
*👑 BY :❯ TARIQ-MD 👑*`;

    await conn.sendMessage(
      from,
      {
        video: { url: videoUrl },
        mimetype: "video/mp4",
        caption: caption
      },
      { quoted: mek }
    );

  } catch (err) {
    console.error("[fb] download failed:", err.message);
    reply("❌ Error aa gaya");
  }
});
