const { writeFile, unlink } = require('fs').promises;
const path = require('path');
const { tmpdir } = require('os');
const config = require('../../../config');
const { generateImage } = require('../../../lib/ai-image');

module.exports = {
  name: 'futuristicretrocyberpunk',
  aliases: ['futuristic_retro_cyberpunk'],
  category: 'ai',
  description: 'Generate AI image in futuristic retro cyberpunk style',
  usage: '.futuristicretrocyberpunk <prompt>',
  
  async execute(sock, msg, args, extra) {
    const { reply, react, from } = extra;
    try {
      if (!args.length) return reply(`❌ Please provide a prompt.\n\nExample: ${this.usage}`);
      await react('⏳');
      const prompt = args.join(' ');
      const style = 'futuristic_retro_cyberpunk';
      const imageBuffer = await generateImage(prompt, style);
      const tempFile = path.join(tmpdir(), `${config.BOT_NAME}_ai_${Date.now()}.png`);
      await writeFile(tempFile, imageBuffer);
      await sock.sendMessage(from, { image: { url: tempFile }, caption: `🎨 *Prompt:* ${prompt}\n✨ *Style:* Futuristic Retro Cyberpunk\n🧠 *Powered by ${config.BOT_NAME} AI*` }, { quoted: msg });
      await unlink(tempFile).catch(() => {});
      await react('✅');
    } catch (error) {
      await reply(`❌ Failed: ${error.message}`);
      await react('❌');
    }
  }
};
