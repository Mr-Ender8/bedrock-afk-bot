const bedrock = require('bedrock-protocol');

// === CONFIGURATION ===
const CONFIG = {
  host: 'GreyFA.aternos.me',
  port: 58982,          // Replace with your current 5-digit Aternos Bedrock port
  username: 'AFK_Bot',  // Bot's in-game name
  version: '1.21.93',   // Matches your Aternos Bedrock 1.21.93.1 server
  offline: true         // Set to true when Aternos "Cracked" is ON; false to use Xbox sign-in
};

let client;
let afkInterval;

function sendChat(message) {
  if (!client) return;
  client.queue('text', {
    type: 'chat',
    needs_translation: false,
    source_name: client.username,
    xuid: '',
    platform_chat_id: '',
    message: message
  });
}

function startBot() {
  console.log(`Starting bedrock-afk-bot...`);
  console.log(`Connecting to ${CONFIG.host}:${CONFIG.port} as ${CONFIG.username}...`);

  client = bedrock.createClient({
    host: CONFIG.host,
    port: CONFIG.port,
    username: CONFIG.username,
    version: CONFIG.version,
    offline: CONFIG.offline
  });

  client.on('spawn', () => {
    console.log('✅ Bot spawned and is now online!');
    sendChat('AFK Bot is online! Type !help for commands.');

    // Anti-AFK: swing arm every 25 seconds so Aternos never kicks for inactivity
    clearInterval(afkInterval);
    afkInterval = setInterval(() => {
      try {
        client.queue('animate', {
          action_id: 1, // Swing arm
          runtime_entity_id: client.entityId
        });
      } catch (err) {}
    }, 25000);
  });

  // In-game chat commands
  client.on('text', (packet) => {
    const msg = (packet.message || '').trim();
    const sender = packet.source_name || '';

    // Ignore empty messages or messages sent by the bot itself
    if (!sender || sender === client.username) return;

    if (msg === '!help') {
      sendChat('Commands: !ping | !say <text> | !come');
    }

    if (msg === '!ping') {
      sendChat('Pong! Bot is online and active.');
    }

    if (msg.startsWith('!say ')) {
      const reply = msg.slice(5);
      if (reply) sendChat(reply);
    }

    // Teleports the bot to you (requires "op AFK_Bot" in Aternos Console)
    if (msg === '!come') {
      client.queue('command_request', {
        command: `/tp @s "${sender}"`,
        origin: {
          type: 'player',
          uuid: '',
          request_id: ''
        },
        internal: false,
        version: 52
      });
      sendChat(`Teleporting to ${sender}...`);
    }
  });

  client.on('disconnect', (packet) => {
    console.log('❌ Disconnected:', packet.message || packet.reason);
  });

  client.on('error', (err) => {
    console.log('⚠️ Error:', err.message);
  });

  client.on('close', () => {
    clearInterval(afkInterval);
    console.log('🔄 Connection closed. Reconnecting in 10 seconds...');
    setTimeout(startBot, 10000);
  });
}

startBot();
