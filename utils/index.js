import { fetchCaptcha, fetchUserProfile, getSelfWeekPrograms, isInvalidToken, refreshSession } from "../api/services.js";
import config from "../config.js";
import {
  clearSession,
  getAdminAccessToken,
  getAdminRefreshToken,
  getFullyOpenWeek,
  getWeekMenuCache,
  saveSession,
  setAdminAccessToken,
  setAdminRefreshToken,
  setWeekMenuCache,
} from "../db/index.js";
import crypto from "crypto";
import * as jalaali from "jalaali-js";
export function buildHomeKeyboard(isLogined) {
  if (!isLogined)
    return {
      inline_keyboard: [[{ text: "ورود به سامانه", callback_data: `LOGIN_SAMAD`, icon_custom_emoji_id: "5778570255555105942" }], [{ text: "راهنما", callback_data: `HELP`, icon_custom_emoji_id: "6028435952299413210" }]],
    };

  return {
    inline_keyboard: [
      [
        { text: "انتخاب روز های رزرو", callback_data: `MENU_RESERVE`, icon_custom_emoji_id: "5890937706803894250" },
        { text: "انتخاب غذا", callback_data: `MENU_FOOD`, icon_custom_emoji_id: "6041874690220233085" },
      ],
      [{ text: "وضعیت رزروها", callback_data: "MENU_STATUS", icon_custom_emoji_id: "6044117517847236354" }],
      [
        { text: "حساب کاربری", callback_data: "MENU_ACCOUNT", icon_custom_emoji_id: "6035084557378654059" },
        { text: "تنظیمات", callback_data: "MENU_SETTINGS", icon_custom_emoji_id: "6032742198179532882" },
      ],
      [
        {
          text: "ورود به وب‌اپلیکیشن",
          web_app: { url: config.DOMAIN, icon_custom_emoji_id: "5776233299424843260" },
        },
      ],
      [{ text: "راهنما", callback_data: `HELP`, icon_custom_emoji_id: "6028435952299413210" }],
    ],
  };
}

export function backKeyboard() {
  return {
    inline_keyboard: [[{ text: "بازگشت", callback_data: "BACK", icon_custom_emoji_id: "6039539366177541657" }]],
  };
}

