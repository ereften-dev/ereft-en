/**
 * «تهييس دوت كوم» (owner 2026-12-24): one reel or one picture for the next segment in turn.
 *   node scripts/run-tahyees.mjs [--type=auto|<segment id>] [--topic="..."] [--samples] [--fresh] [--edge] [--text]
 * The joke saved by hand in brands/tahyees-dotcom/saved-jokes.json goes out first (30, one per segment); after that
 * Gemini writes new ones, with the saved ones as its examples. --samples = the saved joke, whatever was published.
 * --text = write the joke and stop (a cheap test: no voice, no picture, nothing recorded).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { pathToFileURL, fileURLToPath } from "node:url";
import { ROOT, fetchGeminiContent, loadEnvFile, readJson, writeJson } from "./lib/env.mjs";
import { resolveBrand } from "./lib/brand.mjs";
import { forbiddenIn } from "./lib/clean-comedy.mjs";
import { fixLetters } from "./select-and-script.mjs";
import { comedySounds, dialogueVoice } from "./lib/dialogue.mjs";
import { fetchIdeas, ideasPrompt, pickIdeas } from "./lib/comedy-ideas.mjs";
import { addClips } from "./lib/comedy-clips.mjs";

const MOODS = ["happy", "shock", "angry", "smug", "sad", "think"];
const POSES = ["idle", "wave", "point", "shrug", "hips", "cheer"];
const LAYOUT_NEEDS = {
  question: { headline: 75, sub: 60, emoji: true },
  choices: { headline: 60, options: [4, 4, 26] },
  compare: { headline: 45, sides: 62 },
  note: { headline: 42, body: 135, footer: 80, emoji: true },
  receipt: { headline: 42, options: [4, 5, 32], value: true, footer: 50 },
  notify: { headline: 18, sub: 18, options: [3, 3, 52], emoji: true },
  poll: { headline: 62, options: [3, 4, 36], percent: true, footer: 45 },
};

const parse = (raw) => JSON.parse(String(raw || "").replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim());
const answer = (data) => parse(data?.candidates?.[0]?.content?.parts?.[0]?.text);
const wordsOf = (s) => String(s || "").split(/\s+/).filter(Boolean).length;
const tidy = (s) => fixLetters(s).replace(/\s+/g, " ").replace(/\.{2,}/g, "…").replace(/^["']|["']$/g, "").trim();
const emojiOnly = (s) => (/\p{Extended_Pictographic}/u.test(String(s || "")) && !/[\p{L}]/u.test(String(s)) ? String(s).trim() : "");

const RULES = `
إزاي تتبني النكتة:
- ابدأ بموقف واحد بس، والحلقة كلها تفضل جواه. كل جملة رد مباشر على اللي قبلها، ولو شلت جملة الموضوع يتأثر.
- التصعيد: كل رد يعقّد الموقف أكتر من اللي قبله، والقفلة تقلب المعنى: كلمة أو جملة قصيرة تخلي المتفرج يعيد يفهم اللي فات.
- واحد فيهم بيتكلم بجد جدًا في حاجة تافهة. اللي بيضحك هو الجدية، مش الكلام المضحك.
- ممنوع وصف عام أو معلومة أو نصيحة أو جمل ملهاش علاقة ببعض. ممنوع كلام زي «حيلة نفسية جهنمية» و«الخطوة الأولى للخراب»: ده تعليق مش نكتة.
أسلوب الكتابة:
- عامية مصرية قاهرية طبيعية جدًا زي ما الصحاب بيتكلموا، من غير فصحى (إلا لو الفقرة محتاجة نبرة رسمية عشان النكتة) ومن غير كلام مترجم من إنجليزي.
- النكتة من تفصيلة محددة كلنا عشناها، مش من كلام عام. «ساب كوباية فيها رشفة شاي في التلاجة» أحسن من «بيعمل حاجات غريبة».
- كل جملة قصيرة. القفلة آخر حاجة خالص ومفيش بعدها شرح ولا كلمة زيادة ولا «هههه».
- المفاجأة لازم تكون منطقية بعد ما تتسمع: المتفرج يضحك ويقول «صح!».
- ممنوع النكت المشهورة والقديمة اللي بتلف على النت، وممنوع الكليشيهات (الجواز سجن، الست بتصرف، الراجل كسلان وخلاص).
ممنوعات قاطعة، حتى تلميح:
- السياسة والحكومة والجيش والشرطة، والدين وأي كلمة دينية (حتى «والله» و«ربنا» و«يا رب»)، والمرض والمستشفيات والموت والإعاقة.
- أي شخص حقيقي أو مشهور أو نادي أو شركة أو ماركة أو قناة.
- الإيحاءات والمخدرات والسجاير والعنف والشتيمة، والتريقة على شكل حد أو وزنه أو بلده أو محافظته أو فقره.
- أرقام تليفونات أو لينكات، أو طلب صريح للايك أو شير أو منشن (فيسبوك بيقلل وصوله).
الكابشن سطرين:
- الأول هزار من نفس الموضوع.
- التاني سؤال تفاعل من نفس الموقف، وده إجباري: يخلي اللي بيقرا يفتكر حد يعرفه ويكتب اسمه، أو يختار فريق، أو يحكي اللي حصله. زي «مين صاحبك اللي لسه تحت الدش وبيقولك أنا في الطريق؟» و«إنت مع أنهي فريق؟ ومين في العيلة في الفريق التاني؟». من غير ما يحرج حد في شكله أو فلوسه أو ظروفه.`.trim();

const REEL_SHAPE = (seg) => `
شكل كل حلقة (reel من 20 ل35 ثانية):
{"topicKey":"الموضوع في 3-6 كلمات","title":"عنوان الغلاف من 2 ل5 كلمات يشد من غير ما يحرق القفلة","titleEmoji":"إيموجي واحد"${seg.things ? ',"chatNames":{"hayes":{"name":"اسم الحاجة الأولى","avatar":"إيموجي شكلها بالظبط"},"heesa":{"name":"اسم الحاجة التانية","avatar":"إيموجي شكلها بالظبط"}}' : ""},
"lines":[{"who":"hayes|heesa","text":"...","mood":"${MOODS.join("|")}","pose":"${POSES.join("|")}","react":"وش التاني وهو بيسمع (نفس قيم mood)","emoji":"إيموجي واحد للحاجة اللي في الجملة أو فاضي"${seg.format === "news" ? ',"clip":"كلمة أو كلمتين بالإنجليزي لحيوان أو حاجة تتصور ورا المذيعين (cat, fridge, sofa)، أو فاضي. ممنوع أشخاص. في 3 جمل بالكتير"' : ""}${seg.format === "list" ? ',"card":{"title":"اسم الكارت 1-3 كلمات","emoji":"إيموجي"} أو null' : ""}}],
"caption":"سطر الهزار\\nسؤال التفاعل","hashtags":["#...","#...","#..."]}
- عدد الجمل من 6 ل9، وكل جملة من كلمة ل14 كلمة، ومجموع الكلام كله من 50 ل80 كلمة.
- الجملة الأولى بتتقال والغلاف على الشاشة: قصيرة (لحد 10 كلمات) وبتدخل في الموقف على طول. ممنوع سلام أو «أهلًا بيكم».
- آخر جملة هي القفلة: من كلمة ل9 كلمات.
- hayes راجل اسمه هايص، وheesa ست اسمها هيصة: ضمايرهم صح.${seg.things ? " هنا هما الحاجتين بس الصوت راجل وست، فاختار حاجة مذكر لhayes وحاجة مؤنث لheesa، ومفيش ذكر لهايص وهيصة." : ""}
- الأرقام تتكتب كلام (خمس دقايق مش 5 دقايق).${seg.format === "list" ? "\n- الجملة الأولى card بتاعها null، وبعدها 3 كروت بالظبط: أول جملة في كل كارت عليها card، وجملة التعليق اللي بعدها card بتاعها null." : ""}`.trim();

const IMAGE_FIELDS = {
  question: '"headline":"لحد 70 حرف","sub":"لحد 55 حرف","emoji":"إيموجي واحد"',
  choices: '"headline":"لحد 55 حرف","options":[{"emoji":"","text":"لحد 22 حرف"}] (4 بالظبط، وكل إيموجي شكل الحاجة نفسها)',
  compare: '"headline":"لحد 40 حرف","sides":[{"label":"","emoji":"","text":"لحد 55 حرف"},{"label":"","emoji":"","text":"لحد 55 حرف"}]',
  note: '"headline":"لحد 38 حرف","body":"لحد 125 حرف","footer":"لحد 70 حرف","emoji":"إيموجي واحد"',
  receipt: '"headline":"لحد 38 حرف","options":[{"text":"لحد 28 حرف","value":"مثال: 120 ج"}] (4 أو 5),"footer":"الإجمالي: … (لحد 45 حرف)"',
  notify: '"headline":"اسم الحاجة لحد 16 حرف","sub":"الساعة، مثال: 3:00 الفجر","emoji":"إيموجي الحاجة","options":[{"text":"لحد 46 حرف"}] (3 بالظبط)',
  poll: '"headline":"لحد 58 حرف","options":[{"text":"لحد 32 حرف","percent":0}] (3 أو 4 والمجموع 100),"footer":"لحد 40 حرف"',
};
const IMAGE_SHAPE = (seg) => `
شكل كل بوست (صورة تتقري في 3 ثواني):
{"topicKey":"الموضوع في 3-6 كلمات",${IMAGE_FIELDS[seg.format]},
"caption":"سطر هزار من غير ما يكرر الكلام اللي في الصورة\\nسؤال التفاعل","hashtags":["#...","#...","#..."]}`.trim();

/** Why this joke cannot be used, or "" when it is fine. */
export function problemWith(seg, j) {
  const texts = [];
  const need = (v, max, name) => {
    if (!v) return `${name} is empty`;
    texts.push(v);
    return String(v).length > max ? `${name} is ${String(v).length} letters, the most is ${max}` : "";
  };
  const bad = [];
  if (seg.kind === "reel") {
    const L = j.lines || [];
    bad.push(need(j.title, 38, "title"));
    if (L.length < 5 || L.length > 10) bad.push(`${L.length} lines`);
    for (const l of L) {
      bad.push(need(l.text, 105, "a line"));
      if (!["hayes", "heesa"].includes(l.who)) bad.push("a line without a speaker");
    }
    const n = L.reduce((s, l) => s + wordsOf(l.text), 0);
    if (n < (seg.format === "chat" ? 28 : 38) || n > 95) bad.push(`${n} words in all, wanted 50-80`);
    if (new Set(L.map((l) => l.who)).size < 2) bad.push("only one of the two speaks");
    if (wordsOf(L.at(-1)?.text) > 13) bad.push("the punchline is too long");
    if (seg.format === "list" && L.filter((l) => l.card?.title).length < 3) bad.push("fewer than 3 cards");
    if (seg.things && !(j.chatNames?.hayes?.name && j.chatNames?.heesa?.name && emojiOnly(j.chatNames.hayes.avatar) && emojiOnly(j.chatNames.heesa.avatar))) bad.push("chatNames missing");
    for (const l of L) if (l.card?.title) texts.push(l.card.title);
  } else {
    const n = LAYOUT_NEEDS[seg.format];
    for (const k of ["headline", "sub", "body", "footer"]) if (n[k]) bad.push(need(j[k], n[k], k));
    if (n.options) {
      const o = j.options || [];
      if (o.length < n.options[0] || o.length > n.options[1]) bad.push(`${o.length} options`);
      for (const x of o) {
        bad.push(need(x.text, n.options[2], "an option"));
        if (n.value) bad.push(need(x.value, 12, "a value"));
      }
      if (n.percent && Math.round(o.reduce((s, x) => s + Number(x.percent || 0), 0)) !== 100) bad.push("the percentages do not add up to 100");
      if (seg.format === "choices" && !o.every((x) => emojiOnly(x.emoji))) bad.push("an option without an emoji");
    }
    if (n.sides) {
      if ((j.sides || []).length !== 2) bad.push("two sides wanted");
      for (const s of j.sides || []) bad.push(need(s.label, 14, "a label"), need(s.text, n.sides, "a side"));
    }
  }
  bad.push(need(j.caption, 400, "caption"));
  const banned = forbiddenIn([...texts, ...(j.hashtags || [])].join(" . "));
  if (banned) bad.push(`forbidden (${banned})`);
  // Facebook lowers the reach of pages that keep asking for tags, likes or shares; a question brings them by itself.
  if (/لايك|شير|منشن|تاج لصاحبك/.test(j.caption || "")) bad.push("asks for likes, shares or tags");
  if (!/[؟?]/.test(String(j.caption || "").trim().split("\n").at(-1))) bad.push("the caption does not end with a question");
  return bad.filter(Boolean).join("; ");
}

