import { plural } from "../plural";
import type { Messages } from "./en";

const generations = (count: number) =>
  plural("ru", count, {
    one: "генерация",
    few: "генерации",
    many: "генераций",
    other: "генерации",
  });

/** The interface in Russian — same keys as en.ts (checked by the type). */
export const ru: Messages = {
  language: {
    label: "Язык",
    current: "RU",
    other: "EN",
    switchTo: "Переключить на английский",
  },

  common: {
    tryAgain: "Попробовать снова",
    save: "Сохранить",
    saving: "Сохраняем…",
    saved: "Сохранено.",
    back: "Назад",
    next: "Далее",
    apply: "Применить",
    clear: "Сбросить",
    sending: "Отправляем…",
    somethingWentWrong: "Что-то пошло не так. Попробуйте ещё раз.",
    invalidInput: "Проверьте введённые данные.",
    select: "Выберите…",
    copy: "Копировать",
    copied: "Скопировано",
    copiedToast: "Скопировано в буфер обмена",
    copyFailedToast: "Не удалось скопировать — выделите текст и скопируйте вручную",
    emptyResult: "(пустой результат)",
    pro: "Pro",
    allCategories: "Все категории",
    filterByCategory: "Фильтр по категории",
    viewPlans: "Посмотреть тарифы",
    createFreeAccount: "Создать бесплатный аккаунт",
    skipToContent: "Перейти к содержимому",
    toLightTheme: "Включить светлую тему",
    toDarkTheme: "Включить тёмную тему",
  },

  nav: {
    main: "Главное меню",
    home: "Главная",
    tools: "Инструменты",
    templates: "Шаблоны",
    pricing: "Цены",
    signUp: "Регистрация",
    signUpToSave: "Зарегистрироваться",
    signIn: "Войти",
    history: "История",
    campaigns: "Кампании",
    profile: "Профиль",
    dashboard: "Главная",
    companyProfile: "Профиль компании",
    billing: "Тариф и оплата",
    signOut: "Выйти",
    signingOut: "Выходим…",
    shortBrand: "AI Marketing",
  },

  footer: {
    feedback: "Написать отзыв",
    faq: "Вопросы",
    changelog: "Что нового",
    contact: "Связаться",
    privacy: "Конфиденциальность",
    terms: "Условия",
  },

  landing: {
    hiThere: "Здравствуйте",
    welcomeBack: "С возвращением",
    title: "Что будем писать сегодня?",
    lead: "Реклама, письма и посты для вашего бизнеса — заполните пару полей, без промптов.",
    searchLabel: "Поиск шаблонов",
    searchPlaceholder: "например, Instagram, рассылка…",
    search: "Искать",
    freeLine: (count: number) =>
      `${plural("ru", count, { one: "бесплатная генерация", few: "бесплатные генерации", many: "бесплатных генераций", other: "бесплатной генерации" })} · без регистрации`,
    toDashboard: "Перейти в кабинет →",
    tools: "Инструменты",
    seeAll: "Все",
    templates: "Начните с шаблона",
    allTemplates: (count: number) => `Все ${count}`,
    keepTitle: "Сохраняйте результаты",
    keepText: "История и профиль компании — бесплатно.",
    plans: "Тарифы",
    compare: "Сравнить",
    free: "Бесплатно",
    freeAllowance: (count: number | null | undefined) =>
      typeof count === "number"
        ? `${generations(count)} в месяц`
        : "Бесплатные генерации каждый месяц",
    perMonth: "/мес",
    proLine: (count: number | null | undefined, trialDays: number) =>
      `${typeof count === "number" ? `${count} в месяц` : "Больше генераций"} · все шаблоны · ${plural("ru", trialDays, { one: "день", few: "дня", many: "дней", other: "дня" })} бесплатно`,
    questions: "Вопросы",
    all: "Все",
    tiles: {
      Ads: { label: "Реклама", hint: "Facebook, Instagram, Google…" },
      Email: { label: "Письма", hint: "Рассылки и продажи" },
      Social: { label: "Посты", hint: "LinkedIn, X, подписи" },
      Content: { label: "Статьи", hint: "Блог, SEO, сценарии" },
    },
  },

  tools: {
    title: "Инструменты",
    searchPlaceholder: "Поиск инструментов…",
    searchLabel: "Поиск инструментов",
    none: "Инструментов пока нет — загляните позже.",
    noMatches: "Ничего не нашлось по вашему запросу или фильтру.",
    loadError: "Не удалось загрузить инструменты. Попробуйте чуть позже.",
    loading: "Загружаем инструменты…",
    unavailable: "Этот инструмент недоступен.",
    template: (name: string) => `Шаблон: ${name}`,
    left: (remaining: number, limit: number | null) =>
      `Осталось ${remaining} из ${limit} генераций в этом месяце.`,
    seePlans: "Тарифы",
  },

  runner: {
    required: "Это поле обязательно.",
    sessionExpired: "Сессия истекла — войдите снова.",
    network: "Ошибка сети. Проверьте подключение и попробуйте ещё раз.",
    signInAgain: "Войти снова",
    seePlansAndLimits: "Тарифы и лимиты",
    viewPlans: "Посмотреть тарифы",
    createAccountToContinue: "Создайте бесплатный аккаунт, чтобы продолжить",
    noInputs: "У этого инструмента нет настроек — просто нажмите «Создать».",
    generating: "Создаём…",
    generateWith: (tool: string) => `Создать: ${tool}`,
    // "до" takes the genitive: до 1 бесплатной генерации, до 3 бесплатных генераций.
    guestHintBefore: (count: number) =>
      `Гостевой режим — до ${plural("ru", count, { one: "бесплатной генерации", few: "бесплатных генераций", many: "бесплатных генераций", other: "бесплатной генерации" })}, без регистрации.`,
    guestHintLink: "Создайте бесплатный аккаунт,",
    guestHintAfter: "чтобы сохранять результаты и получить больше генераций.",
    limitTitle: "Бесплатные генерации закончились",
    limitMessage:
      "В гостевом режиме есть несколько генераций, чтобы попробовать. Бесплатный аккаунт даёт ежемесячный лимит, историю и профиль компании, под который подстраивается каждый результат.",
    resultLabel: "Результат",
    placeholder: "Здесь появится результат.",
    result: "Результат",
    regenerate: "Ещё вариант",
    notSaved: "Этот результат не сохранился в истории — скопируйте его, если он нужен.",
    guestLeft: (count: number) => `Осталось бесплатных генераций: ${count}.`,
    periodLeft: (count: number) => `Осталось генераций в этом периоде: ${count}.`,
    keepBefore: "Хотите сохранить?",
    keepLink: "Зарегистрируйтесь бесплатно,",
    keepAfter:
      "и результат попадёт в историю — всё созданное в гостевом режиме сохранится.",
    unsupportedField: (type: string, label: string) =>
      `Неподдерживаемый тип поля «${type}» у «${label}».`,
    authRequiredTitle: "Создайте бесплатный аккаунт для генерации",
    authRequiredDescription:
      "Зарегистрируйтесь бесплатно, чтобы запускать инструмент, сохранять историю и настроить профиль компании.",
    authRequiredSignUp: "Создать аккаунт",
    authRequiredSignIn: "Войти",
  },

  guestDraft: {
    yourBusiness: (name: string) => `Ваш бизнес: ${name}`,
    tellUs: "Расскажите о своём бизнесе (необязательно)",
    explainer:
      "Результаты подстроятся под ваш бизнес. Данные хранятся на этом устройстве, а после регистрации станут профилем компании.",
    name: "Название бизнеса",
    niche: "Ниша / отрасль",
    audience: "Целевая аудитория",
    tone: "Тон общения",
    toneHelp: "например, дружелюбный, деловой, смелый.",
    fullProfileBefore: "Нужен полный профиль — преимущества, сайт и не только?",
    savedNotice: "Сохранено — следующие результаты это учтут.",
    localOnly: "Сохранено на устройстве, но сервер недоступен — попробуйте чуть позже.",
  },

  signUpPrompt: {
    carriesOver: "Это бесплатно, и всё, что вы уже создали, перейдёт в ваш аккаунт.",
    haveAccount: "У меня уже есть аккаунт",
    notNow: "Не сейчас",
  },

  templates: {
    title: "Шаблоны",
    searchPlaceholder: "Поиск шаблонов…",
    searchLabel: "Поиск шаблонов",
    none: "Шаблонов пока нет — загляните позже.",
    noMatches: "Ничего не нашлось по вашему запросу или фильтру.",
    loadError: "Не удалось загрузить шаблоны. Попробуйте чуть позже.",
    loading: "Загружаем шаблоны…",
    proTemplate: "Шаблон Pro",
    premiumNotice: (name: string) =>
      `«${name}» входит в библиотеку шаблонов тарифа Pro. В вашем тарифе есть стандартный шаблон этого инструмента.`,
    useStandard: "Открыть стандартный шаблон",
  },

  pricing: {
    title: "Цены",
    lead: (trialDays: number) =>
      `Начните бесплатно. Когда понадобится больше — Pro начинается с бесплатного пробного периода на ${plural("ru", trialDays, { one: "день", few: "дня", many: "дней", other: "дня" })}, отменить можно в любой момент в разделе «Тариф и оплата».`,
    footnote:
      "Цены указаны в долларах США без налога — он добавляется при оплате в зависимости от страны. Платежи обрабатывает Stripe.",
  },

  plans: {
    names: { free: "Бесплатный", pro: "Pro", enterprise: "Корпоративный" },
    current: "Ваш тариф",
    customPricing: "Цена по запросу",
    free: "Бесплатно",
    perMonth: (price: number) => `$${price} в месяц`,
    unlimited: "Без ограничений",
    generationsPerMonth: (count: number) => `${generations(count)} в месяц`,
    everyTool: "Все инструменты",
    tools: (count: number) =>
      plural("ru", count, {
        one: "инструмент",
        few: "инструмента",
        many: "инструментов",
        other: "инструмента",
      }),
    fullLibrary: "Вся библиотека шаблонов, включая Pro",
    standardLibrary: "Стандартные шаблоны",
    manageBilling: "Управлять оплатой",
    yourPlan: "Ваш тариф",
    contactUs: "Связаться с нами",
    comingSoonTitle: "Онлайн-оплата пока недоступна",
    comingSoon: "Перейти — скоро",
    startFree: "Начать бесплатно",
    startTrial: (days: number) =>
      `Попробовать ${plural("ru", days, { one: "день", few: "дня", many: "дней", other: "дня" })} бесплатно`,
    upgradeTo: (name: string) => `Перейти на ${name}`,
  },

  usage: {
    plan: (name: string) => `Тариф: ${name}`,
    used: "Использовано",
    limit: "Лимит",
    remaining: "Осталось",
    unlimited: "Без ограничений",
  },

  faq: {
    title: "Частые вопросы",
    notAnswered: "Не нашли ответ? Напишите на",
    answerWithin: (hours: number) =>
      `— ответим в течение ${plural("ru", hours, { one: "часа", few: "часов", many: "часов", other: "часа" })}.`,
  },

  changelog: {
    title: "Что нового",
    lead: "Изменения, сначала новые.",
    soon: "Скоро запуск",
    englishOnly: "Список изменений ведётся на английском.",
  },

  legal: {
    englishOnly:
      "Этот документ доступен только на английском — юридически действует английский текст.",
  },

  auth: {
    email: "Email",
    password: "Пароль",
    signInTitle: "Вход",
    signingIn: "Входим…",
    forgot: "Забыли пароль?",
    noAccount: "Ещё нет аккаунта?",
    createOne: "Создать",
    badConfirmation:
      "Ссылка подтверждения недействительна или устарела. Войдите или зарегистрируйтесь заново, чтобы получить новую.",
    registerTitle: "Создайте аккаунт",
    registerLead:
      "Всё, что вы уже создали, сохранится — при регистрации ничего не теряется.",
    passwordMin: "Пароль (минимум 8 символов)",
    creating: "Создаём аккаунт…",
    create: "Создать аккаунт",
    haveAccount: "Уже есть аккаунт?",
    checkEmailTitle: "Проверьте почту",
    checkEmailText:
      "Мы отправили ссылку для подтверждения. Откройте её, чтобы закончить регистрацию, — ваши генерации перейдут в аккаунт автоматически.",
    resetTitle: "Сброс пароля",
    resetSent:
      "Проверьте почту. Если аккаунт с этим адресом существует, мы отправили ссылку для нового пароля.",
    badReset:
      "Ссылка для сброса недействительна или устарела. Введите email, чтобы получить новую.",
    sendReset: "Отправить ссылку",
    backToSignIn: "Вернуться ко входу",
    newPasswordTitle: "Новый пароль",
    newPassword: "Новый пароль (минимум 8 символов)",
    updating: "Сохраняем…",
    update: "Сохранить пароль",
    enterEmailAndPassword: "Введите email и пароль.",
    enterEmail: "Введите email.",
    passwordTooShort: "Пароль должен быть не короче 8 символов.",
    tooManyAttempts:
      "Слишком много попыток. Подождите несколько минут и попробуйте снова.",
    supabase: {
      "Invalid login credentials": "Неверный email или пароль.",
      "Email not confirmed": "Email не подтверждён — откройте ссылку из письма.",
      "User already registered":
        "Этот email уже зарегистрирован. Войдите или восстановите пароль.",
      "Email rate limit exceeded":
        "Слишком много писем за короткое время. Попробуйте позже.",
      "Unable to validate email address: invalid format": "Проверьте адрес email.",
      "New password should be different from the old password.":
        "Новый пароль должен отличаться от старого.",
      "Auth session missing!": "Ссылка устарела — запросите сброс пароля ещё раз.",
      wait: "В целях безопасности повторить можно через {seconds} сек.",
    },
  },

  dashboard: {
    title: "Главная",
    loadError: "Не удалось загрузить кабинет. Попробуйте чуть позже.",
    loading: "Загружаем кабинет…",
    addProfile: "Добавьте профиль компании",
    addProfileText:
      "Каждый инструмент подстраивает результат под него — это займёт около минуты.",
    setUp: "Заполнить",
    plansLink: "Тарифы и оплата →",
    start: "Начать работу",
    browseTemplates: "Все шаблоны →",
    recent: "Последние генерации",
    viewAll: "Все →",
    nothingYet: "Пока пусто — выберите инструмент выше и создайте первый результат.",
  },

  history: {
    title: "История",
    loadError: "Не удалось загрузить историю. Попробуйте чуть позже.",
    filterByTool: "Фильтр по инструменту",
    allTools: "Все инструменты",
    favoritesOnly: "Только избранное",
    noMatches: "Нет генераций с такими фильтрами.",
    none: "Генераций пока нет — здесь появятся ваши результаты.",
    previous: "← Назад",
    next: "Далее →",
    unavailable: "Эта генерация недоступна.",
    unknownTool: "Неизвестный инструмент",
    useAgain: "Повторить с теми же данными",
    addFavorite: "Добавить в избранное",
    removeFavorite: "Убрать из избранного",
  },

  profile: {
    title: "Профиль компании",
    loadError: "Не удалось загрузить профиль компании. Попробуйте чуть позже.",
    companyName: "Название компании",
    niche: "Ниша / отрасль",
    tone: "Тон общения",
    toneHelp: "например, дружелюбный, деловой, смелый.",
    audience: "Целевая аудитория",
    usp: "Уникальное преимущество",
    website: "Адрес сайта",
    nameRequired: "Укажите название компании.",
    saveFailed: "Не удалось сохранить профиль. Попробуйте ещё раз.",
    yourWebsite: "Ваш сайт",
    websiteHelp:
      "Мы прочитаем главную страницу и предложим профиль — всё можно будет изменить.",
    reading: "Читаем ваш сайт…",
    autofill: "Заполнить по сайту",
    filledAi: "Заполнено по вашему сайту — проверьте всё перед сохранением.",
    filledBasic: "С сайта удалось прочитать только основное — заполните остальное сами.",
    enterWebsite: "Введите адрес сайта.",
    readFailed: "Не удалось прочитать этот сайт. Попробуйте ещё раз.",
    autofillTooMany:
      "За последний час автозаполнение использовалось много раз. Попробуйте позже или заполните поля сами.",
    activeClientLabel: "Активный клиент",
    switchClient: "Переключить клиента",
    noClientYet: "Добавить клиента",
    manageClients: "Управление клиентами",
    newClientOption: "+ Новый клиент…",
    clientsTitle: "Клиенты",
    clientCount: (count: number, max: number) => `${count} / ${max}`,
    clientCountUnlimited: (count: number) =>
      plural("ru", count, {
        one: "клиент",
        few: "клиента",
        many: "клиентов",
        other: "клиента",
      }),
    addClient: "+ Добавить клиента",
    newClientBadge: "Новый клиент",
    creatingNewClient: "Создание нового профиля клиента",
    cancelNewClient: "Отмена",
    limitReached: (max: number) =>
      `Ваш текущий тариф включает до ${plural("ru", max, { one: "профиля клиента", few: "профилей клиентов", many: "профилей клиентов", other: "профиля клиента" })}. Перейдите на тариф выше, чтобы добавить больше клиентов.`,
    upgradeForMoreClients: "Перейти на тариф выше для новых клиентов →",
    deleteClient: "Удалить клиента",
    deletingClient: "Удаляем…",
    confirmDeleteClient: (name: string) =>
      `Удалить профиль клиента «${name}»? Созданные ранее генерации останутся в истории.`,
    deleteFailed: "Не удалось удалить профиль клиента. Попробуйте ещё раз.",
    notFound: "Профиль клиента не найден.",
    brandBrainTitle: "Brand Brain (голос и правила бренда)",
    brandBrainLead:
      "Все ИИ-инструменты учитывают эти правила, чтобы попадать в стиль клиента, площадки и стоп-слова.",
    primaryChannels: "Основные площадки",
    primaryChannelsHelp: "Отметьте площадки, которые вы ведёте для этого клиента.",
    channels: {
      instagram: "Instagram",
      reels_tiktok: "Reels / TikTok",
      telegram: "Telegram",
      whatsapp: "WhatsApp",
      facebook: "Facebook",
      linkedin: "LinkedIn",
      youtube: "YouTube",
      x: "X (Twitter)",
    },
    forbiddenWords: "Стоп-слова и штампы",
    forbiddenWordsHelp:
      "Слова, клише и формулировки через запятую или с новой строки, которые ИИ не должен использовать.",
    forbiddenWordsPlaceholder:
      "например: индивидуальный подход, высокое качество, ответили в директ",
    examplePosts: "Примеры постов (референсы стиля)",
    examplePostsHelp:
      "Вставьте 2–3 удачных поста этого клиента — ИИ подстроится под их ритм, длину фраз и подачу.",
    examplePostsPlaceholder: "Вставьте 2–3 примера постов, разделяя их пустой строкой…",
    websiteErrors: {
      "Enter your website address.": "Введите адрес сайта.",
      "That doesn't look like a website address.": "Это не похоже на адрес сайта.",
      "Only http and https websites are supported.":
        "Поддерживаются только сайты с http и https.",
      "Website addresses with a custom port aren't supported.":
        "Адреса сайтов с нестандартным портом не поддерживаются.",
      "Website addresses with credentials aren't supported.":
        "Адреса сайтов с логином и паролем не поддерживаются.",
      "That website redirects too many times.":
        "Этот сайт слишком много раз перенаправляет.",
      "We couldn't find that website.": "Не удалось найти этот сайт.",
    },
  },

  onboarding: {
    title: "Заполните профиль компании",
    lead: "Это займёт минуту. Каждый инструмент подстраивает под него рекламу, письма и посты — изменить можно в любой момент.",
    skipForNow: "Пропустить пока",
    progress: "Шаги настройки",
    steps: ["Сайт", "Ваш бизнес", "Аудитория и тон"],
    intro:
      "Начните с сайта, и мы предложим остальное — или пропустите этот шаг и заполните сами.",
    nameRequired: "Укажите название компании.",
    skip: "Пропустить — заполню сам",
    finish: "Готово",
  },

  billing: {
    title: "Тариф и оплата",
    loadError: "Не удалось загрузить данные об оплате. Попробуйте чуть позже.",
    loading: "Загружаем данные об оплате…",
    thanks:
      "Спасибо — подписка оформляется. Она может появиться здесь через несколько секунд; обновите страницу, если её нет.",
    unavailable: "Оплата сейчас недоступна. Попробуйте через несколько минут.",
    plans: "Тарифы",
    footnote:
      "Цены указаны без налога — он добавляется при оплате в зависимости от страны. Лимит обновляется в начале каждого календарного месяца (UTC).",
    deleteTitle: "Удаление аккаунта",
    deleteText:
      "Навсегда удаляет аккаунт, профиль компании и историю генераций. Это нельзя отменить.",
    endOfPeriod: "конца периода",
    trialEnding: (plan: string, date: string) =>
      `Пробный период ${plan} до ${date}. Потом он закончится — списания не будет.`,
    trial: (plan: string, date: string) =>
      `Пробный период ${plan} до ${date}, затем спишется оплата с карты.`,
    ending: (plan: string, date: string) => `${plan} до ${date}. Подписка не продлится.`,
    renews: (plan: string, date: string) => `${plan}, продление ${date}.`,
    failed: (plan: string) =>
      `Последний платёж за ${plan} не прошёл. Обновите карту, чтобы вернуть ${plan}, — пока действует бесплатный тариф.`,
    incomplete: (plan: string) => `Первый платёж за ${plan} не завершён.`,
    ended: (plan: string) => `Подписка ${plan} закончилась.`,
    updatePayment: "Обновить способ оплаты",
    manage: "Управлять оплатой",
    deleting: "Удаляем…",
    delete: "Удалить аккаунт",
    confirmDelete: "Удалить аккаунт и все данные? Это нельзя отменить.",
    cancelFailed:
      "Не удалось отменить подписку, поэтому ничего не удалено. Попробуйте ещё раз.",
    deleteFailed: "Не удалось удалить аккаунт. Попробуйте ещё раз.",
  },

  feedback: {
    title: "Написать отзыв",
    lead: "Что-то сломалось, непонятно или не хватает? Расскажите — хватит одного предложения.",
    thanks: "Спасибо — сообщение дошло. Мы читаем каждое.",
    label: "Ваше сообщение",
    placeholder: "Что понравилось, что нет, чего не хватает…",
    send: "Отправить",
    tooShort: "Напишите хотя бы пару слов.",
    tooLong: "Не больше 2000 символов.",
    tooMany: "Слишком много сообщений за час — попробуйте позже.",
    failed: "Не удалось отправить. Попробуйте ещё раз.",
  },

  campaigns: {
    title: "Кампании на неделю",
    lead: "Создайте мультиканальный контент-пак на 5 или 7 дней под Brand Brain активного клиента с проверкой анти-ИИ редактором.",
    loadError: "Не удалось загрузить кампании. Попробуйте чуть позже.",
    unavailable: "Эта кампания недоступна.",
    backToCampaigns: "← Все кампании",
    activeClientLabel: "Активный клиент",
    noClientBanner:
      "Профиль клиента (Brand Brain) ещё не настроен — заполните его, чтобы агент учитывал тон, каналы и стоп-слова.",
    setupBrandBrain: "Настроить Brand Brain →",
    editBrandBrain: "Brand Brain →",
    antiRepetitionHint: "Память прошлых тем и анти-ИИ редактор включены",
    formTitle: "Запустить агента недельной кампании",
    goalLabel: "Цель кампании или инфоповод",
    goalPlaceholder:
      "например: запуск осеннего меню в кофейне, рост утреннего трафика в будни и промо-сет со скидкой 15%…",
    goalRequired: "Опишите цель кампании.",
    daysLabel: "Длительность",
    days5: "5 дней",
    days7: "7 дней",
    languageLabel: "Язык текстов",
    langRu: "RU",
    langEn: "EN",
    launch: "Создать недельную кампанию",
    launching: "Агент работает…",
    stepContext: "Шаг 1/3 · Читаем Brand Brain и прошлые темы клиента…",
    stepProducer: "Шаг 2/3 · Составляем контент-пак по дням и каналам…",
    stepEditor: "Шаг 3/3 · Анти-ИИ редактор убирает штампы и усиливает CTA…",
    listTitle: "Созданные кампании",
    emptyList:
      "Для этого клиента пока нет кампаний — опишите цель выше, чтобы запустить первого агента.",
    cardsCount: (count: number) =>
      plural("ru", count, {
        one: "карточка",
        few: "карточки",
        many: "карточек",
        other: "карточки",
      }),
    daysBadge: (days: number) => `Пак на ${days} дн.`,
    status: {
      draft: "Черновик",
      in_review: "На согласовании",
      approved: "Согласовано",
      changes_requested: "Нужны правки",
    },
    editorNotesTitle: "Заметки ИИ-редактора (что улучшил анти-ИИ шаг)",
    goalHeading: "Цель кампании",
    dayLabel: (day: number) => `День ${day}`,
    ctaLabel: "Призыв к действию (CTA)",
    visualIdeaLabel: "Идея визуала / съёмки",
    copyCard: "Скопировать текст",
    editCard: "Редактировать",
    cancelEdit: "Отмена",
    saveCard: "Сохранить",
    savingCard: "Сохраняем…",
    cardSaved: "Карточка сохранена",
    cardSaveFailed: "Не удалось сохранить изменения. Попробуйте ещё раз.",
    regenerateCard: "Перегенерировать",
    regeneratingCard: "Перегенерируем…",
    regenerateInstructionLabel: "Пожелание для перегенерации (необязательно)",
    regenerateInstructionPlaceholder:
      "например: сделай короче, добавь скидку 10%, более живой хук…",
    runRegenerate: "Переписать карточку",
    cardRegenerated: "Карточка обновлена",
    approveCard: "Согласовать",
    unapproveCard: "Вернуть в черновик",
    fieldTitle: "Заголовок / хук",
    fieldBody: "Текст поста / сценария",
    fieldCta: "CTA",
    fieldVisual: "Идея визуала",
    channels: {
      instagram: "Instagram",
      reels_tiktok: "Reels / TikTok",
      stories: "Stories",
      telegram: "Telegram",
      whatsapp: "WhatsApp",
      ads: "Реклама",
      facebook: "Facebook",
      linkedin: "LinkedIn",
      youtube: "YouTube",
      x: "X",
      vk: "VK",
      email: "Email",
    },
    sharePanelTitle: "Согласование с клиентом",
    sharePanelLead:
      "Отправьте клиенту удобную мобильную ссылку без входа в аккаунт — он сможет согласовать карточки или оставить правки.",
    createShareLink: "Создать ссылку для клиента",
    creatingShareLink: "Создаём…",
    copyShareLink: "Скопировать ссылку",
    openShareLink: "Открыть",
    revokeShareLink: "Отозвать ссылку",
    revokingShareLink: "Отзываем…",
    shareLinkCopied: "Ссылка для согласования скопирована",
    shareLinkCreated: "Ссылка для клиента создана",
    shareLinkRevoked: "Ссылка отозвана",
    shareActionFailed: "Не удалось обновить ссылку. Попробуйте ещё раз.",
    shareExpiresOn: (date: string) => `Действует до ${date}`,
    clientFeedbackHeading: "Комментарий клиента",
    applyClientFeedbackAi: "Применить правки клиента с ИИ",
    applyingClientFeedbackAi: "Применяем правки…",
    clientFeedbackApplied: "Карточка переписана по правкам клиента",
    approvalPortalBadge: "Портал согласования",
    approvalProgress: (approved: number, total: number) =>
      `Согласовано ${approved} из ${total}`,
    approvalAllApprovedBanner:
      "Все карточки согласованы — спасибо! Ваш SMM-специалист сразу увидит обновлённый статус.",
    approveAction: "Согласовать",
    approvedState: "Согласовано",
    requestChangesAction: "Нужны правки",
    clientCommentLabel: "Комментарий для SMM-специалиста",
    clientCommentPlaceholder:
      "Что стоит поправить? Например: заменить скидку на 10%, сократить первый абзац…",
    clientCommentRequired: "Напишите короткий комментарий с пожеланиями к правкам.",
    submitChangesAction: "Отправить комментарий",
    submittingReview: "Сохраняем…",
    reviewSavedToast: "Ответ сохранён",
    linkUnavailableTitle: "Ссылка недоступна или истекла",
    linkUnavailableDescription:
      "Срок действия этой ссылки истёк или доступ был закрыт. Попросите вашего SMM-специалиста отправить новую ссылку.",
    poweredByBadge: "Создано в AI Marketing Workspace",
    publicReviewErrors: {
      invalid_json: "Некорректный запрос. Обновите страницу и попробуйте снова.",
      validation_error:
        "Добавьте комментарий (до 1000 символов), чтобы запросить правки.",
      link_unavailable: "Эта ссылка недоступна или срок её действия истёк.",
      item_not_found: "Карточка кампании не найдена.",
      rate_limited: "Слишком много действий за короткое время — подождите пару минут.",
      internal_error: "Не удалось сохранить ваш ответ. Попробуйте ещё раз.",
    },
  },

  generateErrors: {
    auth_required: "Войдите или создайте бесплатный аккаунт, чтобы генерировать контент.",
    unauthorized: "Войдите или обновите страницу и попробуйте снова.",
    rate_limited: "Вы создаёте очень быстро — подождите немного и попробуйте снова.",
    not_found: "Карточка кампании не найдена.",
    tool_unavailable: "Этот инструмент недоступен.",
    template_unavailable: "Этот шаблон недоступен.",
    template_required: "Для этого инструмента не настроен шаблон.",
    tool_not_in_plan: "Этот инструмент не входит в ваш тариф.",
    template_not_in_plan: "Этот шаблон входит в тариф Pro.",
    usage_limit_reached: "Лимит генераций на этот период исчерпан.",
    guest_limit_reached:
      "Бесплатные гостевые генерации закончились. Создайте бесплатный аккаунт, чтобы продолжить.",
    generation_failed: "Что-то пошло не так при создании текста. Попробуйте ещё раз.",
    no_provider_available: "Для вашего тарифа сейчас нет доступного ИИ.",
    invalid_json: "Что-то пошло не так. Обновите страницу и попробуйте снова.",
    validation_error: "Проверьте заполненные поля.",
    internal_error: "Что-то пошло не так. Попробуйте ещё раз.",
    "ai:rate_limited": "Сервис ИИ сейчас перегружен. Попробуйте чуть позже.",
    "ai:overloaded": "Сервис ИИ временно недоступен. Попробуйте чуть позже.",
    "ai:network": "Не удалось связаться с сервисом ИИ. Попробуйте чуть позже.",
    "ai:timeout": "Запрос занял слишком много времени. Попробуйте ещё раз.",
    "ai:other": "Что-то пошло не так при создании текста. Попробуйте ещё раз.",
  },
};