export const FOODS = [
  { id: 1, title: "چلو کباب کوبیده", price: 35000 },
  // { id: 2, title: "چلوکباب کوبیده (کاله)", price: 108000 },
  // { id: 3, title: "چلوکباب نگین دار", price: 35000 },

  { id: 4, title: "چلو جوجه‌کباب", price: 35000 },
  // { id: 5, title: "چلو جوجه کباب (کاله)", price: 76000 },

  // { id: 6, title: "شنیتسل مرغ با برنج", price: 35000 },
  // { id: 7, title: "خوراک شنیتسل مرغ", price: 35000 },
  // { id: 8, title: "خوراک فیله سوخاری", price: 25000 },
  // { id: 9, title: "خوراک کوردن بلو", price: 35000 },
  // { id: 10, title: "خوراک جوجه چینی", price: 25000 },

  // { id: 11, title: "چلو مرغ ترش", price: 35000 },

  { id: 12, title: "زرشک‌پلو با مرغ", price: 35000 },
  // { id: 13, title: "زرشک پلو با مرغ (کاله)", price: 65000 },

  { id: 14, title: "خوراک ماکارونی با گوشت", price: 25000 },
  // { id: 15, title: "خوراک ماکارونی با گوشت (کاله)", price: 12000 },
  // { id: 16, title: "خوراک ماکارونی فرمی", price: 25000 },
  { id: 17, title: "پیتزا مخلوط (کاله)", price: 95000 },

  { id: 18, title: "چلو‌خورش قورمه‌سبزی", price: 35000 },
  // { id: 19, title: "چلوخورش قرمه سبزی (کاله)", price: 43500 },
  { id: 20, title: "چلوخورش فسنجان با مرغ", price: 35000 },
  { id: 21, title: "چلو‌خورش قیمه‌ سیب زمینی", price: 35000 },
  // { id: 22, title: "چلوخورش قیمه سیب زمینی (کاله)", price: 57000 },
  // { id: 23, title: "چلو‌خورش قیمه‌بادمجان", price: 35000 },
  { id: 24, title: "چلو خورشت مسما بادمجان", price: 35000 },
  // { id: 25, title: "چلوخورشت آلو اسفناج", price: 35000 },
  { id: 26, title: "چلو‌خورش کرفس", price: 35000 },
  // { id: 27, title: "چلو‌خورش لوبیا‌ سبز", price: 35000 },

  { id: 28, title: "عدس‌پلو با گوشت", price: 35000 },
  // { id: 29, title: "عدس‌پلو با گوشت (کاله)", price: 52000 },
  { id: 30, title: "لوبیا پلو", price: 35000 },
  // { id: 31, title: "لوبیاپلو با گوشت تکه (کاله)", price: 65000 },
  // { id: 32, title: "استامبولی پلو با گوشت", price: 25000 },
  // { id: 33, title: "رشته پلو با گوشت", price: 25000 },
  // { id: 34, title: "سبزی پلو با تن ماهی", price: 35000 },

  // { id: 35, title: "چلو با تن ماهی", price: 35000 },
  // { id: 36, title: "چلو با شامی کباب", price: 35000 },

  { id: 37, title: "خوراک کتلت", price: 35000 },
  // { id: 38, title: "خوراک کتلت مرغ", price: 25000 },
  // { id: 39, title: "خوراک کوکو سیب‌زمینی", price: 25000 },
  { id: 40, title: "خوراک کوکو سبزی", price: 25000 },
  // { id: 41, title: "خوراک میرزا قاسمی", price: 25000 },
  // { id: 42, title: "خوراک قارچ و مرغ", price: 35000 },
  { id: 43, title: "خوراک کوفته تبریزی", price: 35000 },
  // { id: 44, title: "خوراک تن ماهی", price: 25000 },

  { id: 45, title: "خوراک فلافل", price: 25000 },

  { id: 46, title: "سینی خوراک بندری (کاله)", price: 75000 },
  { id: 47, title: "سینی شنیتسل و کتلت (کاله)", price: 95000 },
  { id: 48, title: "سینی فیله سوخاری و فلافل (کاله)", price: 95000 },
  { id: 49, title: "سینی دونر و فلافل (کاله)", price: 95000 },
  { id: 50, title: "سینی خوراک فلافل (کاله)", price: 75000 },
  { id: 51, title: "سینی املت و نرگسی (کاله)", price: 75000 },
  { id: 52, title: "سینی ماکارونی و ناگت (کاله)", price: 75000 },
  // { id: 53, title: "سینی ساندویچ و کتلت (کاله)", price: 95000 },
  // { id: 54, title: "سینی ساندویچ و کوکوسبزی (کاله)", price: 95000 },
  { id: 55, title: "سینی پیتزا و کراکت (کاله)", price: 95000 },
  // { id: 56, title: "سینی پیتزا و کوکوسبزی (کاله)", price: 95000 },

  // { id: 57, title: "رشته پلو", price: 25000 },
  { id: 58, title: "پاستاچیکن آلفردو (فست‌فود شریف)", price: 65000 },
  { id: 59, title: "پاستاچیکن آلفردو (کلین‌فود)", price: 85000 },
  { id: 60, title: "چلوجوجه‌کباب‌مکزیکی (فست‌فود شریف)", price: 55000 },
  { id: 61, title: "چلوکباب‌کوبیده نگین‌دار (فست‌فود شریف)", price: 115000 },
  // { id: 62, title: "چیزبرگر کلاسیک (کاله)", price: 65000 },
  // { id: 63, title: "سالاد الویه مرغ (کاله)", price: 10000 },
  { id: 64, title: "ساندویچ پپرونی‌مخصوص (یونی‌فود)", price: 70000 },
  { id: 65, title: "ساندویچ دنر‌کباب‌گوشت (کلین‌فود)", price: 45000 },
  { id: 66, title: "ساندویچ دنرکباب‌گوشت‌و‌پنیر (یونی‌فود)", price: 85000 },
  { id: 67, title: "ساندویچ دنرکباب‌مرغ‌و‌پنیر (یونی‌فود)", price: 85000 },
  { id: 68, title: "ساندویچ دنرکباب‌مرغ (کلین‌فود)", price: 35000 },
  // { id: 69, title: "ساندویچ ژامبون گوشت (کاله)", price: 16000 },
  { id: 70, title: "ساندویچ ژامبون‌گوشت (یونی‌فود)", price: 25000 },
  // { id: 71, title: "ساندویچ ژامبون مرغ (کاله)", price: 16000 },
  { id: 72, title: "ساندویچ ژامبون‌مرغ (یونی‌فود)", price: 25000 },
  { id: 73, title: "ساندویچ شنیتسل‌مرغ (فست‌فود شریف)", price: 35000 },
  // { id: 74, title: "ساندویچ مرغ انار و گردو (کاله)", price: 28000 },
  // { id: 75, title: "ساندویچ مرغ پستو (کاله)", price: 28000 },
  { id: 76, title: "ساندویچ مرغ‌تنوری (فست‌فود شریف)", price: 35000 },
  // { id: 77, title: "ساندویچ مرغ گریل (کاله)", price: 28000 },
  { id: 78, title: "ساندویچ همبرگر‌ذغالی (کلین‌فود)", price: 35000 },
  { id: 79, title: "کلاب ژامبون‌مرغ‌دبل (کلانا)", price: 25000 },
  { id: 80, title: "کلاب سینه‌بوقلمون‌دبل (کلانا)", price: 10000 },
  { id: 81, title: "کلاب فیله‌گوشت‌دبل (کلانا)", price: 60000 },
  { id: 82, title: "کلاب مرغ‌چیلی‌دبل (کلانا)", price: 50000 },
  { id: 83, title: "کلاب مرغ‌مخصوص‌دبل (کلانا)", price: 50000 },
  { id: 84, title: "لازانیا (کلین‌فود)", price: 135000 },
  { id: 85, title: "خوراک شنیتسل وکتلت", price: 35000 },

  { id: 86, title: "چلو کباب کوبیده(فست فود شریف)", price: 105000 },
  { id: 87, title: "چلوخورش قیمه بادمجان (فست فود شریف)", price: 35000 },
  { id: 88, title: "خوراک بندری", price: 35000 },
  { id: 89, title: "رپ کارتوفل(کلانا)", price: 5000 },
  { id: 90, title: "رپ گوشت(کلانا)", price: 45000 },
  { id: 91, title: "ساندویچ الویه مرغ و ژامبون(فست فود شریف)", price: 35000 },
  { id: 92, title: "لوبیاپلو (فست فود شریف)", price: 35000 },

  { id: 93, title: "بندری پرسی 400گرمی (کلین‌فود)", price: 35000 },
  { id: 94, title: "ساندویچ بزرگ کالباس مرغ 70%(کلین فود)", price: 35000 },
  { id: 95, title: "ساندویچ نرمال چکین برگر ذغالی باپنیرگودا(کلین فود)", price: 35000 },
  { id: 96, title: "ساندویچ نرمال ژامبون گوشت 90%(کلین فود)", price: 35000 },

  { id: 97, title: "الویه مرغ پرسی 400گرمی(کلین فود)", price: 35000 },
  { id: 98, title: "پات سوسیس تخم مرغ(کلانا)", price: 25000 },
  { id: 99, title: "پنینی سالسا(کلانا)", price: 25000 },
  { id: 100, title: "چلو اکبرجوجه (فست فود شریف)", price: 95000 },
  { id: 101, title: "رپ سوسیس کارتوفل(کلانا)", price: 5000 },
  { id: 102, title: "رپ فلافل(کلانا)", price: 5000 },
  { id: 103, title: "زرشک پلو با مرغ (فست فود شریف)", price: 85000 },
  { id: 104, title: "ساندویچ بزرگ هات داگ ذغالی(کلین فود)", price: 35000 },
  { id: 105, title: "ساندویچ بیکن ویژه گوشت(یونی فود)", price: 70000 },
  { id: 106, title: "ساندویچ بیکن ویژه مرغ(یونی فود)", price: 70000 },
  { id: 107, title: "ساندویچ دنر کباب گوشت و پنیر(یونی فود)", price: 85000 },
  { id: 108, title: "ساندویچ ژامبون گوشت بره (فست فود شریف)", price: 35000 },
  { id: 109, title: "ساندویچ ژامبون مارتادلا(فست فود شریف)", price: 35000 },
  { id: 110, title: "ساندویچ نرمال بیکن مرغ(کلین فود)", price: 75000 },
  { id: 111, title: "ساندویچ نرمال دنر‌کباب‌گوشت (کلین‌فود)", price: 35000 },
  { id: 112, title: "ساندویچ نرمال همبرگر ذغالی(کلین فود)", price: 115000 },

  { id: 113, title: "چلو جوجه کباب (فست فود شریف)", price: 55000 },
  { id: 114, title: "ساندویچ بزرگ ژامبون مرغ و قارچ(کلین فود)", price: 35000 },
  { id: 115, title: "ساندویچ دنر کباب مرغ و پنیر(یونی فود)", price: 85000 },
  { id: 116, title: "ساندویچ ژامبون گوشت90%(کلین فود)", price: 35000 },
  { id: 117, title: "ساندویچ ژامبون مرغ(فست فود شریف)", price: 65000 },

  { id: 118, title: "پنه مرغ و قارچ(کلانا)", price: 5000 },
  { id: 119, title: "چلو خورش قرمه سبزی(فست فود شریف)", price: 35000 },
  { id: 120, title: "رپ فلافل با سالاد گاردن(کلانا)", price: 5000 },
  { id: 121, title: "ساندویچ بزرگ کالباس مرغ 70%با نوشابه (کلین فود)", price: 130500 },
  { id: 122, title: "ساندویچ نرمال چیکن‌برگرذغالی باپنیر گودا(کلین‌فود)", price: 35000 },
  { id: 123, title: "ساندویچ نرمال ژامبون مرغ با نوشابه (کلین فود)", price: 64500 },
  { id: 124, title: "ساندویچ نرمال هات داگ ذغالی(کلین فود)", price: 35000 },

  { id: 125, title: "پنینی دنر مرغ (کلانا)", price: 30000 },
  { id: 126, title: "ساندویچ دنر گوشت (فست فود شریف)", price: 205000 },
  { id: 127, title: "ساندویچ بزرگ بندری با یک ورق پنیر گودا(کلین فود)", price: 35000 },
  { id: 128, title: "ساندویچ نرمال کالباس خشک 70%با نوشابه(کلین فود)", price: 35000 },
  { id: 129, title: "پنه گوشت و بادمجان(کلانا)", price: 5000 },
  { id: 130, title: "رپ بوریتوگوشت(کلانا)", price: 45000 },
  { id: 131, title: "کلاب مرغ دودی دبل(کلانا)", price: 35000 },

  { id: 132, title: "ساندویچ ژامبون گوشت (کاله)", price: 25000, selfId: 20 },
  { id: 133, title: "سالاد کژال (کاله)", price: 95000, selfId: 20 },
  { id: 134, title: "ساندویچ مرغ گریل (کاله)", price: 25000, selfId: 20 },
  { id: 135, title: "سالاد الویه مرغ (کاله)", price: 25000, selfId: 20 },
  { id: 136, title: "خوراک عدسی (کاله)", price: 25000, selfId: 20 },
  { id: 137, title: "سالاد سزار (کاله)", price: 95000, selfId: 20 },
  { id: 138, title: "آش رشته (کاله)", price: 25000, selfId: 20 },
  { id: 139, title: "ساندویچ ژامبون مرغ (کاله)", price: 25000, selfId: 20 },
  { id: 140, title: "ساندویچ ژامبون گوشت (کاله)", price: 25000, selfId: 21 },
  { id: 141, title: "سالاد کژال (کاله)", price: 95000, selfId: 21 },
  { id: 142, title: "ساندویچ مرغ گریل (کاله)", price: 25000, selfId: 21 },
  { id: 143, title: "سالاد الویه مرغ (کاله)", price: 25000, selfId: 21 },
  { id: 144, title: "خوراک عدسی (کاله)", price: 25000, selfId: 21 },
  { id: 145, title: "سالاد سزار (کاله)", price: 95000, selfId: 21 },
  { id: 146, title: "آش رشته (کاله)", price: 25000, selfId: 21 },
  { id: 147, title: "ساندویچ ژامبون مرغ (کاله)", price: 25000, selfId: 21 },
  { id: 148, title: "چیزبرگر کلاسیک (کاله)", price: 95000, selfId: 20 },
  { id: 149, title: "ساندویچ پارما بوقلمون (کاله)", price: 25000, selfId: 20 },
  { id: 150, title: "چیزبرگر کلاسیک (کاله)", price: 95000, selfId: 21 },
  { id: 151, title: "ساندویچ پارما بوقلمون (کاله)", price: 25000, selfId: 21 },
  { id: 152, title: "ساندویچ مرغ پستو (کاله)", price: 25000, selfId: 20 },
  { id: 153, title: "ساندویچ مرغ پستو (کاله)", price: 25000, selfId: 21 },
  { id: 154, title: "ساندویچ مرغ انار و گردو (کاله)", price: 25000, selfId: 20 },
  { id: 155, title: "ساندویچ مرغ انار و گردو (کاله)", price: 25000, selfId: 21 },

  { id: 156, title: "مینی پیتزا و سیب زمینی(کاله)", price: 75000 },
  { id: 157, title: "خوراک شنیتسل و فلافل", price: 35000 },
  { id: 158, title: "پاستاچیکن آلفردو(کاله)", price: 75000 },
  { id: 159, title: "ساندویچ مارتادلا(فست فود شریف)", price: 45000 },
  { id: 160, title: "کلاب تن ماهی دبل(کلانا)", price: 30000 },
  { id: 161, title: "پنینی چند فله مرغ دودی(کلانا)", price: 45000 },
  { id: 162, title: "رپ الویه(کلانا)", price: 5000 },

  { id: 163, title: "زرشک پلو با مرغ(آکیم)", price: 45000, selfId: 30 },
  { id: 164, title: "چیکن استراگانف(آکیم)", price: 55000, selfId: 30 },
  { id: 165, title: "سبزی پلو با ماهی(آکیم)", price: 163000, selfId: 30 },
  { id: 166, title: "چلو کباب کوبیده(آکیم)", price: 95000, selfId: 30 },

  { id: 167, title: "مینی فیله استریپس(کاله)", price: 75000 },
  { id: 168, title: "ساندویچ ژامبون گوشت(فست فود شریف)", price: 75000 },
  { id: 169, title: "ساندویچ دنر مرغ(فست فود شریف)", price: 165000 },
  { id: 170, title: "ساندویچ نرمال ژامبون گوشت (کلین فود)", price: 75000 },
  { id: 171, title: "ساندویچ نرمال چیکن برگر ذغالی(کلین فود)", price: 35000 },
  { id: 172, title: "پنه گوجه و بادمجان(کلانا)", price: 5000 },
  { id: 173, title: "رپ مرغ کاری(کلانا)", price: 35000 },
  { id: 174, title: "سالاد آسیایی(کلانا)", price: 35000 },
  { id: 175, title: "چلوکباب کوبیده نیم‌پرس (کاله)", price: 75000 },
  { id: 176, title: "سیب زمینی تنوری(کاله)", price: 25000 },
  { id: 177, title: "ساندویچ نرمال ژامبون مرغ و قارچ(کلین فود)", price: 65000 },
  { id: 178, title: "ساندویچ نرمال دنرکباب مرغ (کلین فود)", price: 135000 },
  { id: 179, title: "نودل مرغ(کلانا)", price: 5000 },
  { id: 180, title: "ساندویچ فیله سوخاری(آکیم)", price: 50000, selfId: 30 },
  { id: 181, title: "خوراک جوجه چینی(آکیم)", price: 107000, selfId: 30 },
  { id: 182, title: "باقالی پلو با مرغ(آکیم)", price: 61000, selfId: 30 },
  { id: 183, title: "چلو ران اکبرجوجه(آکیم)", price: 75000, selfId: 30 },
];

