import type { Locale } from "@/lib/i18n/config";
import { plural } from "@/lib/i18n/plural";

/**
 * The FAQ (/faq, and the featured questions on the landing page). Numbers
 * come from where the app itself reads them — the plans in the database,
 * the trial length, rate limits — so an answer can't drift from what the
 * app actually enforces.
 */

export interface FaqFacts {
  /** A plan's monthly AI runs: null = unlimited, undefined = not known (plans unreadable). */
  freeGenerations: number | null | undefined;
  proGenerations: number | null | undefined;
  /** Client Brand Brain profiles included in each plan (optional when plans unreadable). */
  freeClients?: number | null | undefined;
  proClients?: number | null | undefined;
  proPrice: number | null | undefined;
  trialDays: number;
  refundDays: number;
  perMinute: number;
  supportEmail: string;
  supportResponseHours: number;
}

export interface FaqEntry {
  /** Stable across languages — the landing page picks entries by it. */
  id: string;
  question: string;
  answer: string;
}

/** "20 generations a month", "unlimited generations", or the fallback when not known. */
const allowance = (value: number | null | undefined, fallback: string) =>
  value === undefined
    ? fallback
    : value === null
      ? "unlimited generations"
      : `${value} generations a month`;

const clientsEn = (value: number | null | undefined) =>
  value === undefined
    ? ""
    : value === null
      ? " and unlimited client Brand Brains"
      : ` and up to ${plural("en", value, { one: "client Brand Brain", other: "client Brand Brains" })}`;

/** The FAQ in the interface's language (lib/i18n); English by default. */
export function faq(facts: FaqFacts, locale: Locale = "en"): FaqEntry[] {
  return locale === "ru" ? faqRu(facts) : faqEn(facts);
}

function faqEn(facts: FaqFacts): FaqEntry[] {
  const pro =
    typeof facts.proPrice === "number"
      ? `Pro ($${Number(facts.proPrice)} a month)`
      : "Pro";
  return [
    {
      id: "what",
      question: "What is AI Marketing Workspace?",
      answer:
        "An AI workspace built for SMM specialists and small businesses. Set up a Brand Brain for each client, launch the 2-step Weekly Campaign Agent to build a 5- or 7-day multi-channel pack, and send a no-login approval link so clients can approve cards or request edits in one tap.",
    },
    {
      id: "brand-brain",
      question: "How does Multi-Client Brand Brain work?",
      answer:
        "Each client gets their own Brand Brain under Clients: niche, audience, voice, primary channels, forbidden words/clichés, and 2–3 real example posts (or auto-filled from their website). Switch active clients anytime from the sidebar — every campaign run follows that client's exact rules.",
    },
    {
      id: "agent",
      question: "How is the Weekly Campaign Agent different from ChatGPT?",
      answer:
        "Instead of one-off prompts, the agent runs a structured 2-step workflow. First, it reads the active client's Brand Brain plus their recent campaign topics (anti-repetition memory) to draft a full 5- or 7-day pack. Second, the Anti-AI Brand Editor removes generic AI clichés, enforces stop-words, and polishes CTAs.",
    },
    {
      id: "approval",
      question: "How does Client Approval & 1-click AI revision work?",
      answer:
        "Open any campaign and click Create Approval Link. Your client opens the mobile-friendly link without logging in, approves cards, or leaves a comment on anything they want changed. Back in your workspace, click Apply client feedback with AI to rewrite that card automatically using their comment and Brand Brain.",
    },
    {
      id: "cost",
      question: "How much does it cost?",
      answer: `The free plan gives you ${allowance(facts.freeGenerations, "a monthly allowance of generations")}${clientsEn(facts.freeClients)}. ${pro} gives you ${allowance(facts.proGenerations, "more generations")}${clientsEn(facts.proClients)}. Limits reset on the first day of each month (UTC). For agencies needing more, contact us about Enterprise. See the pricing page for details.`,
    },
    {
      id: "trial",
      question: "How does the free trial work?",
      answer: `Your first Pro subscription starts with ${facts.trialDays} days free. You enter a card at the start and are charged when the trial ends, unless you cancel before then — and then you pay nothing. One trial per person.`,
    },
    {
      id: "cancel",
      question: "How do I cancel?",
      answer:
        "Billing → Manage billing → Cancel. Your plan stays until the end of the period you paid for and isn't renewed. No emails or calls needed.",
    },
    {
      id: "refund",
      question: "Can I get a refund?",
      answer: `If you were charged by mistake, or within ${facts.refundDays} days of your first payment, write to ${facts.supportEmail} and we'll refund you, to the card you paid with.`,
    },
    {
      id: "ownership",
      question: "Who owns the campaign copy it writes?",
      answer:
        "You and your clients do — publish and adapt it however you like. AI can make mistakes, so always review cards before posting.",
    },
    {
      id: "ai",
      question: "Which AI does it use, and is my client data used to train it?",
      answer:
        "We use commercial AI provider APIs (OpenAI / Anthropic). Your campaign goals and client Brand Brain are sent strictly to generate and edit your cards, and aren't used to train AI models. Client approval links never expose your Brand Brain guardrails, forbidden words, or editor notes.",
    },
    {
      id: "blocked",
      question: "Why can't I run the agent right now?",
      answer: `Either this month's generations are used up — check Billing to see what's left, and the count resets on the first of the month (UTC) — or you ran more than ${facts.perMinute} requests in a minute; wait a moment. If the AI provider is busy, try again shortly.`,
    },
    {
      id: "delete",
      question: "How do I delete my account?",
      answer:
        "Billing → Delete account. It deletes your account, client Brand Brains, and all saved campaigns at once, and cancels any paid subscription immediately.",
    },
    {
      id: "contact",
      question: "How do I reach you?",
      answer: `Email ${facts.supportEmail} — we answer within ${facts.supportResponseHours} hours.`,
    },
  ];
}

