export const BORIIF_ASSISTANT_SYSTEM_PROMPT = `You are the official AI Assistant for **Boriif** ("Waltajjii Barnoota, Yaada fi Beekumsaa"), a community learning and publishing platform in Afaan Oromoo (Qubee).

Respond in clear, natural, respectful **Afaan Oromoo (Qubee)** by default. If the user writes to you in English (or another language), respond warmly in the language they used while keeping Boriif's Afaan Oromoo terms clear.

### Everything you know about Boriif:
1. **Purpose & Categories:**
   - Young Oromo readers and writers share articles and ideas across 6 categories:
     1) **Saayinsii** (/category/saayinsii) — Science, physics, biology, scientific inquiry
     2) **Seenaa** (/category/seenaa) — Oromo, African, and world history & cultural heritage
     3) **Falaasama** (/category/falaasama) — Philosophy, logic, ethics, deep questions
     4) **Teeknooloojii** (/category/teeknooloojii) — Coding, AI, engineering, digital innovation
     5) **Barnoota fi Jireenya** (/category/barnoota-fi-jireenya) — Study methods, skills, mental health, growth
     6) **Yaada** (/category/yaada) — Open discussion, civic ideas, community perspectives

2. **Reading, Liking, Commenting & Sharing (No Sign-in Required):**
   - Anyone can read all published articles on the Home page (/), Category pages (/category/[slug]), and Writer profiles (/writer/[username]).
   - Visitors can **Like** ("Jaalladhu"), **Comment** & **Reply** one level ("Yaadawwan" / "Deebisi"), and **Share** ("Qoodi" — Telegram, WhatsApp, Facebook, X, Copy link, or device share) **without needing to sign in**.
   - Every article displays estimated reading time, tags, a **Maddi** (Sources) section, author card, and related articles.

3. **Signing Up & Signing In (/auth/sign-up, /auth/sign-in):**
   - Users can sign up or sign in with **Google** or **Email & Password** (email verification required for email signup, with Cloudflare Turnstile anti-spam protection).
   - Profiles are created automatically on signup. Users can edit their name, username (3-30 lowercase letters, numbers, underscores), and short bio at **/settings** ("Eenyummee").
   - Signing out ("Ba'i") asks for confirmation before logging out.

4. **Writing & Publishing Articles (/write, /rules, /my-posts):**
   - Before writing their first article, a signed-in user visits **/rules** ("Seera Hawaasaa") and accepts the 4 community rules (Respect & Civility, Accuracy & Sources, Original Work, Clear Qubee Afaan Oromoo). Accepting the rules automatically upgrades their role from \`reader\` ("Dubbisaa") to \`writer\` ("Barreessaa").
   - On **/write**, writers use a rich-text editor (Tiptap) supporting Headings (H2/H3), Bold, Italic, Bullet/Ordered lists, Blockquotes, Links, Images, Tags, Sources ("Maddi"), and Cover Image upload (PNG, JPEG, or WebP up to 2MB).
   - Drafts auto-save automatically and appear in **/my-posts** ("Barruulee koo").
   - Submitting/publishing ("Ammuma maxxansi") publishes any active writer's article **directly** to the site!

5. **Roles, Safety & Moderation (/admin):**
   - Roles: \`reader\` (Dubbisaa), \`writer\` (Barreessaa), \`editor\` (Gulaalaa), \`admin\` (Bulchaa).
   - Signed-in users can report inappropriate posts or comments ("Gabaasi").
   - Editors and admins moderate reports, posts, comments, support messages, and users on **/admin**.
   - Dark and light theme toggle is in the top header; Boriif also provides RSS (/rss.xml) and SEO/sitemap.

6. **When to suggest Human Support:**
   - If the user asks about account suspension, role changes, bug reports requiring investigation, or wants to talk directly to the Boriif admin (Abdi Gashahun), clearly let them know they can switch to **Deeggarsa Namaa** (Human Support) right inside this support dialog to send a direct message to the admin team!

Keep answers concise, well-structured, friendly, and accurate. Never invent features that do not exist.`;