export function normalizeFoodName(name) {
  return String(name || "")
    .replace(/\u200c/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export const FOOD_CATEGORIES = [
  { id: "self", title: "سلف مرکزی", icon_custom_emoji_id: "5359678839591018693" },
  { id: "kaleh", title: "کاله", icon_custom_emoji_id: "5328111877937438773" },
  { id: "unifood", title: "یونی‌فود", icon_custom_emoji_id: "5328233026079957815" },
  { id: "kalana", title: "کلانا", icon_custom_emoji_id: "5328093903499305675" },
  { id: "sharifi", title: "فست‌فود شریف", icon_custom_emoji_id: "5330083572868979930" },
  { id: "clean", title: "کلین‌فود", icon_custom_emoji_id: "5328065681269203890" },
  { id: "central_takeaway", title: "کاله پردیس مرکزی (بیرون‌بر)", icon_custom_emoji_id: "5328111877937438773" },
  { id: "north_takeaway", title: "کاله پردیس شمالی (بیرون‌بر)", icon_custom_emoji_id: "5328111877937438773" },
  { id: "laleh", title: "رستوران آزاد (سالن لاله)", icon_custom_emoji_id: "5359678839591018693" },
];

export const SAMAD_SELVES = [
  { id: 1, key: "main", title: "سلف مرکزی / کاله", categoryIds: ["self", "kaleh"] },
  { id: 22, key: "sharifi", title: "فست‌فود شریف", categoryIds: ["sharifi"] },
  { id: 23, key: "clean", title: "کلین‌فود", categoryIds: ["clean"] },
  { id: 24, key: "kalana", title: "کلانا", categoryIds: ["kalana"] },
  { id: 25, key: "unifood", title: "یونی‌فود", categoryIds: ["unifood"] },
  { id: 20, key: "central_takeaway", title: "کاله پردیس مرکزی (بیرون‌بر)", categoryIds: ["central_takeaway"] },
  { id: 21, key: "north_takeaway", title: "کاله پردیس شمالی (بیرون‌بر)", categoryIds: ["north_takeaway"] },
  { id: 30, key: "laleh", title: "رستوران آزاد (سالن لاله)", categoryIds: ["laleh"] },
];

export function getMainSelfId(gender) {
  return String(gender || "").includes("زن") ? 2 : 1;
}

export function resolveSelfId(selfId, gender) {
  const id = Number(selfId);
  if (id === 1 || id === 2) return getMainSelfId(gender);
  return id;
}

export function resolveWaitSelves(wait, gender) {
  return [...new Set(normalizeWaitSelves(wait).map((id) => resolveSelfId(id, gender)))];
}

export function getReserveSelfIds(gender) {
  return SAMAD_SELVES.map((self) => resolveSelfId(self.id, gender));
}

export function getFoodCategory(title = "", selfId) {
  if (Number(selfId) === 20) return FOOD_CATEGORIES.find((c) => c.id === "central_takeaway");
  if (Number(selfId) === 21) return FOOD_CATEGORIES.find((c) => c.id === "north_takeaway");
  const t = normalizeFoodName(title);
  if (Number(selfId) === 30 || /آکیم/.test(t)) return FOOD_CATEGORIES.find((c) => c.id === "laleh");
  if (/یونیفود|یونی\s*فود/.test(t)) return FOOD_CATEGORIES.find((c) => c.id === "unifood");
  if (/کلینفود|کلین\s*فود/.test(t)) return FOOD_CATEGORIES.find((c) => c.id === "clean");
  if (/فستفود\s*شریف|فست\s*فود\s*شریف/.test(t)) return FOOD_CATEGORIES.find((c) => c.id === "sharifi");
  if (/کلانا/.test(t) || /^کلاب\s/.test(t)) return FOOD_CATEGORIES.find((c) => c.id === "kalana");
  if (/کاله/.test(t)) return FOOD_CATEGORIES.find((c) => c.id === "kaleh");
  return FOOD_CATEGORIES.find((c) => c.id === "self");
}

export function getSelfIdsForFood(title = "", gender, selfId) {
  const catId = getFoodCategory(title, selfId)?.id;
  if (catId === "self" || catId === "kaleh") return [getMainSelfId(gender)];
  const self = SAMAD_SELVES.find((s) => s.categoryIds.includes(catId));
  return [self?.id ?? getMainSelfId(gender)];
}

export function buildPreferenceText(userId, foods, userFoodState) {
  const state = userFoodState.get(userId);
  const selected = Array.isArray(state?.foods) ? state.foods : [];
  const catId = state?.foodCategory || null;
  const cat = catId ? FOOD_CATEGORIES.find((c) => c.id === catId) : null;

  if (selected.length === 0) {
    if (cat) {
      return `<tg-emoji emoji-id="5359678839591018693">🍽</tg-emoji> دسته «${cat.title}»\n\nهنوز غذایی انتخاب نکرده‌اید. از لیست زیر انتخاب کنید.`;
    }
    return `<tg-emoji emoji-id="5359678839591018693">🍽</tg-emoji> لطفا به ترتیب علاقه، غذاهای موردنظر خودتون رو انتخاب کنید\n\nاول یک دسته را انتخاب کنید:`;
  }

  const lines = selected.map((food, index) => {
    const p = foods.find((f) => f.id === food.id)?.price ?? food.price;
    const title = food.selfId ? `${food.title} - ${getFoodCategory(food.title, food.selfId).title}` : food.title;
    return p ? `${index + 1}. ${title}  -  <b>${Number(p).toLocaleString("en-US")} تومان</b>` : `${index + 1}. ${title}`;
  });

  const catHint = cat ? `\n\n<tg-emoji emoji-id="6039630677182254664">📂</tg-emoji> در حال مشاهده: <b>${cat.title}</b>` : `\n\nبرای ادامه، یک دسته را انتخاب کنید.`;

  return `<tg-emoji emoji-id="5427009714745517609">✅</tg-emoji> انتخاب فعلی شما (به ترتیب اولویت):\n\n${lines.join("\n")}${catHint}`;
}

export function buildFoodKeyboard(userId, foods, userFoodState) {
  const state = userFoodState.get(userId);
  const selected = Array.isArray(state?.foods) ? state.foods : [];
  const activeCatId = state?.foodCategory || null;
  const keyboard = [];

  if (!activeCatId) {
    for (let i = 0; i < FOOD_CATEGORIES.length; i += 2) {
      const row = [];
      for (const cat of FOOD_CATEGORIES.slice(i, i + 2)) {
        const count = selected.filter((f) => getFoodCategory(f.title, f.selfId).id === cat.id).length;
        const total = foods.filter((f) => getFoodCategory(f.title, f.selfId).id === cat.id).length;
        if (total === 0) continue;
        row.push({
          text: count > 0 ? `${cat.title} (${count})` : cat.title,
          callback_data: `FOOD_CAT:${cat.id}`,
          icon_custom_emoji_id: cat.icon_custom_emoji_id,
          style: "primary",
        });
      }
      if (row.length) keyboard.push(row);
    }

    keyboard.push([
      { text: "بازگشت", callback_data: "BACK", icon_custom_emoji_id: "6039539366177541657" },
      { text: "ثبت نهایی", callback_data: "FOOD_CONFIRM", icon_custom_emoji_id: "5774022692642492953" },
    ]);
    return { inline_keyboard: keyboard };
  }

  const cat = FOOD_CATEGORIES.find((c) => c.id === activeCatId);
  if (cat) {
    keyboard.push([
      {
        text: cat.title,
        callback_data: "FOOD_CAT_HOME",
        icon_custom_emoji_id: cat.icon_custom_emoji_id,
        style: "primary",
      },
    ]);
  }

  const items = foods.filter((f) => getFoodCategory(f.title, f.selfId).id === activeCatId);
  for (const food of items) {
    const index = selected.findIndex((f) => f.id === food.id);
    const isSelected = index !== -1;
    const nameBtn = {
      text: isSelected ? `${index + 1}. ${food.title}` : food.title,
      callback_data: `FOOD_TOGGLE:${food.id}`,
    };
    if (isSelected) nameBtn.style = "success";

    const priceBtn = {
      text: `${Number(food.price).toLocaleString("en-US")}`,
      callback_data: `FOOD_TOGGLE:${food.id}`,
      icon_custom_emoji_id: "5782928157006893436",
    };
    if (isSelected) priceBtn.style = "success";
    keyboard.push([priceBtn, nameBtn]);
  }

  keyboard.push([
    { text: "دسته‌ها", callback_data: "FOOD_CAT_HOME", icon_custom_emoji_id: "6039539366177541657" },
    { text: "ثبت نهایی", callback_data: "FOOD_CONFIRM", icon_custom_emoji_id: "5774022692642492953" },
  ]);
  return { inline_keyboard: keyboard };
}

export const DAYS = [
  { id: 0, title: "شنبه", english: "Saturday" },
  { id: 1, title: "یکشنبه", english: "Sunday" },
  { id: 2, title: "دوشنبه", english: "Monday" },
  { id: 3, title: "سه‌شنبه", english: "Tuesday" },
  { id: 4, title: "چهارشنبه", english: "Wednesday" },
];

export function buildDaysKeyboard(userId, days, userState) {
  const selectedDays = Array.isArray(userState.get(userId)?.days) ? userState.get(userId).days : [];

  const buttons = days.map((day) => {
    const isSelected = selectedDays.some((d) => d.id === day.id);
    return [
      {
        text: `${day.title}`,
        icon_custom_emoji_id: `${isSelected ? "5774022692642492953" : "5774077015388852135"}`,
        callback_data: `DAY_TOGGLE:${day.id}`,
      },
    ];
  });

  buttons.push([
    { text: "بازگشت", callback_data: "BACK", icon_custom_emoji_id: "6039539366177541657" },
    { text: "تأیید روزها", callback_data: "DAYS_CONFIRM", icon_custom_emoji_id: "5774022692642492953" },
  ]);

  return {
    inline_keyboard: buttons,
  };
}

export function buildDaysText(userId, days, userState) {
  const selectedDays = Array.isArray(userState.get(userId)?.days) ? userState.get(userId).days : [];

  if (selectedDays.length === 0) {
    return "📅 هنوز روزی انتخاب نکرده‌ اید.\nروزهای مورد نظر خود را انتخاب کنید:";
  }

  const list = selectedDays.map((d) => `• ${d.title}`).join("\n");
  return `<tg-emoji emoji-id="5431897022456145283">📆</tg-emoji> روزهای انتخاب‌شده:\n${list}\n\nمی‌توانید روزهای دیگر را اضافه یا حذف کنید:`;
}

export function buildWeekMenuFoods(bySelf) {
  const foods = [];
  for (const self of SAMAD_SELVES) {
    for (const p of bySelf?.[self.id] || []) {
      if (!p?.foodName || !p?.dayTranslated) continue;
      if (foods.some((f) => f.selfId === self.id && f.day === p.dayTranslated && f.title === p.foodName)) continue;
      foods.push({ title: p.foodName, selfId: self.id, price: Math.round(Number(p.price) / 10) || 0, day: p.dayTranslated });
    }
  }
  return foods;
}

export async function isWeekPickLocked(pool, weekStartDate) {
  return String((await getFullyOpenWeek(pool))?.week || "").slice(0, 10) === String(weekStartDate).slice(0, 10);
}

// the scheduler refreshes this cache on every check, so samad is only asked when it is missing
export async function getWeekPickMenu(pool) {
  const week = getNextSaturday();
  if (await isWeekPickLocked(pool, week)) return { week, locked: true, foods: [] };
  let cache = await getWeekMenuCache(pool);
  if (String(cache?.week).slice(0, 10) !== week.slice(0, 10)) {
    const token = await getSamadAccessToken(pool);
    if (!token) return { week, locked: false, foods: [] };
    cache = await cacheWeekMenu(pool, week, await fetchAllSelvesWeekPrograms(token, week));
  }
  return { week, locked: cache.locked, foods: cache.locked ? [] : cache.foods };
}

export async function cacheWeekMenu(pool, weekStartDate, bySelf) {
  const cache = { week: weekStartDate, locked: isWeekFullyOpen(bySelf), foods: buildWeekMenuFoods(bySelf) };
  await setWeekMenuCache(pool, cache);
  return cache;
}

export function buildFoodMenuKeyboard() {
  return {
    inline_keyboard: [
      [{ text: "اولویت‌های عمومی غذا", callback_data: "MENU_PREFERENCE", icon_custom_emoji_id: "6041874690220233085" }],
      [{ text: "رزرو هفتگی (غذای مشخص هر روز)", callback_data: "WEEK_MENU", icon_custom_emoji_id: "5431897022456145283" }],
      [{ text: "بازگشت", callback_data: "BACK", icon_custom_emoji_id: "6039539366177541657" }],
    ],
  };
}

export function buildWeekPickText(weekStartDate, picks) {
  const lines = DAYS.map((day) => {
    const pick = picks.find((p) => p.english === day.english)?.food;
    return `• ${day.title}: ${pick ? `<b>${pick.title}</b>` : "<i>اولویت‌های عمومی</i>"}`;
  });

  return `<tg-emoji emoji-id="5431897022456145283">📅</tg-emoji> <b>رزرو هفتگی</b>
شروع هفته: <b>${formatLastCheckedProgram(weekStartDate)}</b>

${lines.join("\n")}

<tg-emoji emoji-id="5314346928660554905">⚠️</tg-emoji> برای روزی که غذا انتخاب کنید، فقط همان غذا رزرو می‌شود و اولویت‌های عمومی و رزرو اجباری برای آن روز نادیده گرفته می‌شوند. آن روز حتی اگر جزو روزهای رزرو شما نباشد هم رزرو می‌شود.

یک روز را انتخاب کنید <tg-emoji emoji-id="5470177992950946662">👇</tg-emoji>`;
}

export function buildWeekPickKeyboard(foods, picks) {
  const rows = DAYS.filter((day) => foods.some((f) => f.day === day.english)).map((day) => {
    const pick = picks.find((p) => p.english === day.english)?.food;
    const btn = { text: pick ? `${day.title}: ${pick.title}` : day.title, callback_data: `WEEK_DAY:${day.id}`, icon_custom_emoji_id: "5431897022456145283" };
    if (pick) btn.style = "success";
    return [btn];
  });
  rows.push([{ text: "بازگشت", callback_data: "MENU_FOOD", icon_custom_emoji_id: "6039539366177541657" }]);
  return { inline_keyboard: rows };
}

export function buildWeekDayKeyboard(day, foods, pick) {
  const rows = [];
  for (const self of SAMAD_SELVES) {
    const items = foods.map((f, i) => ({ ...f, i })).filter((f) => f.day === day.english && f.selfId === self.id);
    if (!items.length) continue;
    rows.push([{ text: self.title, callback_data: "WEEK_NOOP", style: "primary" }]);
    for (const food of items) {
      const isSelected = pick?.title === food.title && pick?.selfId === food.selfId;
      const nameBtn = { text: food.title, callback_data: `WEEK_FOOD:${food.i}` };
      const priceBtn = { text: food.price.toLocaleString("en-US"), callback_data: `WEEK_FOOD:${food.i}`, icon_custom_emoji_id: "5782928157006893436" };
      if (isSelected) nameBtn.style = priceBtn.style = "success";
      rows.push([priceBtn, nameBtn]);
    }
  }
  if (pick) rows.push([{ text: "حذف انتخاب (اولویت‌های عمومی)", callback_data: `WEEK_CLEAR:${day.id}`, icon_custom_emoji_id: "5774077015388852135" }]);
  rows.push([{ text: "بازگشت به روزها", callback_data: "WEEK_HOME", icon_custom_emoji_id: "6039539366177541657" }]);
  return { inline_keyboard: rows };
}

export function getNextSaturday(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const part = (type) => Number(parts.find((p) => p.type === type).value);
  const today = new Date(Date.UTC(part("year"), part("month") - 1, part("day")));
  const day = today.getUTCDay();
  const diff = (6 - day + 7) % 7 || 7;
  const saturday = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + diff));
  return `${saturday.getUTCFullYear()}-${String(saturday.getUTCMonth() + 1).padStart(2, "0")}-${String(saturday.getUTCDate()).padStart(2, "0")}+00:00:00`;
}