/** Every text tidy, every mood, pose and emoji one that the drawings know. */
export function normalise(seg, j) {
  const pick = (v, list, d) => (list.includes(v) ? v : d);
  const o = { ...j, topicKey: tidy(j.topicKey || j.title || j.headline), caption: fixLetters(j.caption).replace(/[ \t]+/g, " ").trim() };
  for (const k of ["title", "headline", "sub", "body", "footer"]) if (j[k]) o[k] = tidy(j[k]);
  o.emoji = emojiOnly(j.emoji);
  o.titleEmoji = emojiOnly(j.titleEmoji) || "😂";
  o.hashtags = (Array.isArray(j.hashtags) ? j.hashtags : []).map((h) => `#${String(h).replace(/^#/, "").trim().replace(/\s+/g, "_")}`).filter((h) => h.length > 2).slice(0, 4);
  o.options = (j.options || []).map((x) => ({ ...x, text: tidy(x.text), emoji: emojiOnly(x.emoji), ...(x.value !== undefined ? { value: tidy(x.value) } : {}), ...(x.percent !== undefined ? { percent: Math.round(Number(x.percent) || 0) } : {}) }));
  o.sides = (j.sides || []).map((x) => ({ label: tidy(x.label), text: tidy(x.text), emoji: emojiOnly(x.emoji) || "🙂" }));
  o.lines = (j.lines || []).map((l) => ({
    who: l.who, text: tidy(l.text), mood: pick(l.mood, MOODS, "happy"), pose: pick(l.pose, POSES, "idle"), react: pick(l.react, MOODS, "happy"),
    emoji: emojiOnly(l.emoji), clip: seg.format === "news" ? String(l.clip || "").slice(0, 40) : "", card: seg.format === "list" && l.card?.title ? { title: tidy(l.card.title), emoji: emojiOnly(l.card.emoji) || "👀" } : null,
  }));
  return o;
}

