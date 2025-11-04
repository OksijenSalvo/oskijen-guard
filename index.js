
const { Client, GatewayIntentBits, PermissionsBitField, ChannelType, EmbedBuilder } = require('discord.js');
const { joinVoiceChannel, getVoiceConnection, VoiceConnectionStatus } = require('@discordjs/voice'); // YENİ IMPORT
const fs = require('fs');
const path = require('path');
require('dotenv').config();


const CONFIG_FILE = path.join(__dirname, 'config.json');
const SPAM_LIMIT = 5;
const SPAM_SURESI_MS = 5000; 


const PROFANITY_WARNING_LIMIT = 3; 
const PROFANITY_TIMEOUT_DURATION_MS = 30 * 60 * 1000; 


const LINK_WARNING_LIMIT = 2; 
const LINK_TIMEOUT_DURATION_MS = 60 * 60 * 1000; 


const userMessageCounts = new Map(); 
const userProfanityWarnings = new Map(); 
const userLinkWarnings = new Map(); 


function loadConfig() {
    try {
        if (fs.existsSync(CONFIG_FILE)) {
            const data = fs.readFileSync(CONFIG_FILE, 'utf8');
            const loadedConfig = JSON.parse(data);
            
            return {
                bannedWords: loadedConfig.bannedWords || [],
                bannedLinkChannelIds: loadedConfig.bannedLinkChannelIds || [],
                autoRoleId: loadedConfig.autoRoleId || null,
                welcomeChannelId: loadedConfig.welcomeChannelId || null,
                voiceChannelId: loadedConfig.voiceChannelId || null 
            };
        }
        const defaultConfig = {
            bannedWords: ["örnek_küfür"],
            bannedLinkChannelIds: [],
            autoRoleId: null,
            welcomeChannelId: null,
            voiceChannelId: null
        };
        saveConfig(defaultConfig);
        return defaultConfig;
    } catch (error) {
        console.error('Yapılandırma dosyası yüklenirken hata:', error);
        return { bannedWords: [], bannedLinkChannelIds: [], autoRoleId: null, welcomeChannelId: null, voiceChannelId: null }; 
    }
}

function saveConfig(config) {
    try {
        fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
    } catch (error) {
        console.error('Yapılandırma dosyası kaydedilirken hata:', error);
    }
}

let config = loadConfig();


const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent, 
        GatewayIntentBits.GuildMembers,   
        GatewayIntentBits.GuildVoiceStates, 
    ],
});



/**
 
 @param {string} channelId 
 @param {string} guildId 
 @param {string} adapterCreator 
 */
function connectToVoice(channelId, guildId, adapterCreator) {
    if (!channelId || !guildId || !adapterCreator) return null;

    const connection = joinVoiceChannel({
        channelId: channelId,
        guildId: guildId,
        adapterCreator: adapterCreator,
        selfDeaf: true, 
        selfMute: false,
    });
    
    connection.on(VoiceConnectionStatus.Disconnected, async (oldState, newState) => {
        try {
            if (newState.reason === 2 || newState.reason === 3) { 
                 connection.destroy();
                 if (config.voiceChannelId) {
                    console.log(`[SES] Bağlantı kesildi, 5 saniye sonra yeniden bağlanılıyor: ${config.voiceChannelId}`);
                    setTimeout(() => {
                        const guild = client.guilds.cache.get(guildId);
                        if (guild) {
                             connectToVoice(config.voiceChannelId, guild.id, guild.voiceAdapterCreator);
                        }
                    }, 5000);
                 }
            }
        } catch (error) {
            console.error('[SES] Bağlantı durumunda hata:', error);
        }
    });

    connection.on(VoiceConnectionStatus.Ready, () => {
        console.log(`[SES] Başarıyla ${channelId} kanalına bağlandı.`);
    });
    
    return connection;
}

client.on('ready', () => {
    console.log(`Bot giriş yaptı: ${client.user.tag}!`);
    client.user.setActivity('Sunucunuzu Koruyor!');
    
    if (config.voiceChannelId) {
        const targetChannelId = config.voiceChannelId;
        const guild = client.guilds.cache.find(g => g.channels.cache.has(targetChannelId));

        if (guild) {
             console.log(`[SES] Kayıtlı kanala (${targetChannelId}) otomatik bağlanılıyor...`);
             connectToVoice(targetChannelId, guild.id, guild.voiceAdapterCreator);
        } else {
             console.log(`[SES] Kayıtlı kanal (${targetChannelId}) bulunamadı. Ayar sıfırlanıyor.`);
             config.voiceChannelId = null;
             saveConfig(config);
        }
    }
});