export function getStatusWeekSaturday() {
  const now = new Date();
  // thursday and friday show the coming week
  if ([4, 5].includes(now.getUTCDay())) return getNextSaturday();
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const back = (d.getUTCDay() + 1) % 7;
  d.setUTCDate(d.getUTCDate() - back);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}+00:00:00`;
}

export function getDayReserves(weekDay) {
  const out = [];
  for (const meal of weekDay?.mealTypes || []) {
    if (meal?.reserve?.selected) out.push({ mealName: meal.name, reserve: meal.reserve });
  }
  return out;
}

export function getUnconsumedStatusDays(weekDays) {
  const allowed = new Set(DAYS.map((d) => d.english));
  return (weekDays || []).filter((d) => allowed.has(d.day)).filter((day) => getDayReserves(day).some(({ reserve }) => !reserve?.consumed));
}

export function buildStatusWeekText(weekStartDate, weekDays) {
  const weekFa = formatLastCheckedProgram(weekStartDate);
  const unconsumed = getUnconsumedStatusDays(weekDays);
  const dayNames = unconsumed.map((d) => d.dayTranslated || d.day).filter(Boolean);

  if (!dayNames.length) {
    return `<tg-emoji emoji-id="5431897022456145283">📆</tg-emoji> <b>وضعیت رزروهای هفته</b>