/** Four tries at the joke, then a stricter model picks the funniest one and sharpens it. */
async function writeJoke(seg, seen, topic, examples, ideas = []) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is missing.");
  const shape = seg.kind === "reel" ? REEL_SHAPE(seg) : IMAGE_SHAPE(seg);
  const about = `فقرة «${seg.label}» في صفحة «تهييس دوت كوم»، صفحة كوميديا مصرية أبطالها هايص وهيصة.\nالفكرة: ${seg.idea}\nالطريقة: ${seg.how}\nمثال للطعم المطلوب بس (ممنوع تكرره أو تعدّله): ${seg.sample}`;
  const taste = examples.length ? `دي أمثلة كاملة من صفحتنا للمستوى المطلوب. اتعلم منها الطريقة والإيقاع وطول الجمل، وممنوع تكرر مواضيعها أو جملها:\n${examples.map((e) => JSON.stringify(e)).join("\n")}\n` : "";
  let notes = "";
  for (let round = 1; round <= 4; round++) {
    const list = answer(
      await fetchGeminiContent({
        apiKey,
        model: process.env.JOKE_MODEL || "gemini-3.8-flash",
        fallbackModels: ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite-preview"],
        label: `Jokes (${seg.id}) ${round}`,
        timeoutMs: 120000,
        body: {
          contents: [{ parts: [{ text: `إنت كاتب كوميدي مصري شاطر جدًا.\n${about}\n\n${RULES}\n\n${shape}\n\n${taste}\n${topic ? "" : ideasPrompt(ideas)}${topic ? `الموضوع المطلوب: ${topic}\n` : ""}${seen.length ? `مواضيع اتعملت قبل كده، ممنوع أي حاجة شبهها:\n- ${seen.join("\n- ")}\n` : ""}${notes}\nاكتب 4 محاولات مختلفة تمامًا في الموضوع والزاوية. رد بـJSON فقط: {"items":[...4...]}` }] }],
          generationConfig: { temperature: 1.1, responseMimeType: "application/json" },
        },
      })
    );
    const items = (Array.isArray(list) ? list : list.items || []).map((j) => normalise(seg, j));
    const usable = items.filter((j) => {
      const why = problemWith(seg, j);
      if (why) console.log(`   ✂️  "${j.topicKey}": ${why}`);
      return !why;
    });
    if (ideas.length) console.log(`   💡 Tried: ${usable.map((j) => `${j.topicKey} ← ${ideas[Number(j.idea) - 1]?.text || "own idea"}`).join(" | ")}`);
    if (!usable.length) { notes = "المحاولات اللي فاتت اترفضت بسبب الطول أو كلمة ممنوعة. التزم بالحدود بالحرف.\n"; continue; }
    let best = usable[0];
    try {
      const verdict = answer(
        await fetchGeminiContent({
          apiKey,
          model: process.env.JOKE_JUDGE_MODEL || "gemini-3.8-flash",
          label: `Joke judge (${seg.id})`,
          timeoutMs: 120000,
          body: {
            contents: [{ parts: [{ text: `إنت رئيس تحرير صفحة كوميديا مصرية وذوقك صعب.\n${about}\n\n${RULES}\n\n${taste}\nدي ${usable.length} محاولات:\n${JSON.stringify(usable)}\n\n1) ادي كل محاولة درجة من 10 على: هل تضحك مصري عادي بصوت؟ هل القفلة مفاجئة ومفهومة من أول مرة؟ هل العامية طبيعية؟\n2) اختار الأحسن وحسّنها: قفلة أقوى وأقصر، كلمة أدق، وشيل أي حشو، ومتقللش عدد الجمل عن 6. نفس شكل الـJSON بالظبط ونفس الحدود (وسيب idea زي ما هي):\n${shape}\n3) safe تبقى false لو فيها أي حاجة من الممنوعات حتى بالتلميح، أو اسم شخص حقيقي، أو كلام ممكن يتفهم إنه خبر حقيقي.\nرد بـJSON فقط: {"scores":[درجة كل محاولة، أرقام بس],"picked":رقم المحاولة اللي اخترتها (من 1),"score":درجة النسخة النهائية,"safe":true,"best":{...}}` }] }],
            generationConfig: { temperature: 0.7, responseMimeType: "application/json" },
          },
        })
      );
      const scores = (verdict.scores || []).map((s) => Number(s?.score ?? s) || 0);
      const top = usable[Number(verdict.picked) - 1] || usable[Math.max(0, scores.indexOf(Math.max(0, ...scores)))];
      console.log(`   ⚖️  scores ${JSON.stringify(scores)} → ${verdict.score}, safe ${verdict.safe}`);
      const polished = normalise(seg, { ...(verdict.best || {}), idea: top.idea });
      const why = problemWith(seg, polished);
      if (why) console.log(`   ✂️  polished version not used: ${why}`);
      const good = verdict.safe !== false && Number(verdict.score) >= 8;
      if (!good && round < 4) { notes = "المحاولات اللي فاتت كانت باردة. عايز مواقف أدق وقفلة مفاجئة أكتر.\n"; continue; }
      if (verdict.safe === false) throw new Error("not safe");
      if (!why) best = polished;
      else best = top;
    } catch (err) {
      // Nothing is published that the second check has not seen.
      if (round < 4) { console.warn(`⚠️  Judge: ${err.message}; trying again.`); continue; }
      throw new Error(`no joke passed the second check (${err.message})`);
    }
    return best;
  }
  throw new Error(`no usable joke for ${seg.id} after 4 rounds`);
}