client.on('interactionCreate', async interaction => {
    if (!interaction.isChatInputCommand()) return;
    
    if (!interaction.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
        return interaction.reply({ content: 'Bu komutu kullanmak için **Yönetici** yetkisine sahip olmalısınız.', ephemeral: true });
    }

    const { commandName } = interaction;
    
    try {
        if (commandName === 'yasakkelime') {
            handleBannedWordCommand(interaction);
        } else if (commandName === 'linkyasagi') {
            handleLinkBanCommand(interaction);
        } else if (commandName === 'autorol') {
            handleAutoRoleCommand(interaction);
        } else if (commandName === 'karsilama') {
            handleKarsilamaCommand(interaction);
        } else if (commandName === 'ses') { 
            handleVoiceCommand(interaction);
        } else if (commandName === 'bildiri') {
            handleBildiriCommand(interaction);
        } else if (commandName === 'ayarlargoster') {
            showSettings(interaction);
        }
    } catch (error) {
        console.error(`Komut işlenirken hata (${commandName}):`, error);
        interaction.reply({ content: 'Bu komut çalıştırılırken bir hata oluştu! Konsolu kontrol edin.', ephemeral: true });
    }
});


async function handleVoiceCommand(interaction) {
    const subcommand = interaction.options.getSubcommand();
    const guild = interaction.guild;

    if (subcommand === 'ayarla') {
        const channel = interaction.options.getChannel('kanal');
        

        const connection = connectToVoice(channel.id, guild.id, guild.voiceAdapterCreator);

        if (!connection) {
             return interaction.reply({ content: '❌ Ses kanalına bağlanırken bir sorun oluştu.', ephemeral: true });
        }


        config.voiceChannelId = channel.id;
        saveConfig(config);
        
        interaction.reply({ content: `✅ Bot, **${channel.name}** kanalına bağlandı ve artık 7/24 bu kanalda aktif kalacak.` });
    
    } else if (subcommand === 'cik') {
        const connection = getVoiceConnection(guild.id);

        if (!connection) {
            return interaction.reply({ content: '❌ Bot zaten bir ses kanalında değil.', ephemeral: true });
        }
        
        connection.destroy();
        config.voiceChannelId = null;
        saveConfig(config);
        
        interaction.reply({ content: `✅ Bot ses kanalından çıkarıldı ve 7/24 özelliği kapatıldı.` });
    }
}


function handleBannedWordCommand(interaction) {
    const subcommand = interaction.options.getSubcommand();
    const kelime = interaction.options.getString('kelime').toLowerCase();
    
    if (subcommand === 'ekle') {
        if (config.bannedWords.includes(kelime)) {
            return interaction.reply({ content: `❌ **'${kelime}'** zaten listede var.`, ephemeral: true });
        }
        config.bannedWords.push(kelime);
        saveConfig(config);
        interaction.reply({ content: `✅ **'${kelime}'** yasaklı listeye eklendi.` });
    } else if (subcommand === 'sil') {
        const index = config.bannedWords.indexOf(kelime);
        if (index > -1) {
            config.bannedWords.splice(index, 1);
            saveConfig(config);
            interaction.reply({ content: `✅ **'${kelime}'** listeden kaldırıldı.` });
        } else {
            interaction.reply({ content: `❌ **'${kelime}'** listede bulunamadı.`, ephemeral: true });
        }
    }
}