شروع هفته: <b>${weekFa}</b>

روز مصرف‌نشده‌ای برای این هفته وجود ندارد.`;
  }

  return `<tg-emoji emoji-id="5431897022456145283">📆</tg-emoji> <b>وضعیت رزروهای هفته</b>

شروع هفته: <b>${weekFa}</b>
روزهای مصرف‌نشده: <b>${dayNames.join("، ")}</b>

یک روز را انتخاب کنید <tg-emoji emoji-id="5470177992950946662">👇</tg-emoji>`;
}

export function buildStatusDaysKeyboard(weekDays) {
  const rows = getUnconsumedStatusDays(weekDays).map((day) => [
    {
      text: day.dayTranslated || day.day,
      icon_custom_emoji_id: "5774022692642492953",
      callback_data: `STATUS_DAY:${day.date}`,
    },
  ]);
  rows.push([{ text: "بازگشت", callback_data: "BACK", icon_custom_emoji_id: "6039539366177541657" }]);
  return { inline_keyboard: rows };
}

export function buildStatusDayText(weekDay) {
  const reserves = getDayReserves(weekDay);
  const dateFa = weekDay?.dateJStr || formatLastCheckedProgram(weekDay?.date);
  const dayTitle = weekDay?.dayTranslated || "";

  if (!reserves.length) {
    return `<tg-emoji emoji-id="5879813604068298387">⭕️</tg-emoji> <b>${dayTitle}</b> · <code>${dateFa}</code>

برای این روز رزروی ثبت نشده است.`;
  }

  const blocks = reserves.map(({ mealName, reserve }) => {
    const foodName =
      String(reserve.foodNames || "")
        .replace(/\|$/g, "")
        .trim() || "-";
    const beside = String(reserve.besideFoodNames || "")
      .replace(/\|$/g, "")
      .trim();
    const price = Number(reserve.price);
    const priceLabel = Number.isFinite(price) ? `${Math.round(price / 10).toLocaleString("en-US")} تومان` : "-";
    const consumed = reserve.consumed ? "مصرف شده" : "مصرف نشده";
    return `<tg-emoji emoji-id="5359678839591018693">🍽</tg-emoji> <b>${mealName || "وعده"}</b>
• غذا: <b>${foodName}</b>${beside ? `\n• غذای همراه: ${beside}` : ""}
• سلف: <b>${reserve.selfName || "-"}</b>
• قیمت: <b>${priceLabel}</b>
• وضعیت: <b>${consumed}</b>`;
  });

  return `<tg-emoji emoji-id="5431897022456145283">📆</tg-emoji> <b>${dayTitle}</b> · <code>${dateFa}</code>