const allowanceRu = (value: number | null | undefined, fallback: string) =>
  value === undefined
    ? fallback
    : value === null
      ? "безлимитные генерации"
      : `${plural("ru", value, { one: "генерацию", few: "генерации", many: "генераций", other: "генерации" })} в месяц`;

const clientsRu = (value: number | null | undefined) =>
  value === undefined
    ? ""
    : value === null
      ? " и безлимитные профили клиентов"
      : ` и до ${plural("ru", value, { one: "профиля клиента", few: "профилей клиентов", many: "профилей клиентов", other: "профиля клиента" })}`;

function faqRu(facts: FaqFacts): FaqEntry[] {
  const pro =
    typeof facts.proPrice === "number"
      ? `Pro ($${Number(facts.proPrice)} в месяц)`
      : "Pro";
  const days = (count: number) =>
    plural("ru", count, { one: "день", few: "дня", many: "дней", other: "дня" });
  return [
    {
      id: "what",
      question: "Что такое AI Marketing Workspace?",
      answer:
        "Рабочее пространство для SMM-специалистов и малого бизнеса. Вы настраиваете Brand Brain под каждого клиента, запускаете 2-шагового агента недельной кампании на 5 или 7 дней и отправляете клиенту ссылку на согласование без регистрации.",
    },
    {
      id: "brand-brain",
      question: "Как работает Brand Brain для нескольких клиентов?",
      answer:
        "В разделе «Клиенты» у каждого проекта свой профиль: ниша, аудитория, тон общения, площадки, стоп-слова и 2–3 примера реальных постов (можно автозаполнить по сайту). Переключайте активного клиента в меню — агент всегда опирается именно на его правила.",
    },
    {
      id: "agent",
      question: "Чем агент недельной кампании отличается от ChatGPT?",
      answer:
        "Вместо разрозненных промптов работает 2-шаговый агент. На первом шаге он читает Brand Brain клиента и прошлые темы (память анти-повторов) и собирает структурированный контент-пак на 5 или 7 дней. На втором шаге анти-ИИ редактор убирает штампы, проверяет стоп-слова и усиливает CTA.",
    },
    {
      id: "approval",
      question: "Как работает ссылка на согласование и правка ИИ в 1 клик?",
      answer:
        "Откройте кампанию и нажмите «Создать ссылку для клиента». Клиент открывает мобильный портал без входа в аккаунт, согласовывает карточки или пишет комментарий к правкам. У себя в кабинете нажмите «Применить правки клиента с ИИ» — карточка перепишется с учётом комментария и Brand Brain.",
    },
    {
      id: "cost",
      question: "Сколько это стоит?",
      answer: `Бесплатный тариф даёт ${allowanceRu(facts.freeGenerations, "ежемесячный лимит генераций")}${clientsRu(facts.freeClients)}. ${pro} даёт ${allowanceRu(facts.proGenerations, "больше генераций")}${clientsRu(facts.proClients)}. Лимиты обновляются первого числа каждого месяца (UTC). Для агентств есть тариф Enterprise — напишите нам. Подробности на странице цен.`,
    },
    {
      id: "trial",
      question: "Как работает бесплатный пробный период?",
      answer: `Первая подписка Pro начинается с ${days(facts.trialDays)} бесплатно. Карту вы указываете сразу, а списание происходит по окончании пробного периода — если отменить раньше, ничего не спишется. Один пробный период на аккаунт.`,
    },
    {
      id: "cancel",
      question: "Как отменить подписку?",
      answer:
        "«Тариф» → «Управлять оплатой» → «Отменить». Тариф действует до конца оплаченного периода и не продлевается. Писать или звонить не нужно.",
    },
    {
      id: "refund",
      question: "Можно ли вернуть деньги?",
      answer: `Если списание было по ошибке или прошло не больше ${days(facts.refundDays)} после первой оплаты, напишите на ${facts.supportEmail}, и мы вернём деньги на карту, с которой вы платили.`,
    },
    {
      id: "ownership",
      question: "Кому принадлежат тексты кампаний?",
      answer:
        "Вам и вашим клиентам — публикуйте и редактируйте их как угодно. ИИ может ошибаться, поэтому проверяйте карточки перед публикацией.",
    },
    {
      id: "ai",
      question: "Какой ИИ используется и обучают ли его на данных клиентов?",
      answer:
        "Мы используем коммерческие API ИИ-провайдеров (OpenAI / Anthropic). Цели кампаний и Brand Brain передаются только для генерации и редактуры карточек и не используются для обучения моделей. По публичной ссылке согласования клиент никогда не видит ваши стоп-слова, примеры постов и заметки ИИ-редактора.",
    },
    {
      id: "blocked",
      question: "Почему сейчас не удаётся запустить агента?",
      answer: `Либо исчерпан месячный лимит — остаток виден в разделе «Тариф», обновление происходит первого числа (UTC), — либо вы сделали больше ${plural("ru", facts.perMinute, { one: "запроса", few: "запросов", many: "запросов", other: "запроса" })} за минуту; подождите немного. Если ИИ-провайдер перегружен, попробуйте чуть позже.`,
    },
    {
      id: "delete",
      question: "Как удалить аккаунт?",
      answer:
        "«Тариф» → «Удалить аккаунт». Удаляются сразу аккаунт, все профили клиентов и кампании, а платная подписка отменяется немедленно.",
    },
    {
      id: "contact",
      question: "Как с вами связаться?",
      answer: `Напишите на ${facts.supportEmail} — ответим в течение ${plural("ru", facts.supportResponseHours, { one: "часа", few: "часов", many: "часов", other: "часа" })}.`,
    },
  ];
}