function handleLinkBanCommand(interaction) {
    const subcommand = interaction.options.getSubcommand();
    const channel = interaction.options.getChannel('kanal');
    const channelId = channel.id;
    
    if (subcommand === 'yasakla') {
        if (config.bannedLinkChannelIds.includes(channelId)) {
            return interaction.reply({ content: `❌ ${channel.name} zaten link yasağı listesinde.`, ephemeral: true });
        }
        config.bannedLinkChannelIds.push(channelId);
        saveConfig(config);
        interaction.reply({ content: `✅ ${channel.name} kanalında link atma **YASAKLANDI**.` });
    } else if (subcommand === 'izinkaldir') {
        const index = config.bannedLinkChannelIds.indexOf(channelId);
        if (index > -1) {
            config.bannedLinkChannelIds.splice(index, 1);
            saveConfig(config);
            interaction.reply({ content: `✅ ${channel.name} kanalındaki link yasağı **KALDIRILDI**.` });
        } else {
            interaction.reply({ content: `❌ ${channel.name} zaten link yasağı listesinde değil.`, ephemeral: true });
        }
    }
}

function handleAutoRoleCommand(interaction) {
    const subcommand = interaction.options.getSubcommand();

    if (subcommand === 'ayarla') {
        const role = interaction.options.getRole('rol');
        
        if (interaction.guild.members.me.roles.highest.position <= role.position) {
            return interaction.reply({ 
                content: `❌ Botun, **${role.name}** rolünü atayabilmesi için kendi rolünün bu rolden daha yukarıda olması gerekir.`, 
                ephemeral: true 
            });
        }

        config.autoRoleId = role.id;
        saveConfig(config);
        interaction.reply({ content: `✅ Oto Rol başarıyla ${role} olarak ayarlandı.` });
    
    } else if (subcommand === 'kapat') {
        if (config.autoRoleId === null) {
            return interaction.reply({ content: `❌ Oto Rol zaten kapalı.`, ephemeral: true });
        }
        
        config.autoRoleId = null;
        saveConfig(config);
        interaction.reply({ content: `✅ Oto Rol özelliği devre dışı bırakıldı.` });
    }
}

function handleKarsilamaCommand(interaction) {
    const subcommand = interaction.options.getSubcommand();

    if (subcommand === 'ayarla') {
        const channel = interaction.options.getChannel('kanal');

        config.welcomeChannelId = channel.id;
        saveConfig(config);
        interaction.reply({ content: `✅ Otomatik karşılama bildirimi kanalı başarıyla ${channel.name} olarak ayarlandı.` });
    
    } else if (subcommand === 'kapat') {
        if (config.welcomeChannelId === null) {
            return interaction.reply({ content: `❌ Otomatik karşılama zaten kapalı.`, ephemeral: true });
        }
        
        config.welcomeChannelId = null;
        saveConfig(config);
        interaction.reply({ content: `✅ Otomatik karşılama özelliği devre dışı bırakıldı.` });
    }
}

async function handleBildiriCommand(interaction) {
    const targetChannel = interaction.options.getChannel('kanal');

    await interaction.guild.members.fetch(); 
    
    const unassignedMembers = interaction.guild.members.cache.filter(member => 
        !member.user.bot && 
        !member.permissions.has(PermissionsBitField.Flags.Administrator) && 
        member.roles.cache.size === 1 
    );

    if (unassignedMembers.size === 0) {
        return interaction.reply({ content: 'Sunucuda atanmış özel rolü olmayan üye bulunamadı.', ephemeral: true });
    }

    const mentions = unassignedMembers.map(member => member.toString()).join(' '); 
    const initialMessageContent = `${mentions}\n\n**❗ DİKKATİNİZİ ÇEKİYORUZ!** Sunucuda özel bir role sahip olmayan arkadaşlar, lütfen **#rol-seçim** veya **#kurallar** odasını ziyaret ederek rolünüzü alınız!`;

    await interaction.reply({ content: "✅ Bildiriminiz hazırlanıyor...", ephemeral: true }); 

    try {
        const sentMessage = await targetChannel.send(initialMessageContent);

        const editedContent = initialMessageContent.replace(/<@!?\d+>/g, "").trim();
        const finalContent = editedContent || `**❗ DİKKATİNİZİ ÇEKİYORUZ!** Sunucuda rolü olmayan **${unassignedMembers.size}** üye uyarılmıştır. Lütfen kuralları okuyup rolünüzü alınız.`;
        
        await sentMessage.edit(finalContent);
        await interaction.editReply({ content: `✅ Bildirim ${targetChannel} kanalına gönderildi ve etiketler kaldırıldı.` });
    } catch (error) {
        console.error('Bildiri gönderilirken veya düzenlenirken hata:', error);
        await interaction.editReply({ content: '❌ Bildiri gönderilemedi. Botun o kanalda yazma veya mesaj düzenleme yetkisi var mı?', ephemeral: true });
    }
}

