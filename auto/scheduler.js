import cron from "node-cron";
import { checkNewWeek, sameWeek } from "./checker.js";
import {
  getAutoReserveUsers,
  getChannelNotifyState,
  getChannelWeekMenuState,
  getFullyOpenWeek,
  getLoggedInUsers,
  getWeekPickNotified,
  isChannelWeekPickPosted,
  setChannelWeekPickPosted,
  setChannelNotifyState,
  setChannelWeekMenuState,
  setFullyOpenWeek,
  setLastReservedWeek,
  setWeekPickNotified,
} from "../db/index.js";
import { reserveForUsers } from "./reserver.js";
import {
  buildWeekMenuFingerprint,
  cacheWeekMenu,
  DAYS,
  buildWeekMenuRichMessage,
  editRichMessage,
  fetchAllSelvesWeekPrograms,
  formatLastCheckedProgram,
  getNextSaturday,
  getSamadAccessToken,
  getSelvesWithProgram,
  isWeekFullyOpen,
  isWeekPickLocked,
  normalizeArray,
  normalizeWaitSelves,
  SAMAD_SELVES,
  sendRichMessage,
} from "../utils/index.js";
import { checkUserSessions, runWeeklyReminders } from "./reminders.js";
import config from "../config.js";

let running = false;
// check every minute while selves are opening one by one
let fastMode = false;

function channelText(html) {
  return String(html).replace(/<tg-emoji emoji-id="[^"]*">([\s\S]*?)<\/tg-emoji>/gi, "$1");
}

