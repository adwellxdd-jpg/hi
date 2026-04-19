module.exports = {
  token: process.env.DISCORD_TOKEN,
  clientId: "1495213202970116116",
  guildId: "848777278027726878",

  // Channel IDs
  queueChannelId: "1495209582002180106",       // Public queue channel
  makerChannelId: "1495209559361327184",       // Private FF makers channel

  // Priority role IDs (add as many as you want)
  priorityRoleIds: [
    "1364452771708801045",
    "1495207402528833566",
  ],

  // Staff role IDs (who can see/use the maker channel buttons)
  staffRoleIds: [
    "1349472896183173130",
    "1378617906723684432",
    "1377451471427342346",
  ],
};
