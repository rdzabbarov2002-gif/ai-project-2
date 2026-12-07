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
    viewPlans: "Посмотреть тарифы",
    createFreeAccount: "Создать бесплатный аккаунт",
    skipToContent: "Перейти к содержимому",
    toLightTheme: "Включить светлую тему",
    toDarkTheme: "Включить тёмную тему",
  },

  nav: {
    main: "Главное меню",
    pricing: "Цены",
    signIn: "Войти",
    getStarted: "Начать",
    campaigns: "Кампании",
    clients: "Клиенты",
    billing: "Тариф",
    signOut: "Выйти",
    signingOut: "Выходим…",
    shortBrand: "AI Marketing",
  },

  footer: {
    pricing: "Цены",
    faq: "Вопросы",
    contact: "Связаться",
    privacy: "Конфиденциальность",
    terms: "Условия",
  },

  landing: {
    badge: "Brand Brain → Агент кампаний → Согласование с клиентом",
    title: "Недельные SMM-кампании по Brand Brain вашего клиента",
    lead: "Забудьте про шаблонные тексты из ChatGPT. Задайте голос, стоп-слова и примеры постов клиента один раз, соберите контент-пак на 5 или 7 дней с анти-ИИ редактором и согласуйте его по одной ссылке без входа.",
    goalLabel: "Опишите клиента и цель кампании на неделю",
    goalPlaceholder:
      "Опишите клиента и цель на неделю, например: кофейня — запуск осеннего меню и рост утреннего трафика в будни…",
    ctaBuild: "Собрать кампанию",
    toCampaigns: "Перейти в рабочее пространство кампаний →",
    workflowTitle: "3 шага для SMM, которых нет в ChatGPT",
    workflowLead:
      "Цельный рабочий процесс от брифа клиента до согласованного контент-плана на неделю.",
    steps: [
      {
        number: "01",
        title: "Brand Brain для каждого клиента",
        description:
          "Храните нишу, аудиторию, площадки, стоп-слова и реальные примеры постов отдельно по каждому проекту. Переключайте клиентов в один клик без повторения брифа.",
      },
      {
        number: "02",
        title: "2-шаговый агент недельной кампании",
        description:
          "Собирает структурированный контент-пак на 5 или 7 дней с памятью прошлых тем, а затем анти-ИИ редактор убирает штампы и усиливает CTA.",
      },
      {
        number: "03",
        title: "Согласование без входа и правки ИИ в 1 клик",
        description:
          "Отправьте клиенту мобильную ссылку — он утвердит карточки или оставит правки без регистрации. Примените комментарий клиента через ИИ одним нажатием.",
      },
    ],
    ctaBannerTitle: "Готовы собрать следующую кампанию для клиента?",
    ctaBannerText:
      "Создайте бесплатный аккаунт, настройте первый Brand Brain и запустите агента недельной кампании.",
    plans: "Тарифы",
    compare: "Сравнить тарифы",
    free: "Бесплатный",
    freeAllowance: (
      generationsCount: number | null | undefined,
      clientsCount: number | null | undefined,
    ) => {
      const genPart =
        typeof generationsCount === "number"
          ? `${generations(generationsCount)} в месяц`
          : "Ежемесячный лимит генераций";
      const clientPart =
        typeof clientsCount === "number"
          ? ` · ${plural("ru", clientsCount, { one: "клиент Brand Brain", few: "клиента Brand Brain", many: "клиентов Brand Brain", other: "клиента Brand Brain" })}`
          : "";
      return `${genPart}${clientPart}`;
    },
    perMonth: "/мес",
    proLine: (
      generationsCount: number | null | undefined,
      clientsCount: number | null | undefined,
      trialDays: number,
    ) => {
      const genPart =
        typeof generationsCount === "number"
          ? `${generationsCount} в месяц`
          : "Больше генераций";
      const clientPart =
        typeof clientsCount === "number"
          ? `до ${plural("ru", clientsCount, { one: "клиента", few: "клиентов", many: "клиентов", other: "клиента" })}`
          : "мультиклиентский Brand Brain";
      return `${genPart} · ${clientPart} · ${plural("ru", trialDays, { one: "день", few: "дня", many: "дней", other: "дня" })} бесплатно`;
    },
    questions: "Частые вопросы",
    all: "Все вопросы",
  },

  runner: {
    network: "Ошибка сети. Проверьте подключение и попробуйте ещё раз.",
  },

  pricing: {
    title: "Цены",
    lead: (trialDays: number) =>
      `Начните бесплатно с 1 клиентом Brand Brain. Переходите на Pro для работы с несколькими клиентами и увеличенных лимитов — с бесплатным пробным периодом на ${plural("ru", trialDays, { one: "день", few: "дня", many: "дней", other: "дня" })}, отмена в любой момент в разделе «Тариф».`,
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
    unlimitedClients: "Безлимитные профили клиентов (Brand Brain)",
    clients: (count: number) =>
      `До ${plural("ru", count, { one: "профиля клиента", few: "профилей клиентов", many: "профилей клиентов", other: "профиля клиента" })} (Brand Brain)`,
    campaignAgent: "2-шаговый агент недельной кампании + анти-ИИ редактор",
    clientApproval: "Ссылки согласования без входа и правки ИИ в 1 клик",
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
      "Настройте Brand Brain клиента и запустите первого агента недельной кампании.",
    passwordMin: "Пароль (минимум 8 символов)",
    creating: "Создаём аккаунт…",
    create: "Создать аккаунт",
    haveAccount: "Уже есть аккаунт?",
    checkEmailTitle: "Проверьте почту",
    checkEmailText:
      "Мы отправили ссылку для подтверждения. Откройте её, чтобы завершить регистрацию и перейти к вашим кампаниям.",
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

  profile: {
    title: "Клиенты",
    loadError: "Не удалось загрузить профили клиентов. Попробуйте чуть позже.",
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
      `Удалить профиль клиента «${name}»? Созданные ранее кампании останутся сохранёнными.`,
    deleteFailed: "Не удалось удалить профиль клиента. Попробуйте ещё раз.",
    notFound: "Профиль клиента не найден.",
    brandBrainTitle: "Brand Brain (голос и правила бренда)",
    brandBrainLead:
      "Агент недельных кампаний учитывает эти правила, чтобы попадать в стиль клиента, площадки и стоп-слова.",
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
    title: "Настройте первый Brand Brain клиента",
    lead: "Это займёт минуту. Агент недельных кампаний использует профиль, чтобы попадать в голос и аудиторию клиента — изменить или добавить клиентов можно в любой момент.",
    skipForNow: "Пропустить пока",
    progress: "Шаги настройки",
    steps: ["Сайт", "Бизнес клиента", "Аудитория и тон"],
    intro:
      "Начните с сайта клиента, и мы предложим остальное — или пропустите этот шаг и заполните сами.",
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
      "Навсегда удаляет аккаунт, профили клиентов и все сохранённые кампании. Это нельзя отменить.",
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
    campaign_delivery_failed:
      "Результат сохранён. Обновите страницу кампаний, чтобы его открыть.",
    campaign_save_failed: "Не удалось подтвердить сохранение. Повторите этот запрос.",
    campaign_in_progress: "Запрос ещё обрабатывается. Повторите его чуть позже.",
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
      "Лимит генераций исчерпан. Создайте бесплатный аккаунт, чтобы продолжить.",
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
