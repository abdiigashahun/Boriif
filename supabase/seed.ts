import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = resolve(process.cwd(), ".env.local");
  if (!existsSync(envPath)) return;

  const lines = readFileSync(envPath, "utf8").split("\n");
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed.slice(eqIndex + 1).trim().replace(/^['"]|['"]$/g, "");
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvLocal();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment / .env.local"
  );
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

const CATEGORIES = [
  {
    slug: "saayinsii",
    name_om: "Saayinsii",
    description_om:
      "Qorannoo uumamaa, fiiziksii, baayoloojii fi hubannoo saayinsaawaa.",
    sort_order: 1,
  },
  {
    slug: "seenaa",
    name_om: "Seenaa",
    description_om:
      "Seenaa Oromoo, Afrikaa fi addunyaa, akkasumas hambaa aadaa.",
    sort_order: 2,
  },
  {
    slug: "falaasama",
    name_om: "Falaasama",
    description_om:
      "Yaada gadi fagoo, loojikii, naamusa fi gaaffilee jireenyaa.",
    sort_order: 3,
  },
  {
    slug: "teeknooloojii",
    name_om: "Teeknooloojii",
    description_om: "Koodii, AI, injinariingii fi kalaqa dijitaalaa.",
    sort_order: 4,
  },
  {
    slug: "barnoota-fi-jireenya",
    name_om: "Barnoota fi Jireenya",
    description_om:
      "Tooftaa barumsaa, ogummaa, fayyaa sammuu fi guddina dhuunfaa.",
    sort_order: 5,
  },
  {
    slug: "yaada",
    name_om: "Yaada",
    description_om: "Marii banaa, ilaalcha hawaasaa fi yaada haaraa.",
    sort_order: 6,
  },
];

interface SeedUser {
  email: string;
  username: string;
  fullName: string;
  bio: string;
  role: "reader" | "writer" | "editor";
  approvedPostsCount: number;
}

const SAMPLE_USERS: SeedUser[] = [
  {
    email: "caalaa.fakkeenya@boriif.example",
    username: "caalaa_fakkeenya",
    fullName: "Caalaa Bultii [Fakkeenya]",
    bio: "Fayyadamaa fakkeenyaa: Qorataa saayinsii fi teeknooloojii. (Placeholder profile)",
    role: "writer",
    approvedPostsCount: 3,
  },
  {
    email: "boontuu.fakkeenya@boriif.example",
    username: "boontuu_fakkeenya",
    fullName: "Boontuu Guddataa [Fakkeenya]",
    bio: "Fayyadamaa fakkeenyaa: Gulaaltuu seenaa fi falaasamaa. (Placeholder profile)",
    role: "editor",
    approvedPostsCount: 4,
  },
  {
    email: "tolaa.fakkeenya@boriif.example",
    username: "tolaa_fakkeenya",
    fullName: "Tolaa Dhugaa [Fakkeenya]",
    bio: "Fayyadamaa fakkeenyaa: Dubbisaa fi hirmaataa marii hawaasaa. (Placeholder profile)",
    role: "reader",
    approvedPostsCount: 0,
  },
];

async function ensureUser(user: SeedUser): Promise<string> {
  const password = process.env.SEED_DEFAULT_PASSWORD ?? "Boriif-Seed-Dev-2026!";

  const { data: listData } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 200,
  });

  const existing = listData?.users.find((u) => u.email === user.email);
  let userId = existing?.id;

  if (!userId) {
    const { data: created, error } = await supabase.auth.admin.createUser({
      email: user.email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: user.fullName,
        username: user.username,
      },
    });
    if (error || !created.user) {
      throw new Error(`Failed creating seed user ${user.email}: ${error?.message}`);
    }
    userId = created.user.id;
  }

  const { error: profileError } = await supabase
    .from("profiles")
    .upsert(
      {
        id: userId,
        username: user.username,
        full_name: user.fullName,
        bio: user.bio,
        role: user.role,
        approved_posts_count: user.approvedPostsCount,
        accepted_rules_at:
          user.role !== "reader" ? new Date().toISOString() : null,
      },
      { onConflict: "id" }
    );

  if (profileError) {
    throw new Error(
      `Failed updating profile for ${user.username}: ${profileError.message}`
    );
  }

  return userId;
}

