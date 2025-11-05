import 'dotenv/config';
import {
  Client,
  GatewayIntentBits,
  ChannelType,
  PermissionFlagsBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} from 'discord.js';

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages],
});

const CATEGORY_NAME = process.env.CATEGORY_NAME || 'Tickets';

// เมื่อบอทพร้อมใช้งาน
client.once('ready', () => {
  console.log(`✅ Logged in as ${client.user.tag}`);
});

// คำสั่งสร้าง Panel
client.on('interactionCreate', async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === 'ticketpanel') {
    const openButton = new ButtonBuilder()
      .setCustomId('open_ticket')
      .setLabel('🎫 Open Ticket')
      .setStyle(ButtonStyle.Success);

    const row = new ActionRowBuilder().addComponents(openButton);

    await interaction.reply({
      content: '🎟️ **Ticket Support Panel**\nกดปุ่มด้านล่างเพื่อเปิด Ticket',
      components: [row],
    });
  }
});

// ปุ่มกด
client.on('interactionCreate', async (interaction) => {
  if (!interaction.isButton()) return;

  // เปิด Ticket
  if (interaction.customId === 'open_ticket') {
    await interaction.deferReply({ ephemeral: true });
    const guild = interaction.guild;

    // หาหรือสร้างหมวดหมู่
    let category = guild.channels.cache.find(
      (c) => c.name === CATEGORY_NAME && c.type === ChannelType.GuildCategory
    );
    if (!category) {
      category = await guild.channels.create({
        name: CATEGORY_NAME,
        type: ChannelType.GuildCategory,
        permissionOverwrites: [
          { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
        ],
      });
    }

    // สร้างช่องใหม่
    const ticketChannel = await guild.channels.create({
      name: `ticket-${interaction.user.username}`,
      type: ChannelType.GuildText,
      parent: category.id,
      permissionOverwrites: [
        {
          id: guild.roles.everyone.id,
          deny: [PermissionFlagsBits.ViewChannel],
        },
        {
          id: interaction.user.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory,
          ],
        },
      ],
    });

    const closeButton = new ButtonBuilder()
      .setCustomId('close_ticket')
      .setLabel('🔒 Close Ticket')
      .setStyle(ButtonStyle.Danger);

    const row = new ActionRowBuilder().addComponents(closeButton);

    await ticketChannel.send({
      content: `📩 สวัสดี <@${interaction.user.id}> ทีมงานจะเข้ามาช่วยเหลือคุณเร็วๆ นี้`,
      components: [row],
    });

    await interaction.editReply({
      content: `✅ เปิด Ticket แล้วที่ ${ticketChannel}`,
    });
  }

  // ปิด Ticket
  if (interaction.customId === 'close_ticket') {
    const channel = interaction.channel;
    await interaction.reply({ content: '🔒 Ticket นี้จะถูกปิดใน 3 วินาที...' });
    setTimeout(() => channel.delete().catch(() => {}), 3000);
  }
});

// ลงทะเบียนคำสั่ง /ticketpanel
client.on('ready', async () => {
  const guild = await client.guilds.fetch(process.env.GUILD_ID);
  await guild.commands.set([
    {
      name: 'ticketpanel',
      description: 'โพสต์แผงเปิด Ticket (แอดมินใช้)',
    },
  ]);
});

if (
  interaction.user.id !== interaction.guild.ownerId &&
  !interaction.member.permissions.has(PermissionFlagsBits.Administrator)
) {
  return interaction.reply({
    content: '❌ เฉพาะเจ้าของเซิร์ฟเวอร์หรือแอดมินเท่านั้นที่ใช้คำสั่งนี้ได้!',
    ephemeral: true,
  });
}

client.login(process.env.DISCORD_TOKEN);