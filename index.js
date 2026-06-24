const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');

const subscribers = new Set();

const delay = ms => new Promise(res => setTimeout(res, ms));

async function connectToWhatsApp() {
  const { state, saveCreds } = await useMultiFileAuthState('auth_info');
  
  const sock = makeWASocket({
    auth: state,
    logger: pino({ level: 'silent' })
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
    if (qr) {
      require('qrcode-terminal').generate(qr, { small: true });
      console.log('Scan the QR code above with WhatsApp');
    }
    if (connection === 'close') {
      const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      if (shouldReconnect) connectToWhatsApp();
    }
    if (connection === 'open') {
      console.log('Bot is connected!');
    }
  });

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0];
    if (!msg.message || msg.key.fromMe) return;

    const from = msg.key.remoteJid;
    const text = (msg.message.conversation || msg.message.extendedTextMessage?.text || '').toLowerCase().trim();

    if (text === 'stop') {
      subscribers.delete(from);
      await sock.sendMessage(from, { text: 'You have been unsubscribed. Reply START to subscribe again.' });
      return;
    }

    if (text === 'start' || text === 'yes') {
      subscribers.add(from);
      await sock.sendMessage(from, { text: 'You are now subscribed to updates from us!' });
      return;
    }

    if (text === 'hi' || text === 'hello' || text === 'menu') {
      await sock.sendMessage(from, { text: `Welcome to Bots Office! 🤖\n\nWe build smart WhatsApp bots and AI chatbots for businesses.\n\nReply with a number:\n1. Our Services\n2. Pricing\n3. Contact Us\n4. Talk to Agent\n\nReply STOP to unsubscribe` });
      return;
    }

    if (text === '1') {
      await delay(1000);
      await sock.sendMessage(from, { text: `Our Services:\n\n✅ WhatsApp Automation Bots\n✅ AI Chatbots for websites\n✅ CRM Integration\n✅ Bulk Messaging Setup\n✅ Opt-in/Opt-out Management\n\nReply MENU to go back` });
      return;
    }

    if (text === '2') {
      await delay(1000);
      await sock.sendMessage(from, { text: `Our Pricing:\n\n🤖 Basic Bot - $100\n🚀 Advanced Bot - $250\n💼 Full CRM Integration - $500\n\nAll bots include free setup and 30 days support.\n\nReply MENU to go back` });
      return;
    }

    if (text === '3') {
      await delay(1000);
      await sock.sendMessage(from, { text: `Contact Us:\n\n📧 Email: botsoffice@gmail.com\n🌐 Website: botsoffice.com\n\nReply MENU to go back` });
      return;
    }

    if (text === '4') {
      await delay(1000);
      await sock.sendMessage(from, { text: `Connecting you to a human agent...\n\nAn agent will respond within 24 hours. Thank you for your patience! 🙏` });
      return;
    }

    await sock.sendMessage(from, { text: `Sorry, I didn't understand that.\n\nReply MENU to see options or HELLO to start over.` });
  });
}

connectToWhatsApp();