function remotion(args) {
  const win = process.platform === "win32";
  execFileSync(win ? "npx.cmd" : "npx", ["remotion", ...args].map((a) => (win && a.includes(" ") ? `"${a}"` : a)), { stdio: "inherit", cwd: path.join(ROOT, "studio"), shell: win });
}

async function main() {
  loadEnvFile();
  const arg = (n, d = "") => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
  const flag = (n) => process.argv.includes(`--${n}`);
  const ctx = resolveBrand("tahyees-dotcom");
  const { SEGMENTS, COLORS } = await import(pathToFileURL(path.join(ctx.baseDir, "segments.mjs")));
  const brand = ctx.brand;
  const stateFile = path.join(ctx.stateDir, "rotation.json");
  const state = readJson(stateFile, { next: 0, seen: {}, lastRunAt: null });
  const type = arg("type", "auto");
  const seg = type === "auto" ? SEGMENTS[state.next % SEGMENTS.length] : SEGMENTS.find((s) => s.id === type);
  if (!seg) throw new Error(`Unknown segment "${type}".`);
  console.log(`\n🎩 ${SEGMENTS.indexOf(seg) + 1}/${SEGMENTS.length} «${seg.label}» (${seg.kind})`);

  // The segment's own old topics, and the last ones of the whole page.
  const others = Object.entries(state.seen).flatMap(([id, t]) => (id === seg.id ? [] : t.slice(0, 3)));
  const saved = readJson(path.join(ctx.baseDir, "saved-jokes.json"), {});
  const mine = saved[seg.id];
  const useSaved = mine && (flag("samples") || (!flag("fresh") && !arg("topic") && !(state.seen[seg.id] || []).includes(mine.topicKey)));
  let joke;
  let usedIdea = "";
  if (useSaved) {
    console.log("   ✍️  The saved joke of this segment.");
    joke = normalise(seg, mine);
    const why = problemWith(seg, joke);
    if (why) throw new Error(`saved joke ${seg.id}: ${why}`);
    // The owner's own words for this post; the usual caption stays the example for new jokes.
    if (mine.ownerCaption) joke.caption = mine.ownerCaption;
  } else {
    // The segment's own saved joke, and two more of the same kind that change with the turn.
    const near = SEGMENTS.filter((s) => s.kind === seg.kind && s.id !== seg.id && saved[s.id]);
    const at = Number(process.env.GITHUB_RUN_NUMBER) || state.next;
    const examples = [mine, near[at % near.length] && saved[near[at % near.length].id], near[(at + 5) % near.length] && saved[near[(at + 5) % near.length].id]].filter(Boolean).map(({ ownerCaption, ...e }) => e);
    // Followers' ideas first, then odd news, trends and world days for the segments that live on them.
    const fromPage = arg("topic") ? null : (readJson(path.join(ctx.baseDir, "audience-ideas.json"), {}).ideas || []).find((i) => [seg.id, "any"].includes(i.segment) && !(state.ideas || []).includes(i.idea));
    const sources = readJson(path.join(ctx.baseDir, "idea-sources.json"), {});
    const ideas = arg("topic") || fromPage || !sources.segments?.includes(seg.id) ? [] : pickIdeas(await fetchIdeas(sources, state.ideas), at);
    if (fromPage) console.log(`   💬 From the page's own followers: ${fromPage.idea}`);
    joke = await writeJoke(seg, [...(state.seen[seg.id] || []).slice(0, 80), ...others, ...examples.map((e) => e.topicKey)], arg("topic") || fromPage?.idea, examples, ideas);
    usedIdea = fromPage?.idea || ideas[Number(joke.idea) - 1]?.text || "";
    if (usedIdea && !fromPage) console.log(`   💡 Built on: ${usedIdea}`);
  }
  if (flag("text")) {
    console.log(JSON.stringify({ ...joke, options: joke.options.length ? joke.options : undefined, sides: joke.sides.length ? joke.sides : undefined, lines: joke.lines.map((l) => `${l.who}: ${l.text}${l.clip ? ` [${l.clip}]` : ""}`) }, null, 1));
    return;
  }

  const jobId = `${ctx.slug}-${seg.id}-${new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)}`;
  const out = path.join(ROOT, "outputs", jobId);
  fs.mkdirSync(out, { recursive: true });
  const look = { ...COLORS[seg.color], brandName: brand.name, segmentLabel: seg.label };
  const propsFile = path.join(out, "props.json");

  if (seg.kind === "image") {
    const { headline, sub, body, footer, emoji, options, sides } = joke;
    writeJson(propsFile, { ...look, layout: seg.format, noteStyle: seg.noteStyle, headline, sub, body, footer, emoji, options, sides });
    remotion(["still", "src/index.ts", "TahyeesPost", path.join(out, "post-4x5.png"), `--props=${propsFile}`]);
    // Goes up as a story after the post (storyDelayMinutes in postiz-routing.json).
    remotion(["still", "src/index.ts", "TahyeesStory", path.join(out, "story-9x16.png"), `--props=${propsFile}`]);
  } else {
    const voice = brand.voice;
    const talk = await dialogueVoice(joke.lines, { ...voice, edgeOnly: flag("edge") }, out);
    const fps = 30;
    const outroSec = brand.video.outroSec;
    const total = talk.durationSec + 0.9 + outroSec;
    if (seg.format === "news") await addClips(talk.lines, joke.lines.map((l) => l.clip), path.join(ROOT, "studio", "public", "media", "tahyees"), "media/tahyees");
    const audio = path.join(ROOT, "studio", "public", "audio", "tahyees");
    comedySounds(audio, total + 0.5);
    fs.copyFileSync(talk.audioPath, path.join(audio, "voiceover.wav"));
    const f = (n) => `audio/tahyees/${n}.wav`;
    writeJson(propsFile, {
      ...look, format: seg.format, set: seg.set, title: joke.title, titleEmoji: joke.titleEmoji, ...(seg.things ? { chatNames: joke.chatNames } : {}),
      outroShort: brand.outroShort, lines: talk.lines, voiceoverFile: f("voiceover"), bedFile: f("bed"), popFile: f("pop"), whooshFile: f("whoosh"), rimshotFile: f("rimshot"),
      punchSec: Number((talk.durationSec + 0.05).toFixed(2)), durationInFrames: Math.ceil(total * fps), outroFrames: Math.round(outroSec * fps),
    });
    remotion(["render", "src/index.ts", "TahyeesReel", path.join(out, "reel-9x16.mp4"), `--props=${propsFile}`, "--codec=h264", "--crf=19", "--pixel-format=yuv420p", `--concurrency=${arg("concurrency", "2")}`]);
    remotion(["still", "src/index.ts", "TahyeesReel", path.join(out, "cover.png"), "--frame=0", `--props=${propsFile}`]);
    joke.voiceEngine = talk.engine;
    joke.durationSec = Number(total.toFixed(1));
  }

  writeJson(path.join(out, "segment-job.json"), { jobId, brand: ctx.slug, type: seg.id, kind: seg.kind, topicKey: joke.topicKey, voice: joke.voiceEngine, durationSec: joke.durationSec, createdAt: new Date().toISOString() });
  writeJson(path.join(out, "social-copy.json"), {
    jobId, title: joke.title || joke.headline, caption: joke.caption, shortCaption: joke.caption, hashtags: [brand.primaryHashtag, ...joke.hashtags].filter((h, i, a) => a.indexOf(h) === i),
  });
  const body = seg.kind === "reel" ? joke.lines.map((l) => `- **${joke.chatNames?.[l.who]?.name ?? (l.who === "hayes" ? "هايص" : "هيصة")}:** ${l.card ? `[${l.card.title}] ` : ""}${l.text}`) : [joke.sub, joke.body, ...joke.options.map((o) => `- ${o.text} ${o.value ?? (o.percent !== undefined ? `${o.percent}%` : "")}`), ...joke.sides.map((s) => `- ${s.label}: ${s.text}`), joke.footer].filter(Boolean);
  fs.writeFileSync(path.join(out, "social-copy.md"), [`# ${joke.title || joke.headline}`, `**${seg.label}**`, "", ...body, "", "## الكابشن", joke.caption, joke.hashtags.join(" ")].join("\n"), "utf8");
  fs.writeFileSync(ctx.latestJobFile, path.relative(ROOT, out).replace(/\\/g, "/"), "utf8");

  if (!flag("samples")) {
    // A segment asked for by hand does not move the turn.
    if (type === "auto") state.next = (state.next + 1) % SEGMENTS.length;
    state.seen[seg.id] = [joke.topicKey, ...(state.seen[seg.id] || []).filter((t) => t !== joke.topicKey)].slice(0, 200);
    if (usedIdea) state.ideas = [usedIdea, ...(state.ideas || [])].slice(0, 200);
    state.lastRunAt = new Date().toISOString();
    writeJson(stateFile, state);
  }
  console.log(`\n✅ ${path.relative(ROOT, out)}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error("❌ Tahyees:", err.message);
    process.exit(1);
  });
}