async function main() {
  console.log("Seeding Boriif categories...");
  const { error: catError } = await supabase
    .from("categories")
    .upsert(CATEGORIES, { onConflict: "slug" });
  if (catError) {
    throw new Error(`Category seed failed: ${catError.message}`);
  }

  console.log("Seeding sample placeholder users...");
  const userIds: Record<string, string> = {};
  for (const user of SAMPLE_USERS) {
    userIds[user.username] = await ensureUser(user);
  }

  const now = Date.now();
  const samplePosts = [
    {
      author_id: userIds["caalaa_fakkeenya"],
      category_slug: "saayinsii",
      title: "[Fakkeenya] Aduun Akkamitti Anniisaa Uumti?",
      slug: "fakkeenya-aduun-akkamitti-anniisaa-uumti",
      excerpt:
        "[Barruu Fakkeenyaa / Placeholder] Hubannoo gabaabaa waa'ee wal-maka niwukilaaraa (nuclear fusion) keessa aduutti raawwatamu.",
      content_html:
        "<p><strong>Hubachiisa:</strong> Kun barruu fakkeenyaa (placeholder) sirna Boriif agarsiisuuf qophaa'eedha.</p><h2>Wal-maka Haayidroojiinii</h2><p>Giddugaleessi aduu ho'a fi dhiibbaa guddaa waan qabuuf atoomonni haayidroojiinii walitti makamuun hiiliyeemii uumu. Adeemsa kana keessatti anniisaan ifaa fi ho'aa gara lafaatti ergama.</p><blockquote>Saayinsiin gaaffii gaafachuu irraa eegala.</blockquote>",
      tags: ["saayinsii", "fiiziksii", "fakkeenya"],
      sources: [
        "NASA Solar System Exploration (Placeholder reference)",
        "Kitaaba Fiiziksii Bu'uuraa (Fakkeenya)",
      ],
      status: "published",
      is_featured: true,
      reading_time_minutes: 3,
      published_at: new Date(now - 6 * 86_400_000).toISOString(),
    },
    {
      author_id: userIds["boontuu_fakkeenya"],
      category_slug: "seenaa",
      title: "[Fakkeenya] Sirna Gadaa fi Bulchiinsa Dimokiraasii Durii",
      slug: "fakkeenya-sirna-gadaa-fi-bulchiinsa-dimokiraasii",
      excerpt:
        "[Barruu Fakkeenyaa / Placeholder] Seenaa fi caasaa bulchiinsa Gadaa keessatti aangoon akkamitti waggaa saddeetitti akka naanna'u.",
      content_html:
        "<p><strong>Hubachiisa:</strong> Kun barruu fakkeenyaa (placeholder) qofa. Barruu seenaa dhugaa qorattoota seenaatiin qophaa'uun bakka bu'a.</p><h2>Aangoo Naanna'aa</h2><p>Sirni Gadaa seera tumuu, raawwachiisuu fi murtii kennuu gargar baasuun bulchiinsa wal-madaalu ijaareera.</p>",
      tags: ["seenaa", "gadaa", "fakkeenya"],
      sources: ["UNESCO Intangible Cultural Heritage — Gadaa System"],
      status: "published",
      is_featured: true,
      reading_time_minutes: 4,
      published_at: new Date(now - 5 * 86_400_000).toISOString(),
    },
    {
      author_id: userIds["boontuu_fakkeenya"],
      category_slug: "falaasama",
      title: "[Fakkeenya] Yaada Qeeqaawaa fi Gaaffii Maaliif?",
      slug: "fakkeenya-yaada-qeeqaawaa-fi-gaaffii-maaliif",
      excerpt:
        "[Barruu Fakkeenyaa / Placeholder] Falaasamni akkamitti ogummaa dhugaa barbaaduu fi madaallii yaadaa nu barsiisa?",
      content_html:
        "<p><strong>Hubachiisa:</strong> Barruun kun fakkeenya (placeholder) qofa.</p><h2>Gaaffii Gaafachuu</h2><p>Yaadni qeeqaawaan odeeffannoo fudhannee dura ragaa fi loojikii isaa sakatta'uu jechuudha.</p>",
      tags: ["falaasama", "loojikii", "fakkeenya"],
      sources: ["Seensa Falaasamaa (Fakkeenya)"],
      status: "published",
      is_featured: false,
      reading_time_minutes: 3,
      published_at: new Date(now - 4 * 86_400_000).toISOString(),
    },
    {
      author_id: userIds["caalaa_fakkeenya"],
      category_slug: "teeknooloojii",
      title: "[Fakkeenya] Afaan Oromoo fi Teeknooloojii AI Haaraa",
      slug: "fakkeenya-afaan-oromoo-fi-teeknooloojii-ai",
      excerpt:
        "[Barruu Fakkeenyaa / Placeholder] Kuusaan barreeffama Qubee qulqulluun akkamitti meeshaalee dijitaalaa Afaan Oromoo guddisa?",
      content_html:
        "<p><strong>Hubachiisa:</strong> Barruu fakkeenyaa (placeholder) sirna agarsiisuuf qophaa'e.</p><h2>Barbaachisummaa Daataa Qulqulluu</h2><p>Teeknooloojiin afaanii (NLP) fi AI sirriitti hojjechuuf barreeffama qubee sirriin barreeffame hedduu barbaada. Waltajjiin akka Boriif kuusaa beekumsaa kana ijaaruu keessatti gahee qaba.</p>",
      tags: ["ai", "teeknooloojii", "qubee", "fakkeenya"],
      sources: ["https://boriif.example/placeholder-reference"],
      status: "published",
      is_featured: false,
      reading_time_minutes: 4,
      published_at: new Date(now - 3 * 86_400_000).toISOString(),
    },
    {
      author_id: userIds["caalaa_fakkeenya"],
      category_slug: "barnoota-fi-jireenya",
      title: "[Fakkeenya] Tooftaa Dubbisa Bu'a Qabeessa Barattootaaf",
      slug: "fakkeenya-tooftaa-dubbisa-bua-qabeessa",
      excerpt:
        "[Barruu Fakkeenyaa / Placeholder] Mala Pomodoro fi yaadannoo ofii barreessuun barumsa gadi fageessanii hubachuuf akkamitti gargaara?",
      content_html:
        "<p><strong>Hubachiisa:</strong> Barruu fakkeenyaa (placeholder).</p><ul><li>Daqiiqaa 25 xiyyeeffannoon dubbisuu</li><li>Yaada dubbiste jecha keetiin cuunfuu</li><li>Hiriyoota waliin mari'achuu</li></ul>",
      tags: ["barnoota", "jireenya", "fakkeenya"],
      sources: ["Learning How to Learn (Placeholder)"],
      status: "published",
      is_featured: false,
      reading_time_minutes: 2,
      published_at: new Date(now - 2 * 86_400_000).toISOString(),
    },
    {
      author_id: userIds["boontuu_fakkeenya"],
      category_slug: "yaada",
      title: "[Fakkeenya] Hawaasni Dubbisuu Akkamitti Guddina Fida?",
      slug: "fakkeenya-hawaasni-dubbisuu-akkamitti-guddina-fida",
      excerpt:
        "[Barruu Fakkeenyaa / Placeholder] Marii banaa: Aadaa dubbisuu fi barreessuu dargaggoota keessatti jajjabeessuu irratti yaada keessan qoodaa.",
      content_html:
        "<p><strong>Hubachiisa:</strong> Kun barruu fakkeenyaa (placeholder) kan marii banaati.</p><p>Biyyi kamiyyuu yeroo dargaggoonni ishee afaan ofiitiin dubbisanii fi yaada wal-jijjiiran ni guddatti. Yaadni kee maal?</p>",
      tags: ["yaada", "marii", "fakkeenya"],
      sources: [],
      status: "published",
      is_featured: false,
      reading_time_minutes: 2,
      published_at: new Date(now - 1 * 86_400_000).toISOString(),
    },
  ];

  console.log("Seeding 6 placeholder posts in Afaan Oromoo...");
  const { data: upsertedPosts, error: postsError } = await supabase
    .from("posts")
    .upsert(samplePosts, { onConflict: "slug" })
    .select("id, slug");

  if (postsError) {
    throw new Error(`Posts seed failed: ${postsError.message}`);
  }

  const firstPostId = upsertedPosts?.[0]?.id;
  if (firstPostId) {
    await supabase.from("post_likes").upsert(
      {
        post_id: firstPostId,
        user_id: userIds["tolaa_fakkeenya"],
      },
      { onConflict: "post_id,user_id" }
    );

    const { data: existingComments } = await supabase
      .from("comments")
      .select("id")
      .eq("post_id", firstPostId)
      .limit(1);

    if (!existingComments || existingComments.length === 0) {
      const { data: parentComment } = await supabase
        .from("comments")
        .insert({
          post_id: firstPostId,
          author_id: userIds["tolaa_fakkeenya"],
          body: "[Yaada Fakkeenyaa] Galatoomi! Barruun kun baay'ee ifa fi barsiisaadha.",
        })
        .select("id")
        .single();

      if (parentComment) {
        await supabase.from("comments").insert({
          post_id: firstPostId,
          author_id: userIds["caalaa_fakkeenya"],
          parent_id: parentComment.id,
          body: "[Deebii Fakkeenyaa] Galatoomi Tolaa! Yaada kee nan dinqisiifadha.",
        });
      }
    }
  }

  console.log("Seed completed successfully.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
