import { isBadCredentials, isInvalidCaptcha, loginUser } from "../api/services.js";
import config from "../config.js";
import { getUser, getWeekFoodDays, saveSession, setAdminAccessToken, setAdminRefreshToken } from "../db/index.js";
import {
  adminLoginKeyboard,
  backKeyboard,
  buildHomeKeyboard,
  buildWeekPickKeyboard,
  buildWeekPickText,
  buildWelcomeMessage,
  getWeekPickMenu,
  isPriorityUser,
  sendLoginCaptcha,
  sendRichMessage,
} from "../utils/index.js";

export default async function handleMessage(bot, msg, pool, userState) {
  try {
    if (msg.chat.type !== "private") return;
    const fromId = msg.from.id;
    const text = msg.text?.trim();
    let user = await getUser(fromId, pool);
    if (!user) {
      await pool.query("INSERT INTO users (id,days) VALUES (?,?)", [
        fromId,
        JSON.stringify([
          {
            id: 0,
            title: "شنبه",
            english: "Saturday",
          },
          {
            id: 1,
            title: "یکشنبه",
            english: "Sunday",
          },
          {
            id: 2,
            title: "دوشنبه",
            english: "Monday",
          },
          {
            id: 3,
            title: "سه‌شنبه",
            english: "Tuesday",
          },
          {
            id: 4,
            title: "چهارشنبه",
            english: "Wednesday",
          },
        ]),
      ]);
      user = await getUser(fromId, pool);
    }

    switch (true) {
      case /^\/start(?:@\w+)?$/i.test(text):
        await sendRichMessage(bot, fromId, buildWelcomeMessage(isPriorityUser(fromId)), {
          reply_markup: buildHomeKeyboard(!!user?.username),
        });
        break;

      //  opens the weekly pick section
      case /^\/start weekpick$/i.test(text): {
        if (!user?.username) {
          await bot.sendMessage(fromId, `<tg-emoji emoji-id="5879813604068298387">⭕️</tg-emoji> برای انتخاب غذای هفتگی ابتدا وارد سامانه سماد شوید.`, {
            reply_markup: buildHomeKeyboard(false),
            parse_mode: "HTML",
          });
          return;
        }
        const menu = await getWeekPickMenu(pool);
        if (menu.locked || !menu.foods.length) {
          const reason = menu.locked ? "رزرو هفته بعد باز شده و انتخاب غذای هفتگی بسته است." : "لیست غذاهای هفته بعد هنوز در سماد مشخص نشده است.";
          await bot.sendMessage(fromId, `<tg-emoji emoji-id="5879501875341955281">ℹ️</tg-emoji> ${reason}`, { reply_markup: buildHomeKeyboard(true), parse_mode: "HTML" });
          return;
        }
        userState.set(fromId, { weekMenu: menu });
        const picks = getWeekFoodDays(user, menu.week);
        await bot.sendMessage(fromId, buildWeekPickText(menu.week, picks), { reply_markup: buildWeekPickKeyboard(menu.foods, picks), parse_mode: "HTML" });
        return;
      }
    }

    const state = userState.get(fromId);
    if (state) {
      switch (state.step) {
        case "LOGIN_USERNAME":
          state.data.username = text;
          state.step = "LOGIN_PASSWORD";
          await bot.sendMessage(fromId, `<tg-emoji emoji-id="5879895758202735862">🔒</tg-emoji> حالا پسورد اکانت سماد رو وارد کن:`, {
            reply_markup: backKeyboard(),
            parse_mode: "HTML",
          });
          return;

        case "LOGIN_PASSWORD":
          state.data.password = text;
          state.step = "LOGIN_CAPTCHA";
          if (!(await sendLoginCaptcha(bot, fromId, state))) userState.delete(fromId);
          return;

        case "ADMIN_CAPTCHA": {
          const login = await loginUser(config.SAMAD_USERNAME, config.SAMAD_PASSWORD, { ...state.data.captcha, text }).catch((e) => {
            console.error("[ADMIN] login unavailable", e?.message || e);
            return null;
          });
          if (login?.access_token) {
            userState.delete(fromId);
            await setAdminAccessToken(pool, login.access_token);
            await setAdminRefreshToken(pool, login.refresh_token || "");
            await bot.sendMessage(fromId, `<tg-emoji emoji-id="5843528161278562947">✅</tg-emoji> توکن‌های ادمین با موفقیت ذخیره شدند.`, {
              reply_markup: backKeyboard(),
              parse_mode: "HTML",
            });
          } else if (isInvalidCaptcha(login)) {
            if (!(await sendLoginCaptcha(bot, fromId, state, "کد امنیتی اشتباه بود یا منقضی شد."))) userState.delete(fromId);
          } else {
            userState.delete(fromId);
            const msg = isBadCredentials(login)
              ? `<tg-emoji emoji-id="5879813604068298387">⭕️</tg-emoji> یوزرنیم یا پسورد ادمین داخل .env اشتباه است.`
              : login?.messageFa
                ? `<tg-emoji emoji-id="5879813604068298387">⭕️</tg-emoji> ${login.messageFa}`
                : `<tg-emoji emoji-id="5879813604068298387">⭕️</tg-emoji> سماد موقتا در دسترس نیست، بعدا دوباره تلاش کنید.`;
            await bot.sendMessage(fromId, msg, { reply_markup: adminLoginKeyboard(), parse_mode: "HTML" });
          }
          return;
        }

        case "LOGIN_CAPTCHA":
          await bot.sendMessage(fromId, `<tg-emoji emoji-id="5451732530048802485">⏳</tg-emoji> در حال ورود...`, { parse_mode: "HTML" });

          let res;
          try {
            res = await loginUser(state.data.username, state.data.password, { ...state.data.captcha, text });
          } catch (loginErr) {
            console.error("[LOGIN] samad unavailable", loginErr?.message || loginErr);
            userState.delete(fromId);
            await bot.sendMessage(fromId, `<tg-emoji emoji-id="5879813604068298387">⭕️</tg-emoji> سماد موقتا در دسترس نیست، بعدا دوباره تلاش کنید.`, {
              reply_markup: buildHomeKeyboard(false),
              parse_mode: "HTML",
            });
            return;
          }

          if (res?.access_token) {
            await saveSession(pool, fromId, state.data.username, state.data.password, res);
            await bot.sendMessage(
              fromId,
              `<tg-emoji emoji-id="5843528161278562947">✅</tg-emoji> ورود با موفقیت به اکانت شما انجام شد

<tg-emoji emoji-id="6039630677182254664">📂</tg-emoji> <b>اطلاعات کاربری شما</b>

<tg-emoji emoji-id="5879770735999717115">👤</tg-emoji> <b>نام و نام خانوادگی:</b> ${res.first_name} ${res.last_name}
<tg-emoji emoji-id="5920344347152224466">🧑‍💻</tg-emoji> <b>یوزرنیم اکانت سماد:</b> <span class="tg-spoiler">${state.data.username}</span>
<tg-emoji emoji-id="5472308992514464048">🔐</tg-emoji> <b>پسورد اکانت:</b> <span class="tg-spoiler">${state.data.password}</span>

<tg-emoji emoji-id="5881702736843511327">⚠️</tg-emoji> توجه داشته باشید که این اطلاعات صرفا برای ورود به سایت سماد استفاده میشوند و کاملا بصورت رمزگذاری شده ذخیره می‌شوند

حالا یکی از عملیات زیر را انتخاب کنید <tg-emoji emoji-id="5470177992950946662">👇</tg-emoji>`,
              { reply_markup: buildHomeKeyboard(true), parse_mode: "HTML" },
            );
            userState.delete(fromId);
          } else if (isInvalidCaptcha(res)) {
            if (!(await sendLoginCaptcha(bot, fromId, state, "کد امنیتی اشتباه بود یا منقضی شد."))) userState.delete(fromId);
          } else {
            userState.delete(fromId);
            const msg = isBadCredentials(res)
              ? `<tg-emoji emoji-id="5879813604068298387">⭕️</tg-emoji> اطلاعات کاربری وارد شده صحت ندارد، عملیات لغو شد.`
              : res?.messageFa
                ? `<tg-emoji emoji-id="5879813604068298387">⭕️</tg-emoji> ${res.messageFa}`
                : `<tg-emoji emoji-id="5879813604068298387">⭕️</tg-emoji> سماد موقتا در دسترس نیست، بعدا دوباره تلاش کنید.`;
            await bot.sendMessage(fromId, msg, { reply_markup: buildHomeKeyboard(false), parse_mode: "HTML" });
          }

          return;
      }
    }
  } catch (error) {
    console.log(error);
  }
}
