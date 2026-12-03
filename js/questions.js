/*
 * GAME CONTENT
 * ------------
 * Edit this file to change the prompts and answers.
 *
 * Game:
 *   title         - name of the game
 *   description   - one sentence shown on the start screen
 *   subjectName   - who the trivia is about
 *   secondsPerQuestion
 *
 * Each question:
 *   prompt      - the category shown to the player
 *   description - one sentence describing the category
 *   answers     - every answer the game accepts
 *   anyAnswer   - (optional) true = any non-empty answer is accepted and
 *                 scores anyAnswerPoints (default 100). Used for the bonus.
 *
 * Each answer is either the short form
 *   ["Display Name", points]
 *   ["Display Name", points, ["alias one", "alias two"]]
 *   ["Display Name", points, ["aliases"], "Fun fact shown on the result card."]
 * or the long form
 *   { name: "Display Name", points: 60, aliases: ["alias"], note: "Fun fact." }
 *
 * points must be one of:
 *   10  Extremely common
 *   30  Common
 *   60  Rare
 *   85  Deep cut
 *   100 One in a KrilLiNgun  (keep this to one, maybe two, answers per category)
 *
 * Every 10 points = one floor on the building.
 *
 * You don't need aliases for capitalisation, punctuation, accents, a leading
 * "the/a/an", or a simple plural "s". Those are handled automatically, and
 * typos get a "Did you mean...?" prompt. Use aliases for genuinely different
 * spellings or nicknames (e.g. "Swaziland" for "Eswatini").
 *
 * ---------------------------------------------------------------------------
 * TEST DATA: the categories below come from a public Krillion answer page
 * (Dec 2, 2026) and are for local testing only. The Deep Cut and Rare tiers
 * there are huge, so only a handful of samples are included. Replace all of
 * this with your own questions before sharing.
 * ---------------------------------------------------------------------------
 */