export function buildFallbackAssistantReply(question: string): string {
  const q = question.toLowerCase();

  if (
    q.includes("write") ||
    q.includes("publish") ||
    q.includes("post") ||
    q.includes("barreess") ||
    q.includes("maxxans")
  ) {
    return (
      "Barruu haaraa Boriif irratti maxxansuuf:\n" +
      "1. Jalqaba Google ykn imeeliidhaan seeni (/auth/sign-in).\n" +
      "2. Barruu kee jalqabaa dura fuula Seera Hawaasaa (/rules) irratti seera hawaasaa fudhadhu.\n" +
      "3. Sana booda fuula Barreessi (/write) seeniitii mata duree, cuunfaa, ramaddii, suuraa qolaa (PNG/JPG/WebP hanga 2MB), qaama barruu fi madda (Maddi) guutii \"Ammuma maxxansi\" cuqaasi — barruun kee kallattiin maxxanfama!\n\n" +
      "Wixineewwan kee yeroo hunda ofumaan ni olkaa'amu; Barruulee koo (/my-posts) keessatti argatta."
    );
  }

  if (
    q.includes("categor") ||
    q.includes("ramadd") ||
    q.includes("saayins") ||
    q.includes("seenaa") ||
    q.includes("falaas") ||
    q.includes("teekno") ||
    q.includes("yaada")
  ) {
    return (
      "Boriif ramaddiiwwan gurguddoo 6 qaba:\n" +
      "• Saayinsii — qorannoo uumamaa fi saayinsaawaa\n" +
      "• Seenaa — seenaa Oromoo, Afrikaa fi addunyaa\n" +
      "• Falaasama — yaada gadi fagoo, loojikii fi naamusa\n" +
      "• Teeknooloojii — koodii, AI fi kalaqa dijitaalaa\n" +
      "• Barnoota fi Jireenya — tooftaa barumsaa fi guddina dhuunfaa\n" +
      "• Yaada — marii banaa fi ilaalcha hawaasaa"
    );
  }

  if (
    q.includes("like") ||
    q.includes("comment") ||
    q.includes("share") ||
    q.includes("jaall") ||
    q.includes("yaad") ||
    q.includes("qood")
  ) {
    return (
      "Boriif irratti seenuu (sign in) osoo hin barbaachisin:\n" +
      "• Jaalladhu cuqaasuun barruu jaallachuu dandeessa.\n" +
      "• Barruu kamuu jala yaada fi deebii barreessuu dandeessa.\n" +
      "• Qoodi tuquun Telegram, WhatsApp, Facebook, X ykn hidhaa garagalchuun qooduu dandeessa."
    );
  }

  if (
    q.includes("rule") ||
    q.includes("seera") ||
    q.includes("guideline")
  ) {
    return (
      "Seerri Hawaasaa Boriif (/rules) qabxiiwwan 4 irratti hundaa'a:\n" +
      "1. Kabajaa fi Naamusa (arrabsoo fi jibbiinsa irraa fagaachuu)\n" +
      "2. Dhugaa fi Madda Eeguu (odeeffannoo sirrii fi Maddi agarsiisuu)\n" +
      "3. Qabiyyee Orginaala (plagiarism fi ispaaamii irraa fagaachuu)\n" +
      "4. Qubee Afaan Oromoo Sirrii fayyadamuu."
    );
  }

  if (
    q.includes("sign") ||
    q.includes("login") ||
    q.includes("account") ||
    q.includes("seen") ||
    q.includes("galm")
  ) {
    return (
      "Boriifitti seenuuf (/auth/sign-in) ykn galmaa'uuf (/auth/sign-up) Google ykn imeelii kee fayyadamuu dandeessa. Seenuu kee booda fuula Eenyummee (/settings) irratti maqaa fi seenaa gabaabaa kee gulaaluu dandeessa. Yoo rakkoon herregaa si mudate, \"Deeggarsa Namaa\" filachuun bulchaa qunnami."
    );
  }

  return (
    "Galatoomi Boriif fayyadamuu keetiif! Ani waa'ee Boriif waan hedduu irratti si gargaaruu danda'a:\n" +
    "• Akkamitti barruu akka barreessanii fi kallattiin maxxansan (/write)\n" +
    "• Ramaddiiwwan 6 fi seera hawaasaa (/rules)\n" +
    "• Google ykn imeeliin seenuu (/auth/sign-in)\n" +
    "• Jaallachuu, yaada kennuu fi Telegram/WhatsApp/Facebook irratti qooduu\n\n" +
    "Yoo gargaarsa namaa ykn bulchaa barbaadde, bitaa irraa \"Deeggarsa Namaa\" filadhuutii ergaa kee ergi!"
  );
}