async function showSettings(interaction) {
    const yasakliKelimeListesi = config.bannedWords.length > 0 ? config.bannedWords.join(', ') : 'Yok';
    
    const yasakliKanallarListesi = config.bannedLinkChannelIds.length > 0
        ? config.bannedLinkChannelIds.map(id => interaction.guild.channels.cache.get(id) ? `<#${id}>` : `Bilinmeyen Kanal (${id})`).join(', ')
        : 'Yok';
    
    const autoRoleStatus = config.autoRoleId 
        ? interaction.guild.roles.cache.get(config.autoRoleId) 
            ? interaction.guild.roles.cache.get(config.autoRoleId).name 
            : `Hata: Rol ID'si (${config.autoRoleId}) bulunamadı.` 
        : 'Kapalı';
        
    const welcomeChannelStatus = config.welcomeChannelId
        ? interaction.guild.channels.cache.get(config.welcomeChannelId)
            ? `<#${config.welcomeChannelId}>`
            : `Hata: Kanal ID'si (${config.welcomeChannelId}) bulunamadı.`
        : 'Kapalı';
        
    const voiceChannelStatus = config.voiceChannelId
        ? interaction.guild.channels.cache.get(config.voiceChannelId)
            ? `<#${config.voiceChannelId}> (7/24 Aktif)`
            : `Hata: Kanal ID'si (${config.voiceChannelId}) bulunamadı. (7/24 Aktif)`
        : 'Kapalı';


    const embed = new EmbedBuilder()
        .setColor(0x0099ff)
        .setTitle('🛡️ MTTS KORUMA Ayarları')
        .addFields(
            { name: 'Yasaklı Kelimeler', value: `\`${yasakliKelimeListesi}\``, inline: false },
            { name: 'Link Yasaklı Kanallar', value: yasakliKanallarListesi, inline: false },
            { name: 'Oto Rol Durumu', value: `\`${autoRoleStatus}\``, inline: true },
            { name: 'Karşılama Kanalı', value: welcomeChannelStatus, inline: true },
            { name: '7/24 Ses Kanalı', value: voiceChannelStatus, inline: false }, // YENİ ALAN
            { name: 'Anti-Spam Limiti', value: `${SPAM_LIMIT} mesaj / ${SPAM_SURESI_MS / 1000} saniye`, inline: false },
            { name: 'Küfür Uyarı Limiti', value: `${PROFANITY_WARNING_LIMIT} uyarı (30 dakika Timeout)`, inline: false },
            { name: 'Link Uyarı Limiti', value: `${LINK_WARNING_LIMIT} uyarı (1 saat Timeout)`, inline: false }
        )
        .setTimestamp();
    
    interaction.reply({ embeds: [embed], ephemeral: true });
}

async function deleteAndWarn(message, warningText, type = 'general') {
    const userId = message.author.id;
    const member = message.member;
    const isProfanity = type === 'profanity';
    const isLink = type === 'link';

    try {
        await message.delete();
        
        let warning = null;
        let strikes = 0;
        let limit = 0;
        let duration = 0;
        let warningsMap = null;
        let penaltyText = "";

        if (isProfanity) {
            warningsMap = userProfanityWarnings;
            limit = PROFANITY_WARNING_LIMIT;
            duration = PROFANITY_TIMEOUT_DURATION_MS;
            penaltyText = "30 dakika ceza kalmasına";
        } else if (isLink) {
            warningsMap = userLinkWarnings;
            limit = LINK_WARNING_LIMIT;
            duration = LINK_TIMEOUT_DURATION_MS;
            penaltyText = "1 saat ceza kalmasına";
        }
        
        if (isProfanity || isLink) {
            strikes = (warningsMap.get(userId) || 0) + 1;
            warningsMap.set(userId, strikes);

            if (strikes > limit) {
                warning = await message.channel.send(`${member}, Zaten cezalı durumdasın.`);
            } else if (strikes >= limit) {
                warningsMap.delete(userId); 

                const durationDisplay = duration === PROFANITY_TIMEOUT_DURATION_MS ? "30 dakika" : "1 saat";
                const reason = `${limit} kez ${isProfanity ? 'küfür' : 'link'} uyarısını aştı.`;

                if (member && member.manageable && member.user.bot === false) { 
                    await member.timeout(duration, reason);
                    warning = await message.channel.send(`${member}, **${limit}** uyarı hakkını doldurduğun için **${durationDisplay}** boyunca susturuldun (Timeout)!`);
                } else {
                    warning = await message.channel.send(`${member}, **${limit}** uyarı hakkını doldurdun. Botun yetkisi yetersiz olduğu için ceza uygulanamadı!`);
                }
                
            } else {
                warning = await message.channel.send(`${member}, ${warningText} (**${strikes}/${limit}** uyarı hakkı: ${penaltyText} **${limit - strikes}** var.)`);
            }
        } else {
            warning = await message.channel.send(`${member}, ${warningText}`);
        }

        if (warning) {
             setTimeout(() => warning.delete().catch(err => {}), 5000);
        }
       
    } catch (error) {
        console.error('Mesaj silinirken veya uyarı gönderilirken hata:', error);
    }
}