window.GAME_CONFIG = {
  title: "KrilLiNgun",
  projectLabel: "Kril Li + Ngun",   // shown in the "Project" box of the title block

  // Shown on the start screen. ipa = pronunciation, written without the slashes.
  // PLACEHOLDERS: confirm the names and pronunciations (the SLP will notice!).
  couple: [
    { name: "Li",   ipa: "liː", role: "Architect" },
    { name: "Ngun", ipa: "ŋʊn", role: "Speech-language pathologist" },
  ],
  description: "Seven categories, thirty seconds each: dig up the most obscure answer you can and watch your tower rise.",
  subjectName: "our architect and speech-language pathologist",
  secondsPerQuestion: 30,
  floorHeightMeters: 3.5,

  // Leaderboard. "local" = this browser only (testing).
  // For a shared online board: run supabase/setup.sql in a Supabase project,
  // then set provider to "supabase" and paste the Project URL and anon public key
  // (Supabase dashboard -> Project Settings -> API). The anon key is meant to be public.
  leaderboard: {
    provider: "local",
    supabaseUrl: "",
    supabaseAnonKey: "",
    table: "scores",
    size: 10,
  },

  questions: [
    {
      prompt: "Name a shoe brand",
      description: "Any company that makes or sells footwear under its own name.",
      answers: [
        ["Adidas", 10], ["Jordan", 10, ["Air Jordan", "Jordans"]], ["Nike", 10], ["Puma", 10],
        ["ASICS", 30], ["Balenciaga", 30], ["Birkenstock", 30], ["Brooks", 30], ["Clarks", 30],
        ["Converse", 30], ["Crocs", 30], ["Dr. Martens", 30, ["Doc Martens", "Docs", "Doc Marten"]],
        ["Fila", 30], ["Foot Locker", 30], ["Hoka", 30, ["Hoka One One"]], ["New Balance", 30],
        ["On", 30, ["On Running", "On Cloud"]], ["Payless", 30], ["Reebok", 30], ["Skechers", 30],
        ["Steve Madden", 30], ["Timberland", 30, ["Timbs"]], ["UGG", 30], ["Under Armour", 30],
        ["Vans", 30], ["Yeezy", 30],
        ["& Other Stories", 60], ["3.1 Phillip Lim", 60], ["361 Degrees", 60, ["361"]], ["4F", 60],
        ["¡Ay Güey!", 85], ["...Lost", 85], ["#FR2", 85],
        ["Karhu", 100, [], "Adidas bought the Finnish company's three-stripe design for two bottles of whisky."],
      ],
    },
    {
      prompt: "Name a country that shares a land border with exactly one or two other countries",
      description: "Count only land borders; sea borders and bridges don't make a neighbour.",
      answers: [
        ["Canada", 10], ["Portugal", 10], ["South Korea", 10, ["Korea"]],
        ["United States", 10, ["USA", "US", "United States of America", "America"]],
        ["Denmark", 30], ["England", 30], ["Ireland", 30, ["Republic of Ireland"]], ["Monaco", 30],
        ["Mongolia", 30], ["Scotland", 30], ["Sweden", 30],
        ["United Kingdom", 30, ["UK", "Great Britain", "Britain"]],
        ["Andorra", 60], ["Bangladesh", 60], ["Belize", 60], ["Bhutan", 60], ["Costa Rica", 60],
        ["Dominican Republic", 60], ["Ecuador", 60], ["El Salvador", 60], ["Estonia", 60], ["Haiti", 60],
        ["Kuwait", 60], ["Lebanon", 60], ["Lesotho", 60], ["Liechtenstein", 60], ["Morocco", 60],
        ["Nepal", 60], ["Netherlands", 60, ["Holland"]], ["Nicaragua", 60], ["Northern Ireland", 60],
        ["Panama", 60], ["Papua New Guinea", 60, ["PNG"]], ["Qatar", 60], ["San Marino", 60],
        ["Tunisia", 60], ["United Arab Emirates", 60, ["UAE"]], ["Uruguay", 60],
        ["Vatican City", 60, ["Vatican", "Holy See"]], ["Wales", 60], ["Yemen", 60],
        ["Brunei", 85], ["Cyprus", 85], ["Eswatini", 85, ["Swaziland"]], ["Gambia", 85],
        ["Guinea-Bissau", 85], ["Moldova", 85], ["Sierra Leone", 85], ["Timor-Leste", 85, ["East Timor"]],
        ["Equatorial Guinea", 100, [], "Gabon wraps around two sides of its mainland and Cameroon covers the third."],
      ],
    },
    {
      prompt: "Name a website or app where you can list something for sale",
      description: "Any marketplace, storefront or platform where a seller can post an item.",
      answers: [
        ["Craigslist", 10], ["eBay", 10],
        ["Facebook Marketplace", 10, ["Facebook", "FB Marketplace", "Marketplace"]],
        ["Amazon", 30], ["Depop", 30], ["Etsy", 30], ["OfferUp", 30], ["Poshmark", 30],
        ["TikTok Shop", 30], ["Vinted", 30],
        ["1stDibs", 60], ["5miles", 60], ["AbeBooks", 60], ["Adobe Stock", 60],
        ["1-800-Flowers", 85], ["1000 Markets", 85],
        ["BeatStars", 100, [], "Lil Nas X bought the Old Town Road beat there for $30."],
      ],
    },
    {
      prompt: "Name a military term for a group of soldiers (like army)",
      description: "Any word for a unit, formation or body of troops.",
      answers: [
        ["Army", 10], ["Squad", 10],
        ["Air force", 30], ["Armed forces", 30], ["Battalion", 30], ["Brigade", 30], ["Company", 30],
        ["Corps", 30], ["Division", 30], ["Force", 30], ["Group", 30], ["Guard", 30], ["Infantry", 30],
        ["Marine corps", 30, ["Marines"]], ["Navy", 30], ["Patrol", 30], ["Platoon", 30], ["Regiment", 30],
        ["Reinforcements", 30], ["Reserves", 30], ["Special forces", 30], ["Squadron", 30],
        ["Task force", 30], ["Team", 30], ["Unit", 30],
        ["Advance party", 60], ["Air assault", 60], ["Air cavalry", 60], ["Air commando", 60],
        ["Abteilung", 85], ["Active service unit", 85],
        ["Forlorn hope", 100, [], "From the Dutch \"verloren hoop\", meaning lost heap."],
      ],
    },
    {
      prompt: "Name a sports team whose logo contains blue",
      description: "Teams from the major pro leagues count, and so do their women's equivalents.",
      answers: [
        ["Dallas Cowboys", 10, ["Cowboys"]], ["Golden State Warriors", 10, ["Warriors"]],
        ["Los Angeles Dodgers", 10, ["Dodgers", "LA Dodgers"]], ["Toronto Blue Jays", 10, ["Blue Jays"]],
        ["Barcelona", 30, ["FC Barcelona", "Barca"]], ["Buffalo Bills", 30, ["Bills"]],
        ["Carolina Panthers", 30], ["Chelsea", 30], ["Chicago Cubs", 30, ["Cubs"]],
        ["Arizona Diamondbacks", 60, ["Diamondbacks"]], ["Arsenal", 60], ["Aston Villa", 60],
        ["Athletic Club", 60, ["Athletic Bilbao"]], ["Atlanta Braves", 60, ["Braves"]],
        ["Adelaide Crows", 85], ["Atlanta Dream", 85], ["Benfica", 85], ["Boston Fleet", 85],
        ["Brisbane Lions", 85], ["Chicago Blackhawks", 85, ["Blackhawks"]],
        ["SC Paderborn", 100, ["Paderborn"], "The club marked an 82.3-metre goal by naming an 82.3-metre street."],
      ],
    },
    {
      prompt: "Name a superhero with no superpowers",
      description: "Enhanced strength, stamina, reflexes and senses are fine, but nothing beyond that.",
      answers: [
        ["Batman", 10], ["Black Widow", 10], ["Captain America", 10], ["Hawkeye", 10], ["Iron Man", 10],
        ["Ant-Man", 30], ["Black Panther", 30], ["Catwoman", 30], ["Daredevil", 30], ["Falcon", 30],
        ["Green Arrow", 30], ["Punisher", 30], ["Robin", 30], ["Winter Soldier", 30],
        ["Adam Strange", 60], ["Alita", 60], ["All Might", 60], ["Arsenal", 60],
        ["'Mazing Man", 85],
        ["Superbarrio Gómez", 100, ["Superbarrio"], "He declared himself a candidate for US president in 1996."],
      ],
    },
    {
      prompt: "Name an animal without legs (no fish)",
      description: "Any legless creature, from worms to whales, as long as it isn't a fish.",
      answers: [
        ["Earthworm", 10], ["Slug", 10], ["Snail", 10], ["Snake", 10], ["Worm", 10],
        ["Anaconda", 30], ["Black mamba", 30], ["Blue whale", 30], ["Boa constrictor", 30, ["Boa"]],
        ["Clam", 30], ["Cobra", 30], ["Dolphin", 30], ["Garter snake", 30], ["Jellyfish", 30],
        ["Killer whale", 30, ["Orca"]], ["Leech", 30], ["Maggot", 30], ["Mamba", 30],
        ["Northern king cobra", 30, ["King cobra"]], ["Octopus", 30], ["Python", 30], ["Rattlesnake", 30],
        ["Sea cucumber", 30], ["Sea lion", 30], ["Sea snake", 30], ["Sea urchin", 30], ["Seal", 30],
        ["Squid", 30],
        ["Abalone", 60], ["African rock python", 60], ["Amazon river dolphin", 60], ["Ammonite", 60],
        ["Annelid", 60],
        ["Aaom snail", 85],
        ["Ocean quahog", 100, ["Quahog"], "One Icelandic specimen, nicknamed Ming, lived 507 years."],
      ],
    },

    // BONUS: anyAnswer = whatever the player types scores anyAnswerPoints.
    {
      prompt: "Bonus: Who are they most excited to celebrate today with?",
      anyAnswer: true,
      anyAnswerPoints: 100,
      answers: [],
    },
  ],
};