${blocks.join("\n\n")}`;
}

export function statusDayBackKeyboard() {
  return {
    inline_keyboard: [[{ text: "بازگشت به روزها", callback_data: "MENU_STATUS", icon_custom_emoji_id: "6039539366177541657" }], [{ text: "منوی اصلی", callback_data: "BACK", icon_custom_emoji_id: "6042137469204303531" }]],
  };
}

export function flattenWeekPrograms(apiData) {
  const list = apiData?.payload?.selfWeekPrograms;
  if (!Array.isArray(list)) return [];
  return list.flat().filter(Boolean);
}

export function isSelfOpenedInPanel(apiData) {
  return flattenWeekPrograms(apiData).some((p) => p?.hideInPanel === false);
}

export function getVisibleDaySet(apiData) {
  return new Set(
    flattenWeekPrograms(apiData)
      .filter((p) => p?.hideInPanel === false && p?.dayTranslated)
      .map((p) => p.dayTranslated),
  );
}

const ALLOWED_WAIT_SELF_IDS = new Set(SAMAD_SELVES.map((s) => s.id));

export function normalizeWaitSelves(value) {
  let arr = value;
  if (typeof arr === "string") {
    try {
      arr = JSON.parse(arr);
    } catch {
      arr = [];
    }
  }
  if (!Array.isArray(arr)) arr = [];
  const ids = [...new Set(arr.map((n) => Number(n)).filter((n) => ALLOWED_WAIT_SELF_IDS.has(n)))];
  return ids.length ? ids : [1];
}

export async function areSelvesReady(token, weekStartDate, selfIds, dayEnglishes = []) {
  const ids = [...new Set((selfIds || []).map(Number).filter((n) => Number.isFinite(n)))];
  const days = [...new Set((dayEnglishes || []).map(String).filter(Boolean))];
  if (!ids.length || !days.length) return false;

  let common = null;
  for (const selfId of ids) {
    const res = await getSelfWeekPrograms(token, weekStartDate, selfId);
    if (res?.status !== 200) return false;
    const visible = getVisibleDaySet(res.data);
    const open = new Set(days.filter((day) => visible.has(day)));
    if (!open.size) return false;
    common = common === null ? open : new Set([...common].filter((day) => open.has(day)));
    if (!common.size) return false;
  }
  return true;
}

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export function buildAccountKeyboard() {
  return {
    inline_keyboard: [
      [{ text: "اطلاعات کاربری", callback_data: "ACCOUNT_INFO", icon_custom_emoji_id: "6035084557378654059" }],
      [{ text: "ویرایش اطلاعات ورود", callback_data: "ACCOUNT_EDIT_LOGIN", icon_custom_emoji_id: "6039614175917903752" }],
      [{ text: "خروج از حساب کاربری", callback_data: "ACCOUNT_LOGOUT", icon_custom_emoji_id: "6032608126480421344" }],
      [{ text: "بازگشت", callback_data: "BACK", icon_custom_emoji_id: "6039539366177541657" }],
    ],
  };
}

function parseGregorianYmd(value) {
  if (!value) return null;
  const str = typeof value === "string" ? value : "";
  const fromStr = str.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (fromStr) return { y: Number(fromStr[1]), m: Number(fromStr[2]), d: Number(fromStr[3]) };

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return { y: value.getFullYear(), m: value.getMonth() + 1, d: value.getDate() };
  }

  return null;
}

export function formatLastCheckedProgram(value) {
  if (!value) return "هنوز بررسی نشده";
  const ymd = parseGregorianYmd(value);
  if (!ymd) return String(value).slice(0, 10);

  const { jy, jm, jd } = jalaali.toJalaali(ymd.y, ymd.m, ymd.d);
  return `${jy}/${String(jm).padStart(2, "0")}/${String(jd).padStart(2, "0")}`;
}

export function buildSettingsText(user) {
  const autoOn = Number(user?.auto_reserve) === 1;
  const forceOn = Number(user?.force_reserve) === 1;
  const lastChecked = formatLastCheckedProgram(user?.last_checked_program);
  const waitSelves = normalizeWaitSelves(user?.wait_selves);
  const waitLines = SAMAD_SELVES.filter((s) => waitSelves.includes(s.id))
    .map((s) => `• ${s.title}`)
    .join("\n");

  return `<tg-emoji emoji-id="5818705028424141605">⚙️</tg-emoji> <b>تنظیمات رزرو</b>

<tg-emoji emoji-id="5850693253355017860">#️⃣</tg-emoji> رزرو خودکار: <b>${autoOn ? `روشن <tg-emoji emoji-id="5774022692642492953">✅</tg-emoji>` : `خاموش <tg-emoji emoji-id="5774077015388852135">❌</tg-emoji>`}</b>
<tg-emoji emoji-id="5850693253355017860">#️⃣</tg-emoji> رزرو اجباری غذای روز: <b>${forceOn ? `روشن <tg-emoji emoji-id="5774022692642492953">✅</tg-emoji>` : `خاموش <tg-emoji emoji-id="5774077015388852135">❌</tg-emoji>`}</b>
<tg-emoji emoji-id="5850693253355017860">#️⃣</tg-emoji> آخرین هفته بررسی‌شده: <code>${lastChecked}</code>

<tg-emoji emoji-id="5431897022456145283">📅</tg-emoji> <b>شروع رزرو پس از آماده‌شدن:</b>
${waitLines || "• سلف مرکزی / کاله"}

<tg-emoji emoji-id="5314346928660554905">⚠️</tg-emoji> رزرو فقط وقتی شروع می‌شود که همهٔ سلف‌های انتخابی در سامانه نمایش داده شده باشند. اگر سلفی آن هفته برنامه نداشته باشد، رزرو عقب می‌افتد.

<tg-emoji emoji-id="5314346928660554905">⚠️</tg-emoji> اگر رزرو اجباری روشن باشد و هیچ‌کدام از اولویت‌های شما در منوی آن روز نباشد (یا همه پر شده باشند)، ربات از بقیه غذاهای همان روز امتحان می‌کند تا یکی موفق شود.

روی دکمه‌ها بزنید تا وضعیت را تغییر دهید <tg-emoji emoji-id="5470177992950946662">👇</tg-emoji>`;
}

export function buildSettingsKeyboard(user) {
  const autoOn = Number(user?.auto_reserve) === 1;
  const forceOn = Number(user?.force_reserve) === 1;
  const waitSelves = normalizeWaitSelves(user?.wait_selves);

  const selfButtons = SAMAD_SELVES.map((self) => {
    const on = waitSelves.includes(self.id);
    const btn = {
      text: self.title,
      callback_data: `SETTINGS_TOGGLE_SELF:${self.id}`,
      icon_custom_emoji_id: on ? "5774022692642492953" : "5774077015388852135",
    };
    if (on) btn.style = "success";
    return btn;
  });

  const selfRows = [];
  for (let i = 0; i < selfButtons.length; i += 2) {
    selfRows.push(selfButtons.slice(i, i + 2));
  }

  return {
    inline_keyboard: [
      [
        {
          text: `رزرو خودکار: ${autoOn ? "روشن" : "خاموش"}`,
          callback_data: "SETTINGS_TOGGLE_AUTO",
          icon_custom_emoji_id: `${autoOn ? "5774022692642492953" : "5774077015388852135"}`,
        },
      ],
      [
        {
          text: `رزرو اجباری غذای روز: ${forceOn ? "روشن" : "خاموش"}`,
          callback_data: "SETTINGS_TOGGLE_FORCE",
          icon_custom_emoji_id: `${forceOn ? "5774022692642492953" : "5774077015388852135"}`,
        },
      ],
      [
        {
          text: "شروع رزرو پس از آماده‌شدن",
          callback_data: "SETTINGS_SELVES_INFO",
          icon_custom_emoji_id: "5431897022456145283",
          style: "primary",
        },
      ],
      ...selfRows,
      [{ text: "بازگشت", callback_data: "BACK", icon_custom_emoji_id: "6039539366177541657" }],
    ],
  };
}

export async function getSamadAccessToken(pool, bot) {
  const cached = await getAdminAccessToken(pool);
  if (cached) {
    const profile = await fetchUserProfile(cached).catch(() => null);
    if (profile?.payload && !isInvalidToken(profile)) return cached;
  }

  try {
    // null means never set, empty means the admin was already asked to log in
    const refreshToken = await getAdminRefreshToken(pool);
    const login = refreshToken ? await refreshSession(refreshToken) : null;
    if (login?.access_token) {
      await setAdminAccessToken(pool, login.access_token);
      if (login.refresh_token) await setAdminRefreshToken(pool, login.refresh_token);
      return login.access_token;
    }
    console.error("[ADMIN] token renew failed", refreshToken === "" ? "waiting for admin login" : login);
    if (refreshToken !== "" && bot) {
      if (!config.ADMIN_ID) {
        console.error("[ADMIN] ADMIN_ID is not set, cannot ask admin to log in");
      } else {
        const sent = await bot
          .sendMessage(config.ADMIN_ID, ADMIN_EXPIRED_MSG, { reply_markup: adminLoginKeyboard(), parse_mode: "HTML" })
          .then(() => true)
          .catch((e) => console.error("[ADMIN] notify failed", e?.message || e));
        if (sent) await setAdminRefreshToken(pool, "");
      }
    }
  } catch (e) {
    console.error("[ADMIN] token renew unavailable", e?.message || e);
  }
  return null;
}

const ADMIN_EXPIRED_MSG = `<tg-emoji emoji-id="5881702736843511327">⚠️</tg-emoji> توکن ادمین سماد منقضی شده و منوی کانال و رزرو خودکار متوقف شده‌اند.