function checkAntiSpamFlood(message) {
    const userId = message.author.id;
    const now = Date.now();

    if (!userMessageCounts.has(userId)) {
        userMessageCounts.set(userId, []);
    }
    
    const timestamps = userMessageCounts.get(userId);
    
    const freshTimestamps = timestamps.filter(time => now - time < SPAM_SURESI_MS);
    freshTimestamps.push(now);
    userMessageCounts.set(userId, freshTimestamps);
    
    if (freshTimestamps.length > SPAM_LIMIT) {
        deleteAndWarn(message, 'Lütfen flood/spam yapmayın.');
        return true;
    }
    return false;
}

client.on('messageCreate', async message => {
    if (message.author.bot || !message.inGuild()) return;
    if (message.member.permissions.has(PermissionsBitField.Flags.Administrator)) return;
    
    const content = message.content.toLowerCase();
    
    if (config.bannedWords.some(word => content.includes(word))) {
        await deleteAndWarn(message, 'Lütfen uygunsuz dil kullanmaktan kaçının.', 'profanity'); 
        return;
    }

    const linkRegex = /(https?:\/\/\S+|www\.\S+)/i;
    if (config.bannedLinkChannelIds.includes(message.channel.id) && linkRegex.test(message.content)) {
        await deleteAndWarn(message, 'Bu kanalda link paylaşımı yasaktır.', 'link');
        return;
    }

    if (message.mentions.roles.size > 0 || message.mentions.users.size > 3) {
        await deleteAndWarn(message, 'Çok fazla etiketleme yapmak yasaktır.');
        return;
    }
    
    if (checkAntiSpamFlood(message)) {
        return;
    }
});

client.on('guildMemberAdd', async member => {
    if (member.user.bot) return;
    if (config.autoRoleId) {
        try {
            const role = member.guild.roles.cache.get(config.autoRoleId);
            
            if (role) {
                await member.roles.add(role, 'Otomatik Rol Atama (MTTS KORUMA)');
                console.log(`[OTOROL] ${member.user.tag} üyesine ${role.name} rolü atandı.`);
            }
        } catch (error) {
            console.error(`[OTOROL] Rol atanırken bir hata oluştu: ${error.message}`);
        }
    }

    if (config.welcomeChannelId) {
        try {
            const welcomeChannel = member.guild.channels.cache.get(config.welcomeChannelId);

            if (!welcomeChannel) return;

            const initialMessageContent = `${member.toString()} 👋 HOŞ GELDİN! Lütfen **#kurallar** odasını okuyunuz.`;
            const sentMessage = await welcomeChannel.send(initialMessageContent);

            const editedContent = initialMessageContent.replace(member.toString(), "").trim();
            const finalContent = editedContent || `👋 HOŞ GELDİN! Yeni üyemiz: **${member.user.tag}**`;

            await sentMessage.edit(finalContent);
            
        } catch (error) {
            console.error(`[KARŞILAMA] Bildirim gönderilirken/düzenlenirken hata: ${error.message}`);
        }
    }
});

client.login(process.env.TOKEN);