function formatEditTime() {
  return new Intl.DateTimeFormat("fa-IR", {
    timeZone: "Asia/Tehran",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date());
}

function withEditTime(text, { rich = false } = {}) {
  const time = formatEditTime();
  if (rich) return `${String(text).trimEnd()}\n<p><i>آخرین ویرایش: ${time}</i></p>`;
  return `${String(text).trimEnd()}\n\n<i>آخرین ویرایش: ${time}</i>`;
}

function getSelfStatuses(bySelf) {
  return SAMAD_SELVES.map((self) => {
    const visible = (bySelf[self.id] || []).filter((p) => p?.hideInPanel === false);
    const days = new Set(visible.map((p) => p.dayTranslated));
    return { self, open: visible.length > 0, hasProgram: (bySelf[self.id] || []).length > 0, daysFa: DAYS.filter((d) => days.has(d.english)).map((d) => d.title) };
  });
}

function buildWeekSummaryText(weekFa, statuses, botUsername) {
  const lines = statuses.map(({ self, open, hasProgram, daysFa }) => {
    if (!open) return hasProgram ? `• ${self.title}: هنوز باز نشده ⏳` : `• ${self.title}: برنامه غذایی ثبت نشده ❌`;
    return `• ${self.title}: باز ✅ (${daysFa.length} روز)`;
  });

  return withEditTime(`<b>🍽 رزرو غذای این هفته باز شد</b>

📅 شروع هفته: <code>${weekFa}</code>

${lines.join("\n")}

🔗 سامانه سماد:
https://samad.app/

🤖 ربات: @${botUsername}`);
}

function buildSelfOpenedText(self, weekFa, daysFa, botUsername, { updated = false } = {}) {
  const daysLine = daysFa.length ? `\n📆 روزهای باز: <b>${daysFa.join("، ")}</b> (${daysFa.length} روز)` : "";
  const title = updated ? `سلف «<b>${self.title}</b>» به‌روزرسانی شد - روزهای بیشتری باز شد` : `سلف «<b>${self.title}</b>» باز شد`;

  return `🍽 ${title}

📅 هفته: <code>${weekFa}</code>${daysLine}

از همین الان می‌تونید در سامانه سماد رزرو کنید.

🔗 سامانه سماد:
https://samad.app/

🤖 ربات: @${botUsername}`;
}

function dayCountsFromOpened(opened) {
  const counts = {};
  for (const { self, daysFa } of opened) counts[self.id] = daysFa.length;
  return counts;
}

function countsChanged(prev, next) {
  const keys = new Set([...Object.keys(prev || {}), ...Object.keys(next || {})]);
  for (const k of keys) {
    if ((Number(prev?.[k]) || 0) !== (Number(next?.[k]) || 0)) return true;
  }
  return false;
}

const WEEK_PICK_READY_MSG = `<tg-emoji emoji-id="6039630677182254664">📂</tg-emoji> <b>برنامه غذایی هفته بعد مشخص شد</b>

برنامه غذایی سلف‌هایی که در تنظیمات انتخاب کرده‌اید، برای روزهای رزرو شما در سماد مشخص شده است.

برای رزرو دقیق‌تر، می‌توانید مشخص کنید برای هر روز هفته دقیقا چه غذایی رزرو شود. در این صورت برای آن روز فقط همان غذا رزرو می‌شود.

<tg-emoji emoji-id="5470177992950946662">👇</tg-emoji> برای انتخاب، دکمه زیر را بزنید.`;

const WEEK_PICK_COMPLETE_MSG = `<tg-emoji emoji-id="6039630677182254664">📂</tg-emoji> <b>برنامه غذایی کل هفته بعد کامل شد</b>

برنامه غذایی همه سلف‌ها برای هفته بعد در سماد مشخص شده است.

می‌توانید برای هر روز هفته دقیقا مشخص کنید چه غذایی رزرو شود، و اگر قبلا انتخاب کرده‌اید، انتخاب‌های خود را بررسی کنید یا تغییر دهید.

<tg-emoji emoji-id="5470177992950946662">👇</tg-emoji> برای انتخاب یا بررسی، دکمه زیر را بزنید.`;

const WEEK_PICK_KEYBOARD = {
  inline_keyboard: [[{ text: "رزرو هفتگی (غذای مشخص هر روز)", callback_data: "WEEK_MENU", icon_custom_emoji_id: "5431897022456145283" }]],
};

// every wait self has next week's menu on each of the user's reserve days
function isUserMenuReady(user, bySelf) {
  const days = normalizeArray(user.days).map((d) => d?.english).filter(Boolean);
  return normalizeWaitSelves(user.wait_selves).every((id) => {
    const programs = bySelf[id] || [];
    return days.length ? days.every((day) => programs.some((p) => p.dayTranslated === day)) : programs.length > 0;
  });
}

// once a week: a message when the user's menu is ready, and one when the whole week's menu is complete
async function notifyWeekPickUsers(bot, bySelf, pool) {
  const weekStartDate = getNextSaturday();
  if (await isWeekPickLocked(pool, weekStartDate)) return;

  const ready = await getWeekPickNotified(pool, weekStartDate);
  const complete = await getWeekPickNotified(pool, weekStartDate, "week_pick_complete_notified");
  // users whose next week is already reserved do not need these messages
  const users = (await getLoggedInUsers(pool)).filter((u) => !complete.has(u.id) && !sameWeek(u.last_checked_program, weekStartDate));
  if (!users.length) return;

  if (isWeekFullyOpen(bySelf)) return;
  const menuComplete = getSelvesWithProgram(bySelf).length === SAMAD_SELVES.length;

  let sent = 0;
  for (const user of users) {
    if (!menuComplete && (ready.has(user.id) || !isUserMenuReady(user, bySelf))) continue;
    const text = menuComplete ? WEEK_PICK_COMPLETE_MSG : WEEK_PICK_READY_MSG;
    await bot.sendMessage(user.id, text, { reply_markup: WEEK_PICK_KEYBOARD, parse_mode: "HTML" }).catch((e) => console.error("[WEEK_PICK] notify failed", user.id, e.message));
    ready.add(user.id);
    if (menuComplete) complete.add(user.id);
    sent++;
    await new Promise((r) => setTimeout(r, 50));
  }
  if (sent) {
    await setWeekPickNotified(pool, weekStartDate, [...ready]);
    if (menuComplete) await setWeekPickNotified(pool, weekStartDate, [...complete], "week_pick_complete_notified");
    console.log(`[WEEK_PICK] notified users: ${sent} (${menuComplete ? "complete" : "ready"})`);
  }
}

// once the channel week menu covers every self, invite users to pick a food per day
async function postWeekPickInvite(bot, bySelf, pool) {
  if (!config.CHANNEL_ID) return;
  const weekStartDate = getNextSaturday();
  if (await isChannelWeekPickPosted(pool, weekStartDate)) return;
  if (await isWeekPickLocked(pool, weekStartDate)) return;

  if (getSelvesWithProgram(bySelf).length < SAMAD_SELVES.length || isWeekFullyOpen(bySelf)) return;

  const { username } = await bot.getMe();
  await bot.sendMessage(
    config.CHANNEL_ID,
    `📋 <b>برنامه غذایی تمامی سلف‌ها در هفته بعد کامل شد</b>

درصورتیکه قبلا انتخاب خود را کردید میتوانید انتخاب خود را بررسی کنید یا تغییر دهید.
(می‌توانید دقیقا انتخاب کنید کدام غذا برای چه روزی رزرو شود.)

👇 برای انتخاب غذای هر روز، دکمه زیر را بزنید.`,
    {
      parse_mode: "HTML",
      reply_markup: { inline_keyboard: [[{ text: "انتخاب غذای هفتگی", url: `https://t.me/${username}?start=weekpick` }]] },
    },
  );
  await setChannelWeekPickPosted(pool, weekStartDate);
  console.log("[CRON] week pick invite posted ✅", weekStartDate);
}

// channel week menu
async function syncChannelWeekMenu(bot, bySelf, pool) {
  if (!config.CHANNEL_ID) {
    console.log("[CRON] CHANNEL_ID not set, skip week menu");
    return;
  }

  const weekStartDate = getNextSaturday();
  const withProgram = getSelvesWithProgram(bySelf);
  const selfCount = withProgram.length;
  const fingerprint = buildWeekMenuFingerprint(bySelf);
  const state = await getChannelWeekMenuState(pool, weekStartDate);

  if (!selfCount) {
    console.log("[CRON] week menu wait: no self with program yet");
    return;
  }

  const html = withEditTime(channelText(buildWeekMenuRichMessage(weekStartDate, bySelf)), { rich: true });

  if (!state.messageId) {
    const msg = await sendRichMessage(bot, config.CHANNEL_ID, html);
    const messageId = msg?.message_id;
    if (!messageId) {
      console.error("[CRON] week menu send failed: no message_id", msg);
      return;
    }
    await setChannelWeekMenuState(pool, weekStartDate, { messageId, fingerprint, selfCount });
    console.log("[CRON] week menu posted ✅ selves=", selfCount, "msg=", messageId);
    return;
  }

  if (state.fingerprint === fingerprint) {
    console.log("[CRON] week menu unchanged");
    return;
  }

  if (selfCount < state.selfCount) {
    console.log("[CRON] week menu selfCount decreased, skip edit");
    return;
  }

  try {
    await editRichMessage(bot, config.CHANNEL_ID, state.messageId, html);
    await setChannelWeekMenuState(pool, weekStartDate, {
      messageId: state.messageId,
      fingerprint,
      selfCount,
    });
    console.log("[CRON] week menu edited ✅ selves=", state.selfCount, "→", selfCount);
  } catch (e) {
    console.error("[CRON] week menu edit failed:", e.message);
    if (/message to edit not found|message can't be edited/i.test(e.message || "")) {
      const msg = await sendRichMessage(bot, config.CHANNEL_ID, html);
      const messageId = msg?.message_id;
      if (messageId) {
        await setChannelWeekMenuState(pool, weekStartDate, { messageId, fingerprint, selfCount });
        console.log("[CRON] week menu re-posted ✅ msg=", messageId);
      }
    }
  }
}

async function notifyNewlyOpenedSelves(bot, bySelf, pool) {
  if (!config.CHANNEL_ID) {
    console.log("[CRON] CHANNEL_ID not set, skip channel notify");
    return;
  }

  const weekStartDate = getNextSaturday();
  const weekFa = formatLastCheckedProgram(weekStartDate);
  const state = await getChannelNotifyState(pool, weekStartDate);
  const notifiedSet = new Set(state.ids);
  const dayCounts = { ...(state.dayCounts || {}) };
  const messageIds = { ...(state.messageIds || {}) };
  let summaryMessageId = state.summaryMessageId || null;

  let me;
  try {
    me = await bot.getMe();
  } catch (e) {
    console.error("[CRON] getMe failed:", e.message);
    return;
  }

  const statuses = getSelfStatuses(bySelf);
  const opened = statuses.filter((s) => s.open);
  if (!opened.length) {
    console.log("[CRON] no self open in panel yet");
    return;
  }

  const nextCounts = { ...dayCounts, ...dayCountsFromOpened(opened) };
  const summaryText = buildWeekSummaryText(weekFa, statuses, me.username);

  async function saveNotifyState(extra = {}) {
    await setChannelNotifyState(pool, weekStartDate, {
      summarySent: true,
      summaryMessageId,
      ids: [...notifiedSet],
      dayCounts,
      messageIds,
      ...extra,
    });
  }

  if (!state.summarySent) {
    if (state.ids.length > 0) {
      Object.assign(dayCounts, nextCounts);
      for (const id of state.ids) notifiedSet.add(id);
      await saveNotifyState();
      console.log("[CRON] channel summary skipped (legacy ids present), marked summarySent");
      return;
    }

    const msg = await bot.sendMessage(config.CHANNEL_ID, summaryText, {
      parse_mode: "HTML",
      disable_web_page_preview: true,
    });
    summaryMessageId = msg?.message_id || null;
    for (const { self, daysFa } of opened) {
      notifiedSet.add(self.id);
      dayCounts[self.id] = daysFa.length;
    }
    await saveNotifyState();
    console.log("[CRON] channel week summary ✅ open=", [...notifiedSet].join(","));
    return;
  }

  if (countsChanged(state.dayCounts, nextCounts)) {
    try {
      if (summaryMessageId) {
        await bot.editMessageText(summaryText, {
          chat_id: config.CHANNEL_ID,
          message_id: summaryMessageId,
          parse_mode: "HTML",
          disable_web_page_preview: true,
        });
        console.log("[CRON] channel week summary edited ✅");
      } else {
        const msg = await bot.sendMessage(config.CHANNEL_ID, summaryText, {
          parse_mode: "HTML",
          disable_web_page_preview: true,
        });
        summaryMessageId = msg?.message_id || null;
        console.log("[CRON] channel week summary posted (no prior id) ✅ msg=", summaryMessageId);
      }
    } catch (e) {
      console.error("[CRON] channel week summary update failed:", e.message);
      if (/message to edit not found|message can't be edited/i.test(e.message || "")) {
        try {
          const msg = await bot.sendMessage(config.CHANNEL_ID, summaryText, {
            parse_mode: "HTML",
            disable_web_page_preview: true,
          });
          summaryMessageId = msg?.message_id || summaryMessageId;
          console.log("[CRON] channel week summary re-posted ✅ msg=", summaryMessageId);
        } catch (sendErr) {
          console.error("[CRON] channel week summary re-post failed:", sendErr.message);
        }
      }
    }
  }

  for (const { self, daysFa } of opened) {
    const count = daysFa.length;
    const isNew = !notifiedSet.has(self.id);
    const hasTrackedCount = dayCounts[self.id] != null;
    const prevCount = hasTrackedCount ? Number(dayCounts[self.id]) || 0 : 0;

    if (!isNew && !hasTrackedCount) {
      dayCounts[self.id] = count;
      continue;
    }

    const expanded = !isNew && count > prevCount;
    if (!isNew && !expanded) continue;

    try {
      const prevMsgId = messageIds[self.id];
      if (prevMsgId) {
        await bot.deleteMessage(config.CHANNEL_ID, prevMsgId).catch(() => {});
      }

      const text = buildSelfOpenedText(self, weekFa, daysFa, me.username, { updated: expanded });
      const msg = await bot.sendMessage(config.CHANNEL_ID, text, {
        parse_mode: "HTML",
        disable_web_page_preview: true,
      });
      if (msg?.message_id) messageIds[self.id] = msg.message_id;
      notifiedSet.add(self.id);
      dayCounts[self.id] = count;
      console.log("[CRON] channel self", expanded ? "updated" : "opened", "✅", self.id, self.title, `days ${prevCount}→${count}`);
    } catch (e) {
      console.error("[CRON] channel self notify failed:", self.id, e.message);
    }
  }

  await saveNotifyState();
}

export function startAutoReserve(pool, bot) {
  const runSessionCheck = () => checkUserSessions(pool, bot).catch((e) => console.error("[SESSION] error:", e));
  runSessionCheck();
  cron.schedule("0 9 * * *", runSessionCheck, { timezone: "Asia/Tehran" });

  // every sunday at 20:18
  cron.schedule(
    "34 20 * * 0",
    async () => {
      console.log("[REMIND] weekly tick", new Date().toISOString());
      try {
        await runWeeklyReminders(pool, bot);
      } catch (e) {
        console.error("[REMIND] error:", e);
      }
    },
    { timezone: "Asia/Tehran" },
  );

  cron.schedule("* * * * *", async () => {
    if (!fastMode && new Date().getMinutes() % 5 !== 0) return;
    console.log("[CRON] tick", new Date().toISOString(), fastMode ? "(fast)" : "");

    if (running) {
      console.log("[CRON] already running, skip");
      return;
    }
    running = true;

    try {
      const nextWeek = getNextSaturday();
      const fullyOpen = await getFullyOpenWeek(pool);
      if (sameWeek(fullyOpen?.week, nextWeek) && fullyOpen.settled) {
        fastMode = false;
        console.log("[CRON] week fully open, skip until saturday");
        return;
      }

      const adminToken = await getSamadAccessToken(pool, bot);
      if (!adminToken) {
        console.log("[CRON] no admin token");
        return;
      }

      // fetch next week once per check and share it, also caching it for the weekly pick section
      const nextBySelf = await fetchAllSelvesWeekPrograms(adminToken, nextWeek);
      await cacheWeekMenu(pool, nextWeek, nextBySelf);
      await syncChannelWeekMenu(bot, nextBySelf, pool);
      await postWeekPickInvite(bot, nextBySelf, pool).catch((e) => console.error("[CRON] week pick invite error:", e.message));
      await notifyNewlyOpenedSelves(bot, nextBySelf, pool);
      await notifyWeekPickUsers(bot, nextBySelf, pool).catch((e) => console.error("[WEEK_PICK] error:", e.message));

      const result = await checkNewWeek(pool, adminToken);

      if (!result) {
        fastMode = false;
        console.log("[CRON] no ready week for reserve yet");
        return;
      }

      console.log("[CRON] week:", result.weekStartDate, "isNewWeek:", result.isNewWeek);

      const users = await getAutoReserveUsers(pool, result.weekStartDate);
      console.log("[CRON] auto users:", users.length);
      await reserveForUsers(users, result.weekStartDate, pool, bot, adminToken);

      if (result.isNewWeek) {
        await setLastReservedWeek(pool, result.weekStartDate);
      }

      console.log("[CRON] reservation done ✅");

      const wasFullyOpen = sameWeek(fullyOpen?.week, nextWeek);
      let isFullyOpen = wasFullyOpen;
      if (!wasFullyOpen) {
        const latest = await fetchAllSelvesWeekPrograms(adminToken, nextWeek);
        await cacheWeekMenu(pool, nextWeek, latest);
        isFullyOpen = isWeekFullyOpen(latest);
      }
      if (isFullyOpen && !wasFullyOpen) {
        await setFullyOpenWeek(pool, nextWeek);
        console.log("[CRON] week fully open ✅", nextWeek);
      }

      const nextFastMode = sameWeek(result.weekStartDate, nextWeek) && !isFullyOpen;
      if (nextFastMode !== fastMode) console.log(`[CRON] fast mode ${nextFastMode ? "on" : "off"}`);
      fastMode = nextFastMode;
    } catch (e) {
      console.error("[CRON] error:", e);
    } finally {
      running = false;
    }
  });
}
