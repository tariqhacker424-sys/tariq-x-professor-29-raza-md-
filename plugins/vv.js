const { cmd } = require('../arslan')
// Baileys ka native downloader import kar rahe hain taake download fail na ho
const { downloadContentFromMessage } = require('@whiskeysockets/baileys')

cmd({
    pattern: "vv",
    alias: ["viewonce", "view"],
    react: "😎",
    desc: "Retrieve view-once media (Owner only)",
    category: "owner",
    filename: __filename
},
async (conn, mek, m, { from, isCreator, reply }) => {
    try {
        // Sirf owner ke liye check
        if (!isCreator) {
            return reply("*❌ YEH COMMAND SIRF BOT OWNER KE LIYE HAI 😎*")
        }

        // Check agar kisi message ko reply nahi kiya gaya
        if (!m.quoted) {
            return reply(
                "*🥺 KISI VIEW ONCE PHOTO / VIDEO / AUDIO KO REPLY KARO*\n\n" +
                "*Phir likho:* `.vv`\n\n" +
                "*Phir dekho kamal 😎*"
            )
        }

        // Quoted data (already unwrapped by lib/msg.js)
        const quotedMsg = m.quoted.message
        if (!quotedMsg) return reply("*❌ Quoted message ka data nahi mila.*")

        const MEDIA = ["imageMessage", "videoMessage", "audioMessage"]
        const unwrap = (msg) => msg?.viewOnceMessageV2?.message ||
            msg?.viewOnceMessageV2Extension?.message ||
            msg?.viewOnceMessage?.message || msg
        const pickMedia = (msg) => {
            const inner = unwrap(msg)
            const t = MEDIA.find(k => inner && inner[k])
            return t ? { type: t, media: inner[t] } : null
        }
        const downloadable = (x) => x && x.media && (x.media.url || x.media.directPath) && x.media.mediaKey

        // WhatsApp strips url/directPath from the copy of a view-once message
        // that is attached to a reply, so the quoted copy often cannot be
        // downloaded. Prefer it when it is usable, else use the original
        // message the bot stored when it first arrived.
        let found = pickMedia(quotedMsg)
        if (!downloadable(found)) {
            const qid = m.quoted.id || m.quoted.stanzaId
            let original = null
            try {
                if (conn.store && qid) original = await conn.store.loadMessage(from, qid)
            } catch (e) {}
            const fromStore = original ? pickMedia(original.message) : null
            try {
                const keysOf = (x) => x ? Object.keys(x).join(',') : 'none'
                const inner = original ? unwrap(original.message) : null
                const mm = fromStore && fromStore.media
                console.log('[VV] quotedId=' + qid +
                    ' | quoted keys=' + keysOf(quotedMsg) +
                    ' | store=' + (conn.store ? 'yes' : 'NO') +
                    ' | quotedMedia viewOnce=' + !!(found && found.media && found.media.viewOnce) + ' mediaKey=' + !!(found && found.media && found.media.mediaKey) + ' directPath=' + !!(found && found.media && found.media.directPath) + ' | chatMsgs=' + ((conn.store && conn.store.messages[from]) || []).length + ' | original found=' + (original ? 'yes' : 'no') +
                    ' | original keys=' + keysOf(original && original.message) +
                    ' | inner keys=' + keysOf(inner) +
                    ' | media url=' + !!(mm && mm.url) + ' directPath=' + !!(mm && mm.directPath) + ' mediaKey=' + !!(mm && mm.mediaKey))
            } catch (e) {}
            if (downloadable(fromStore)) found = fromStore
        }

        if (!found) {
            return reply("*❌ YEH VIEW ONCE MEDIA SUPPORT NAHI KARTA 🥺 (Sirf Image/Video/Audio support hai)*")
        }
        if (!downloadable(found)) {
            return reply(
                "*❌ Is view once ka media bot ko nahi mila 🥺*\n\n" +
                "Bot ne yeh message aane ke waqt nahi dekha, ya WhatsApp ne media hata diya. " +
                "Bot online ho tab aaya hua view once hi khul sakta hai."
            )
        }

        const type = found.type
        const mediaMessage = found.media

        // Baileys ke native function se stream download karna
        let streamType = type.replace('Message', '') // 'imageMessage' -> 'image'
        const stream = await downloadContentFromMessage(mediaMessage, streamType)

        // Stream ko buffer mein convert karna
        let buffer = Buffer.from([])
        for await (const chunk of stream) {
            buffer = Buffer.concat([buffer, chunk])
        }

        // Caption nikalna (agar view once ke sath text likha ho)
        let caption = mediaMessage.caption || ""

        // Media bhejny ki taiyari
        let content = {}

        if (type === "imageMessage") {
            content = {
                image: buffer,
                caption: `*😎 VIEW ONCE OPENED*\n\n*Caption:* ${caption}`
            }
        } 
        else if (type === "videoMessage") {
            content = {
                video: buffer,
                caption: `*😎 VIEW ONCE OPENED*\n\n*Caption:* ${caption}`
            }
        } 
        else if (type === "audioMessage") {
            content = {
                audio: buffer,
                mimetype: "audio/mp4",
                ptt: true // Isko true kiya hai taake voice note ki tarah play ho
            }
        }

        // Wapas send karna
        await conn.sendMessage(from, content, { quoted: mek })

    } catch (e) {
        console.error("VV ERROR:", e.message)
        reply(`*❌ VIEW ONCE OPEN KARNE ME ERROR AYA 🥺*\n\n*Waja:* ${e.message}`)
    }
})
