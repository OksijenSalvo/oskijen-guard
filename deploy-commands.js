
const { SlashCommandBuilder, Routes, ChannelType } = require('discord.js');
const { REST } = require('@discordjs/rest');
require('dotenv').config();

const commands = [
    new SlashCommandBuilder()
        .setName('yasakkelime')
        .setDescription('Yasaklı kelime listesini yönetir.')
        .setDefaultMemberPermissions(0)
        .addSubcommand(subcommand =>
            subcommand.setName('ekle')
                .setDescription('Yasaklı kelime listesine kelime ekler.')
                .addStringOption(option => option.setName('kelime').setDescription('Yasaklanacak kelime.').setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand.setName('sil')
                .setDescription('Yasaklı kelime listesinden kelime siler.')
                .addStringOption(option => option.setName('kelime').setDescription('Silinecek kelime.').setRequired(true))),
                
    new SlashCommandBuilder()
        .setName('linkyasagi')
        .setDescription('Link yasağı olan kanalları yönetir.')
        .setDefaultMemberPermissions(0)
        .addSubcommand(subcommand =>
            subcommand.setName('yasakla')
                .setDescription('Seçilen kanalda link paylaşımını yasaklar.')
                .addChannelOption(option => option.setName('kanal')
                    .setDescription('Link yasağının uygulanacağı metin kanalı.')
                    .addChannelTypes(ChannelType.GuildText).setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand.setName('izinkaldir')
                .setDescription('Seçilen kanaldaki link yasağını kaldırır.')
                .addChannelOption(option => option.setName('kanal')
                    .setDescription('Link yasağının kaldırılacağı metin kanalı.')
                    .addChannelTypes(ChannelType.GuildText).setRequired(true))),
                    
    new SlashCommandBuilder()
        .setName('autorol')
        .setDescription('Sunucuya yeni katılanlara otomatik rol atama ayarlarını yönetir.')
        .setDefaultMemberPermissions(0)
        .addSubcommand(subcommand =>
            subcommand.setName('ayarla')
                .setDescription('Yeni üyelere atanacak rolü belirler.')
                .addRoleOption(option => option.setName('rol').setDescription('Atanacak rol.').setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand.setName('kapat')
                .setDescription('Oto rol özelliğini devre dışı bırakır.')),
                
    new SlashCommandBuilder()
        .setName('karsilama')
        .setDescription('Yeni üye katıldığında otomatik bildirimin yapılacağı kanalı yönetir.')
        .setDefaultMemberPermissions(0)
        .addSubcommand(subcommand =>
            subcommand.setName('ayarla')
                .setDescription('Otomatik bildirimin yapılacağı metin kanalını belirler.')
                .addChannelOption(option => option.setName('kanal')
                    .setDescription('Karşılama bildirimi kanalı.')
                    .addChannelTypes(ChannelType.GuildText).setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand.setName('kapat')
                .setDescription('Otomatik karşılama özelliğini devre dışı bırakır.')),

    new SlashCommandBuilder()
        .setName('bildiri')
        .setDescription('Rolü olmayan üyeleri etiketleyip bildirir (sonra etiketi siler).')
        .setDefaultMemberPermissions(0)
        .addChannelOption(option => option.setName('kanal')
            .setDescription('Bildirimin yapılacağı metin kanalı.')
            .addChannelTypes(ChannelType.GuildText).setRequired(true)),
            
    new SlashCommandBuilder()
        .setName('ayarlargoster')
        .setDescription('Botun mevcut koruma ayarlarını listeler.'),

new SlashCommandBuilder()
    .setName('ses')
    .setDescription('Botun 7/24 kalacağı ses kanalını ayarlar veya kanaldan çıkarır.')
    .setDefaultMemberPermissions(0)
    .addSubcommand(subcommand =>
        subcommand.setName('ayarla')
            .setDescription('Botun sürekli kalacağı ses kanalını belirler ve hemen katılır.')
            .addChannelOption(option => option.setName('kanal')
                .setDescription('Botun 7/24 kalacağı ses kanalı.')
                .addChannelTypes(ChannelType.GuildVoice).setRequired(true)))
    .addSubcommand(subcommand =>
        subcommand.setName('cik')
            .setDescription('Botu ayarlı kanaldan çıkarır ve özelliği kapatır.')),
];

const CLIENT_ID = process.env.CLIENT_ID;
const TOKEN = process.env.TOKEN;

if (!CLIENT_ID || !TOKEN) {
    console.error("HATA: Lütfen .env dosyanızda CLIENT_ID ve TOKEN değerlerini kontrol edin.");
    process.exit(1);
}

const rest = new REST({ version: '10' }).setToken(TOKEN);

(async () => {
    try {
        console.log('Uygulama (/) komutları yüklenmeye başlandı...');

        await rest.put(
            Routes.applicationCommands(CLIENT_ID),
            { body: commands },
        );

        console.log('Uygulama (/) komutları başarıyla yüklendi!');
    } catch (error) {
        console.error('Komut yüklenirken hata:', error);
    }
})();