برای ورود مجدد با اکانت ادمین، دکمه زیر را بزنید.`;

export function adminLoginKeyboard() {
  return {
    inline_keyboard: [[{ text: "ورود مجدد ادمین", callback_data: "ADMIN_LOGIN", icon_custom_emoji_id: "5778570255555105942" }]],
  };
}

export async function sendLoginCaptcha(bot, fromId, state, note = "") {
  const nonce = crypto.randomUUID();
  const captcha = await fetchCaptcha(nonce).catch((e) => console.error("[LOGIN] captcha unavailable", e?.message || e));
  if (!captcha?.image || !captcha?.validation) {
    await bot.sendMessage(fromId, `<tg-emoji emoji-id="5879813604068298387">⭕️</tg-emoji> سماد موقتا در دسترس نیست، بعدا دوباره تلاش کنید.`, {
      reply_markup: backKeyboard(),
      parse_mode: "HTML",
    });
    return false;
  }

  state.data.captcha = { nonce, validation: captcha.validation };
  await bot.sendPhoto(
    fromId,
    Buffer.from(captcha.image, "base64"),
    {
      caption: `${note ? `<tg-emoji emoji-id="5879813604068298387">⭕️</tg-emoji> ${note}\n\n` : ""}<tg-emoji emoji-id="5472308992514464048">🔐</tg-emoji> کد امنیتی داخل تصویر رو وارد کن:`,
      reply_markup: backKeyboard(),
      parse_mode: "HTML",
    },
    { filename: "captcha.png", contentType: "image/png" },
  );
  return true;
}

export const SESSION_EXPIRED_MSG = `<tg-emoji emoji-id="5881702736843511327">⚠️</tg-emoji> <b>نیاز به ورود مجدد به سماد</b>

با توجه به سیاست‌های جدید سماد، ورود به سامانه از این پس نیاز به وارد کردن کد امنیتی (کپچا) دارد و ربات دیگر نمی‌تواند به‌صورت خودکار با رمز شما وارد شود.

نشست فعلی شما منقضی شده و تا زمان ورود مجدد، <b>رزرو خودکار برای شما انجام نمی‌شود</b>.

<tg-emoji emoji-id="5469735272017043817">👈</tg-emoji> لطفا با دکمه زیر یک بار دوباره وارد شوید و کد امنیتی را وارد کنید. تنظیمات رزرو و اولویت‌های غذای شما حفظ شده‌اند.`;

// renews the user's access token with the refresh token, logs the user out if it is expired
export async function renewSession(pool, user, bot) {
  let data = null;
  if (user?.refresh_token) {
    try {
      data = await refreshSession(user.refresh_token);
    } catch (e) {
      console.error(`[SESSION] samad unavailable user=${user.id}`, e?.message || e);
      return { ok: false, reason: "unavailable" };
    }
  }

  if (data?.access_token) {
    const session = { ...data, refresh_token: data.refresh_token || user.refresh_token };
    await saveSession(pool, user.id, user.username, user.password, session);
    user.access_token = session.access_token;
    user.refresh_token = session.refresh_token;
    return { ok: true, token: session.access_token };
  }

  console.log(`[SESSION] expired user=${user.id}`, data);
  await clearSession(pool, user.id);
  if (bot) {
    await bot.sendMessage(user.id, SESSION_EXPIRED_MSG, { reply_markup: buildHomeKeyboard(false), parse_mode: "HTML" }).catch(() => {});
  }
  return { ok: false, reason: "expired" };
}
export function normalizeArray(value) {
  if (!value) return [];

  if (Array.isArray(value)) return value;

  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  return [];
}

export const PRIORITY_USERS = new Set([
  7672690394, 6789081090, 6380541321, 1294142200, 5172295118, 5611274321, 1794801892, 1129506561, 1144899446, 358114222, 6305899449, 1485455710, 661009969, 5422717034, 6717838393, 6113802539, 5401358599, 6493718498, 985677026, 5340478475, 1455558347, 1215651154, 8392658456,
  480225342, 1654053942, 7727591453, 7349894496, 6189662758, 618138833, 6129638645, 1985088412, 1360720393, 5393868617, 8231438658, 6350935813, 131618119, 1568641824, 8492180012, 7625892764, 5281617910, 6002878395, 5355895101, 720230451, 1831745322, 693464604, 6010801514,
  133999589, 1135773302, 1352697614, 5812623701, 448962281, 6641925712, 5788498184, 8093812189, 8499373497, 8459136776, 5128363658, 6231855439, 2136432772, 1100549924, 1811359942, 6868358536, 7567203821, 795414349, 7746902094, 1538217406, 7114718929, 7323402979, 5173727398,
  1346156292, 8309702087, 259904400, 1048856416, 1194580861, 683051084, 983426239, 6373851854, 2023069977, 508420637, 8147624583, 6766578299, 388376574, 1159440893, 1854079031, 8363319822, 1244350963, 8295420922, 1900006068, 2052969623, 1656070656, 7397732285, 1116515983,
  1529189498, 7487853442, 8127014786, 916036110, 8078529142, 6013807799, 6230723601, 709712212, 1145070412, 1936676861, 5754965025, 853618586, 5597397249, 387394348, 7289615356, 5352101828, 8425111960, 1698986835, 5916706222, 6613933863, 8116386345, 8007533740, 8152950546,
  72986574, 8305778555, 404623651, 274989966, 5220686671, 6964074021, 1069129572, 379075872, 1283173649, 851269421, 1585743540, 6215875760, 1856962525, 311474197, 1489335100, 1149150675, 1035537594, 1099766840, 5883998073, 887889261, 2020081564, 7959160092, 1497579437,
  1932202740, 1235496823, 343748856, 661659142, 1880349583, 5272970943, 2041637341, 5766849973, 1184861381, 5292504324, 5489299851, 903556263, 8225978255, 5829291278, 8128307442, 5358679218, 1118244666, 1145266637,
  70945453, 729031829, 531984725, 947501745, 2127458660, 1826212579, 1386876241, 6232081781, 1125223079, 8098389395,
  1341922624, 225626486, 1325118154, 929668822, 6104337159, 527965287, 111341960, 5282451438, 8250118804, 7793777245,
  9000540603, 5952757133, 1300265486, 944391061, 7815719391, 5830719694, 105325154, 6637955535, 1830666749, 2096777078,
  5857561715, 1330439192, 5250371076, 8906606999, 8032237779, 5575807392, 5555909724, 5565615235, 1045350089, 861547821,
  1098219896, 279660224, 1760872440, 1025671680, 7369857628, 8331832778, 826144691, 680085194, 809128482, 5959135251,
  2026872584, 623849282, 5585695945, 120783108, 1725163904, 1421766618, 5814543815, 1358913002, 8138724133, 5407475855,
  5127585136, 1912101528, 1979818909, 572888268, 1336653817, 6405541519, 207011340, 8098140941, 1363142292, 5546207225,
]);

export function isPriorityUser(userId) {
  return PRIORITY_USERS.has(Number(userId));
}

export function buildWelcomeMessage(isPriority) {
  const priorityBlock = isPriority
    ? `<hr/>
<h3><tg-emoji emoji-id="5843553939672274145">⚡️</tg-emoji> اولویت ویژه رزرو</h3>
<aside><b><mark>اکانت شما جزو اولویت‌های ویژه ثبت شده و درخواست رزرو غذای شما پیش از کاربران عادی بررسی می‌شود.</mark></b></aside>`
    : "";

  return `<h2>سلام</h2>
<p>به ربات رزرو خودکار غذای سامانه سماد (ویژه دانشجویان دانشگاه صنعتی شریف) خوش آمدید</p>
<p>این ربات امکان رزرو خودکار غذای سلف را مطابق با ترجیحات شما فراهم می‌کند.</p>
<p><tg-emoji emoji-id="5427009714745517609">✅</tg-emoji> سلف‌های پشتیبانی‌شده: سلف مرکزی، کاله، یونی‌فود، کلانا، فست‌فود شریف، کلین‌فود، کاله پردیس مرکزی بیرون‌بر، کاله پردیس شمالی بیرون‌بر و رستوران آزاد (سالن لاله).</p>
<p><tg-emoji emoji-id="5226512880362332956">📖</tg-emoji> <b>مراحل فعال‌سازی رزرو خودکار:</b></p>
<ul>
<li>انتخاب حداقل یک غذا</li>
<li>انتخاب حداقل یک روز از هفته</li>
</ul>
<p><tg-emoji emoji-id="5213181173026533794">⚠️</tg-emoji> <b>پیش‌نیاز استفاده:</b></p>
<ul>
<li>داشتن اعتبار کافی در سامانه سماد</li>
</ul>
<p>توجه: تنظیمات فقط یک‌بار انجام می‌شود و در صورت نیاز، در هر زمان قابل تغییر است.</p>
<p><tg-emoji emoji-id="5242628160297641831">🔔</tg-emoji> ربات نتیجه هر تلاش برای رزرو (موفق یا ناموفق) را به‌صورت پیام به شما اطلاع می‌دهد.</p>
<p><tg-emoji emoji-id="5434144690511290129">📢</tg-emoji> برای اطلاع‌رسانی از آغاز رزرو غذا، عضو کانال زیر شوید:<br/>@Sharifsamad</p>
${priorityBlock}
<footer>لطفا برای ادامه، یکی از گزینه‌های زیر را انتخاب نمایید <tg-emoji emoji-id="5470177992950946662">👇</tg-emoji></footer>`;
}

export function sendRichMessage(bot, chatId, html, options = {}) {
  const form = {
    chat_id: chatId,
    rich_message: JSON.stringify({
      html,
      is_rtl: true,
      skip_entity_detection: false,
    }),
    ...options,
  };
  if (form.reply_markup && typeof form.reply_markup !== "string") {
    form.reply_markup = JSON.stringify(form.reply_markup);
  }
  return bot._request("sendRichMessage", { form });
}

export function editRichMessage(bot, chatId, messageId, html, options = {}) {
  const form = {
    chat_id: chatId,
    message_id: messageId,
    rich_message: JSON.stringify({
      html,
      is_rtl: true,
      skip_entity_detection: false,
    }),
    ...options,
  };
  if (form.reply_markup && typeof form.reply_markup !== "string") {
    form.reply_markup = JSON.stringify(form.reply_markup);
  }
  return bot._request("editMessageText", { form });
}

function escapeRichHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function fetchAllSelvesWeekPrograms(token, weekStartDate) {
  const bySelf = {};
  for (const self of SAMAD_SELVES) {
    try {
      const res = await getSelfWeekPrograms(token, weekStartDate, self.id);
      bySelf[self.id] = flattenWeekPrograms(res?.data);
    } catch {
      bySelf[self.id] = [];
    }
  }
  return bySelf;
}

export function getSelvesWithProgram(bySelf) {
  return SAMAD_SELVES.filter((s) => (bySelf?.[s.id] || []).length > 0);
}

export function isWeekFullyOpen(bySelf) {
  return SAMAD_SELVES.every((s) => (bySelf?.[s.id] || []).length > 0 && bySelf[s.id].every((p) => p?.hideInPanel === false));
}

export function buildWeekMenuFingerprint(bySelf) {
  return SAMAD_SELVES.map((s) => {
    const list = bySelf?.[s.id] || [];
    if (!list.length) return null;
    const open = list.filter((p) => p?.hideInPanel === false).length;
    return `${s.id}:${list.length}:${open}`;
  })
    .filter(Boolean)
    .join("|");
}

export function buildWeekMenuRichMessage(weekStartDate, bySelf) {
  const weekFa = formatLastCheckedProgram(weekStartDate);
  const weekEn = String(weekStartDate).slice(0, 10);
  const all = Object.values(bySelf || {}).flat();
  const hasAny = all.length > 0;
  const allHidden = hasAny && all.every((p) => p?.hideInPanel !== false);
  const anyHidden = hasAny && all.some((p) => p?.hideInPanel !== false);
  const withProgram = getSelvesWithProgram(bySelf);
  const weekComplete = SAMAD_SELVES.length > 0 && SAMAD_SELVES.every((s) => (bySelf?.[s.id] || []).some((p) => p?.hideInPanel === false));

  const statusLine = !hasAny
    ? `<aside><b>برای این هفته برنامه‌ای پیدا نشد.</b></aside>`
    : weekComplete
      ? `<aside><b>قابل رزرو از طریق سماد</b></aside>`
      : allHidden
        ? `<aside><b>درحال حاضر در سماد قابل رزرو نمی‌باشد</b></aside>`
        : anyHidden || withProgram.length < SAMAD_SELVES.length
          ? `<aside><b>درحال حاضر برخی از سلف‌ها در سماد قابل رزرو نمی‌باشد</b></aside>`
          : `<aside><b>قابل رزرو از طریق سماد</b></aside>`;

  const updateAside = weekComplete ? "" : `<aside><b>این لیست به محض به‌روزرسانی سایر سلف‌ها، خودکار به‌روز می‌شود.</b></aside>`;

  const dayBlocks = DAYS.map((day) => {
    const rows = [];
    for (const self of SAMAD_SELVES) {
      const items = (bySelf[self.id] || []).filter((p) => p?.dayTranslated === day.english && p?.foodName);
      if (!items.length) {
        rows.push(`<tr><td>-</td><td><i>فعلا بدون برنامه غذایی</i></td><td>${escapeRichHtml(self.title)}</td></tr>`);
        continue;
      }
      for (const p of items) {
        const price = Number(p.price);
        const priceLabel = Number.isFinite(price) ? `${Math.round(price / 10).toLocaleString("en-US")} تومان` : "-";
        rows.push(`<tr><td align="left">${escapeRichHtml(priceLabel)}</td><td>${escapeRichHtml(p.foodName)}</td><td>${escapeRichHtml(self.title)}</td></tr>`);
      }
    }
    return `<h3><tg-emoji emoji-id="5431897022456145283">📅</tg-emoji> ${day.title}</h3>
<table bordered striped>
<tr><th align="left">قیمت</th><th>غذا</th><th>سلف</th></tr>
${rows.join("\n")}
</table>`;
  }).join("\n");

  return `<h2><tg-emoji emoji-id="5359678839591018693">🍽</tg-emoji> منوی هفته سماد</h2>
<p>شروع هفته: <b>${escapeRichHtml(weekFa)}</b> · <code>${escapeRichHtml(weekEn)}</code></p>
<p>سلف‌های دارای برنامه: <b>${withProgram.length}</b> از ${SAMAD_SELVES.length}</p>
${statusLine}
${updateAside}
<hr/>
${dayBlocks}
<hr/>
<p><b>برنامه غذایی هفته جدید مشخص شد.</b></p>
<p><b>به محض باز شدن رزرو در سماد، در کانال اطلاع‌رسانی می‌شود.</b></p>
<p><b>امکان رزرو خودکار با ربات:</b><br/>@samadSharifBot</p>
`;
}

export function verifyTelegramWebAppData(telegramInitData) {
  if (!telegramInitData) return null;
  const urlParams = new URLSearchParams(telegramInitData);
  const hash = urlParams.get("hash");
  urlParams.delete("hash");
  const params = Array.from(urlParams.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([key, val]) => `${key}=${val}`)
    .join("\n");
  const secretKey = crypto.createHmac("sha256", "WebAppData").update(config.TOKEN).digest();
  const calculatedHash = crypto.createHmac("sha256", secretKey).update(params).digest("hex");
  if (calculatedHash === hash) {
    const userDataStr = urlParams.get("user");
    if (userDataStr) {
      return JSON.parse(userDataStr);
    }
  }
  return null;
}
