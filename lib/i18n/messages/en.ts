import { plural } from "../plural";

/**
 * Every interface string, in English — the source of truth for the
 * dictionary's shape: ru.ts must have the same keys (the type checker
 * enforces it). Strings with numbers or names in them are functions.
 * Data from the database (tool and template names, form labels) is
 * translated separately, in catalog.ts.
 */
export const en = {
  language: {
    /** The switcher's label and what it offers to switch to. */
    label: "Language",
    current: "EN",
    other: "RU",
    switchTo: "Switch to Russian",
  },

  common: {
    tryAgain: "Try again",
    save: "Save",
    saving: "Saving…",
    saved: "Saved.",
    back: "Back",
    next: "Next",
    apply: "Apply",
    clear: "Clear",
    sending: "Sending…",
    somethingWentWrong: "Something went wrong. Please try again.",
    invalidInput: "Invalid input.",
    select: "Select…",
    copy: "Copy",
    copied: "Copied",
    copiedToast: "Copied to clipboard",
    copyFailedToast: "Couldn't copy — select the text and copy it instead",
    emptyResult: "(empty result)",
    pro: "Pro",
    allCategories: "All categories",
    filterByCategory: "Filter by category",
    viewPlans: "View plans",
    createFreeAccount: "Create a free account",
    skipToContent: "Skip to content",
    toLightTheme: "Switch to light theme",
    toDarkTheme: "Switch to dark theme",
  },

  nav: {
    main: "Main",
    home: "Home",
    tools: "Tools",
    templates: "Templates",
    pricing: "Pricing",
    signUp: "Sign up",
    signUpToSave: "Sign up to save",
    signIn: "Sign in",
    history: "History",
    campaigns: "Campaigns",
    profile: "Profile",
    dashboard: "Dashboard",
    companyProfile: "Company profile",
    billing: "Billing & plan",
    signOut: "Sign out",
    signingOut: "Signing out…",
    shortBrand: "AI Marketing",
  },

  footer: {
    feedback: "Send feedback",
    faq: "FAQ",
    changelog: "Changelog",
    contact: "Contact",
    privacy: "Privacy",
    terms: "Terms",
  },

  landing: {
    hiThere: "Hi there",
    welcomeBack: "Welcome back",
    title: "What do you want to write today?",
    lead: "Ads, emails and social posts for your business — fill in a few fields, no prompts.",
    searchLabel: "Search templates",
    searchPlaceholder: "e.g. Instagram ad, newsletter…",
    search: "Search",
    freeLine: (count: number) =>
      `${plural("en", count, { one: "free generation", other: "free generations" })} · no sign-up needed`,
    toDashboard: "Go to your dashboard →",
    tools: "Tools",
    seeAll: "See all",
    templates: "Start from a template",
    allTemplates: (count: number) => `All ${count}`,
    keepTitle: "Keep every result",
    keepText: "Your history and company profile — free.",
    plans: "Plans",
    compare: "Compare",
    free: "Free",
    freeAllowance: (count: number | null | undefined) =>
      typeof count === "number"
        ? `${count} generations a month`
        : "A monthly allowance of generations",
    perMonth: "/mo",
    proLine: (count: number | null | undefined, trialDays: number) =>
      `${typeof count === "number" ? `${count} a month` : "More generations"} · all templates · ${trialDays} days free`,
    questions: "Questions",
    all: "All",
    /** Tool tiles, by the tool's category. */
    tiles: {
      Ads: { label: "Ads", hint: "Facebook, Instagram, Google…" },
      Email: { label: "Emails", hint: "Outreach & newsletters" },
      Social: { label: "Social posts", hint: "LinkedIn, X, captions" },
      Content: { label: "Content", hint: "Blog, SEO, scripts" },
    } as Record<string, { label: string; hint: string }>,
  },

  tools: {
    title: "Tools",
    searchPlaceholder: "Search tools…",
    searchLabel: "Search tools",
    none: "No tools are available yet — check back soon.",
    noMatches: "No tools match your search or filter.",
    loadError: "Couldn't load tools right now. Please try again shortly.",
    loading: "Loading tools…",
    unavailable: "This tool isn't available.",
    template: (name: string) => `Template: ${name}`,
    left: (remaining: number, limit: number | null) =>
      `${remaining} of ${limit} generations left this month.`,
    seePlans: "See plans",
  },

  runner: {
    required: "This field is required.",
    sessionExpired: "Your session has expired — please sign in again.",
    network: "Network error. Please check your connection and try again.",
    signInAgain: "Sign in again",
    seePlansAndLimits: "See plans and limits",
    viewPlans: "View plans",
    createAccountToContinue: "Create a free account to continue",
    noInputs: "This tool has no configurable inputs — just generate.",
    generating: "Generating…",
    generateWith: (tool: string) => `Generate with ${tool}`,
    guestHintBefore: (count: number) =>
      `Guest mode — up to ${count} free generations, no sign-up needed.`,
    guestHintLink: "Create a free account",
    guestHintAfter: "to save your results and get more.",
    limitTitle: "You've used your free generations",
    limitMessage:
      "Guest mode includes a few generations to try things out. A free account gives you a monthly allowance, your history, and a company profile that tailors every result.",
    resultLabel: "Result",
    placeholder: "Your result will appear here.",
    result: "Result",
    regenerate: "Regenerate",
    notSaved:
      "This result wasn't saved to your history — copy it now if you want to keep it.",
    guestLeft: (count: number) => `${count} free guest generations left.`,
    periodLeft: (count: number) => `${count} generations left this period.`,
    keepBefore: "Want to keep this?",
    keepLink: "Sign up free",
    keepAfter:
      "to save it to your history — everything you've created as a guest carries over.",
    unsupportedField: (type: string, label: string) =>
      `Unsupported field type "${type}" for "${label}".`,
    authRequiredTitle: "Create a free account to generate",
    authRequiredDescription:
      "Sign up for free to run this tool, save your history, and tailor copy to your company profile.",
    authRequiredSignUp: "Create free account",
    authRequiredSignIn: "Sign in",
  },

  guestDraft: {
    yourBusiness: (name: string) => `Your business: ${name}`,
    tellUs: "Tell us about your business (optional)",
    explainer:
      "Results get tailored to your business. Saved on this device until you sign up — then it becomes your company profile.",
    name: "Business name",
    niche: "Niche / industry",
    audience: "Target audience",
    tone: "Tone of voice",
    toneHelp: "e.g. friendly, professional, bold.",
    fullProfileBefore: "Want the full profile — selling points, website, and more?",
    savedNotice: "Saved — your next results will use it.",
    localOnly: "Saved on this device, but couldn't reach the server — try again shortly.",
  },

  signUpPrompt: {
    carriesOver:
      "It's free, and everything you've created so far carries over to your account.",
    haveAccount: "I already have an account",
    notNow: "Not now",
  },

  templates: {
    title: "Templates",
    searchPlaceholder: "Search templates…",
    searchLabel: "Search templates",
    none: "No templates are available yet — check back soon.",
    noMatches: "No templates match your search or filter.",
    loadError: "Couldn't load templates right now. Please try again shortly.",
    loading: "Loading templates…",
    proTemplate: "Pro template",
    premiumNotice: (name: string) =>
      `“${name}” is part of the Pro plan's template library. Your current plan includes the standard template for this tool.`,
    useStandard: "Use the standard template",
  },

  pricing: {
    title: "Pricing",
    lead: (trialDays: number) =>
      `Start free. Upgrade when you need more — Pro starts with a ${trialDays}-day free trial, and you can cancel any time under Billing & Plan.`,
    footnote:
      "Prices are in US dollars and exclude tax, which is added at checkout for your country. Payments are handled by Stripe.",
  },

  plans: {
    names: { free: "Free", pro: "Pro", enterprise: "Enterprise" } as Record<
      string,
      string
    >,
    current: "Current plan",
    customPricing: "Custom pricing",
    free: "Free",
    perMonth: (price: number) => `$${price}/month`,
    unlimited: "Unlimited generations",
    generationsPerMonth: (count: number) => `${count} generations per month`,
    everyTool: "Every tool",
    tools: (count: number) => `${count} tools`,
    fullLibrary: "Full template library, including Pro templates",
    standardLibrary: "Standard template library",
    manageBilling: "Manage billing",
    yourPlan: "Your plan",
    contactUs: "Contact us",
    comingSoonTitle: "Online payments aren't available yet",
    comingSoon: "Upgrade — coming soon",
    startFree: "Start free",
    startTrial: (days: number) => `Start ${days}-day free trial`,
    upgradeTo: (name: string) => `Upgrade to ${name}`,
  },

  usage: {
    plan: (name: string) => `Plan: ${name}`,
    used: "Used",
    limit: "Limit",
    remaining: "Remaining",
    unlimited: "Unlimited",
  },

  faq: {
    title: "Frequently asked questions",
    notAnswered: "Not answered here? Email",
    answerWithin: (hours: number) => `— we answer within ${hours} hours.`,
  },

  changelog: {
    title: "Changelog",
    lead: "What's new, newest first.",
    soon: "Launching soon",
    /** Shown above content that exists in English only. */
    englishOnly: "",
  },

  legal: {
    /** Shown above the Privacy Policy and Terms outside English. */
    englishOnly: "",
  },

  auth: {
    email: "Email",
    password: "Password",
    signInTitle: "Sign in",
    signingIn: "Signing in…",
    forgot: "Forgot password?",
    noAccount: "No account yet?",
    createOne: "Create one",
    badConfirmation:
      "That confirmation link is invalid or has expired. Sign in, or register again to get a new one.",
    registerTitle: "Create your account",
    registerLead:
      "Your generations so far will carry over — nothing is lost by signing up.",
    passwordMin: "Password (min. 8 characters)",
    creating: "Creating account…",
    create: "Create account",
    haveAccount: "Already have an account?",
    checkEmailTitle: "Check your email",
    checkEmailText:
      "We sent you a confirmation link. Open it to finish creating your account — your existing generations will carry over automatically.",
    resetTitle: "Reset your password",
    resetSent:
      "Check your email. If an account exists for that address, we sent a link to choose a new password.",
    badReset:
      "That reset link is invalid or has expired. Enter your email to get a new one.",
    sendReset: "Send reset link",
    backToSignIn: "Back to sign in",
    newPasswordTitle: "Choose a new password",
    newPassword: "New password (min. 8 characters)",
    updating: "Updating…",
    update: "Update password",
    enterEmailAndPassword: "Enter your email and password.",
    enterEmail: "Enter your email.",
    passwordTooShort: "Password must be at least 8 characters.",
    tooManyAttempts: "Too many attempts. Please wait a few minutes and try again.",
    /** Supabase Auth's own messages, where a translation exists (catalog-style). */
    supabase: {} as Record<string, string>,
  },

  dashboard: {
    title: "Dashboard",
    loadError: "Couldn't load your dashboard right now. Please try again shortly.",
    loading: "Loading dashboard…",
    addProfile: "Add your company profile",
    addProfileText: "Every tool tailors its results to it — takes about a minute.",
    setUp: "Set it up",
    plansLink: "Plans & billing →",
    start: "Start creating",
    browseTemplates: "Browse templates →",
    recent: "Recent generations",
    viewAll: "View all →",
    nothingYet: "Nothing yet — pick a tool above to create your first result.",
  },

  history: {
    title: "History",
    loadError: "Couldn't load your history right now. Please try again shortly.",
    filterByTool: "Filter by tool",
    allTools: "All tools",
    favoritesOnly: "Favorites only",
    noMatches: "No generations match these filters.",
    none: "No generations yet — results you create will show up here.",
    previous: "← Previous",
    next: "Next →",
    unavailable: "This generation isn't available.",
    unknownTool: "Unknown tool",
    useAgain: "Use these inputs again",
    addFavorite: "Add to favorites",
    removeFavorite: "Remove from favorites",
  },

  profile: {
    title: "Company Profile",
    loadError: "Couldn't load your company profile right now. Please try again shortly.",
    companyName: "Company name",
    niche: "Niche / industry",
    tone: "Tone of voice",
    toneHelp: "e.g. friendly, professional, bold.",
    audience: "Target audience",
    usp: "Unique selling point",
    website: "Website URL",
    nameRequired: "Company name is required.",
    saveFailed: "Something went wrong saving your profile. Please try again.",
    yourWebsite: "Your website",
    websiteHelp:
      "We'll read your homepage and suggest a profile — you can edit everything.",
    reading: "Reading your website…",
    autofill: "Autofill from website",
    filledAi: "Filled in from your website — review everything before saving.",
    filledBasic:
      "We could only read the basics from your website — please fill in the rest.",
    enterWebsite: "Enter your website address.",
    readFailed: "We couldn't read that website. Please try again.",
    autofillTooMany:
      "You've used autofill a lot in the last hour. Please try again later, or fill in the fields yourself.",
    activeClientLabel: "Active client",
    switchClient: "Switch active client",
    noClientYet: "Add client profile",
    manageClients: "Manage client profiles",
    newClientOption: "+ Add new client…",
    clientsTitle: "Clients",
    clientCount: (count: number, max: number) => `${count} / ${max}`,
    clientCountUnlimited: (count: number) =>
      plural("en", count, { one: "client", other: "clients" }),
    addClient: "+ Add client",
    newClientBadge: "New client",
    creatingNewClient: "Creating a new client profile",
    cancelNewClient: "Cancel",
    limitReached: (max: number) =>
      `Your current plan includes up to ${plural("en", max, { one: "client profile", other: "client profiles" })}. Upgrade your plan to add more clients.`,
    upgradeForMoreClients: "Upgrade plan to add more clients →",
    deleteClient: "Delete client",
    deletingClient: "Deleting…",
    confirmDeleteClient: (name: string) =>
      `Delete client profile "${name}"? Existing generations will stay in history.`,
    deleteFailed: "Couldn't delete this client profile. Please try again.",
    notFound: "That client profile could not be found.",
    brandBrainTitle: "Brand Brain (Voice & Guardrails)",
    brandBrainLead:
      "Every AI tool uses these rules to match this client's voice, target channels, and red lines.",
    primaryChannels: "Primary social channels",
    primaryChannelsHelp: "Select the channels you actively publish to for this client.",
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
    forbiddenWords: "Forbidden words & clichés",
    forbiddenWordsHelp:
      "Comma- or line-separated words and phrases the AI must never use for this client.",
    forbiddenWordsPlaceholder:
      "e.g. synergy, game-changer, best prices in town, DM for price",
    examplePosts: "Style reference posts",
    examplePostsHelp:
      "Paste 2–3 real posts from this client so the AI mirrors their rhythm, sentence length, and formatting.",
    examplePostsPlaceholder: "Paste 2–3 sample posts separated by a blank line…",
    /** lib/profile-autofill's messages, where a translation exists. */
    websiteErrors: {} as Record<string, string>,
  },

  onboarding: {
    title: "Set up your company profile",
    lead: "Takes a minute. Every tool uses it to tailor ads, emails and posts to your business — you can change it any time.",
    skipForNow: "Skip for now",
    progress: "Onboarding progress",
    steps: ["Website", "Your business", "Audience & voice"],
    intro:
      "Start from your website and we'll suggest the rest — or skip this and fill it in yourself.",
    nameRequired: "Please enter your company name.",
    skip: "Skip — I'll fill it in",
    finish: "Finish",
  },

  billing: {
    title: "Billing & Plan",
    loadError: "Couldn't load your billing details right now. Please try again shortly.",
    loading: "Loading billing…",
    thanks:
      "Thank you — your subscription is starting. It can take a few seconds to show here; refresh if it doesn't.",
    unavailable:
      "Payments aren't available right now. Please try again in a few minutes.",
    plans: "Plans",
    footnote:
      "Prices exclude tax, which is added at checkout for your country. Usage resets at the start of each calendar month (UTC).",
    deleteTitle: "Delete account",
    deleteText:
      "Permanently deletes your account, company profile and generation history. This can't be undone.",
    endOfPeriod: "the end of the period",
    trialEnding: (plan: string, date: string) =>
      `${plan} free trial until ${date}. It ends then — you won't be charged.`,
    trial: (plan: string, date: string) =>
      `${plan} free trial until ${date}, then your card is charged.`,
    ending: (plan: string, date: string) => `${plan} until ${date}. It won't renew.`,
    renews: (plan: string, date: string) => `${plan}, renews on ${date}.`,
    failed: (plan: string) =>
      `Your last payment for ${plan} failed. Update your card to get ${plan} back — until then you're on the Free plan.`,
    incomplete: (plan: string) => `The first payment for ${plan} wasn't completed.`,
    ended: (plan: string) => `Your ${plan} subscription has ended.`,
    updatePayment: "Update payment method",
    manage: "Manage billing",
    deleting: "Deleting…",
    delete: "Delete account",
    confirmDelete: "Delete your account and all your data? This can't be undone.",
    cancelFailed:
      "We couldn't cancel your subscription, so nothing was deleted. Please try again.",
    deleteFailed: "We couldn't delete your account. Please try again.",
  },

  feedback: {
    title: "Send feedback",
    lead: "Something broken, confusing or missing? Tell us — a sentence is plenty.",
    thanks: "Thank you — your message reached us. We read every one.",
    label: "Your message",
    placeholder: "What worked, what didn't, what you'd like to see…",
    send: "Send feedback",
    tooShort: "Write a few words first.",
    tooLong: "Keep it under 2,000 characters.",
    tooMany: "That's a lot of feedback for one hour — please try again later.",
    failed: "We couldn't send that. Please try again.",
  },

  campaigns: {
    title: "Weekly Campaigns",
    lead: "Generate a 5- or 7-day multi-channel campaign pack tailored to your active client's Brand Brain, checked by the Anti-AI Brand Editor.",
    loadError: "Couldn't load your campaigns right now. Please try again shortly.",
    unavailable: "This campaign isn't available.",
    backToCampaigns: "← All campaigns",
    activeClientLabel: "Active client",
    noClientBanner:
      "No client Brand Brain selected yet — set up a profile so the agent matches your brand voice, channels, and forbidden words.",
    setupBrandBrain: "Set up Brand Brain →",
    editBrandBrain: "Brand Brain →",
    antiRepetitionHint: "Anti-repetition memory & Anti-AI Editor active",
    formTitle: "Launch Weekly Campaign Agent",
    goalLabel: "Campaign goal or promo focus",
    goalPlaceholder:
      "e.g. Launch our new autumn coffee menu, drive weekday morning foot traffic, and promote a 15% pastry bundle…",
    goalRequired: "Please describe the goal of your campaign.",
    daysLabel: "Duration",
    days5: "5 days",
    days7: "7 days",
    languageLabel: "Output language",
    langRu: "RU",
    langEn: "EN",
    launch: "Generate campaign pack",
    launching: "Agent is working…",
    stepContext: "Step 1/3 · Reading Brand Brain & anti-repetition memory…",
    stepProducer: "Step 2/3 · Drafting multi-day campaign cards…",
    stepEditor: "Step 3/3 · Anti-AI Brand Editor removing clichés & polishing CTAs…",
    listTitle: "Recent campaigns",
    emptyList:
      "No campaigns for this client yet — describe a goal above to launch your first Weekly Campaign Agent run.",
    cardsCount: (count: number) => plural("en", count, { one: "card", other: "cards" }),
    daysBadge: (days: number) => `${days}-day pack`,
    status: {
      draft: "Draft",
      in_review: "In review",
      approved: "Approved",
      changes_requested: "Changes requested",
    },
    editorNotesTitle: "AI Editor Notes (what the Anti-AI step improved)",
    goalHeading: "Campaign goal",
    dayLabel: (day: number) => `Day ${day}`,
    ctaLabel: "Call to action",
    visualIdeaLabel: "Visual / shooting idea",
    copyCard: "Copy text",
    editCard: "Edit",
    cancelEdit: "Cancel",
    saveCard: "Save changes",
    savingCard: "Saving…",
    cardSaved: "Card updated",
    cardSaveFailed: "Couldn't save changes. Please try again.",
    regenerateCard: "Regenerate card",
    regeneratingCard: "Regenerating…",
    regenerateInstructionLabel: "Optional instruction for regeneration",
    regenerateInstructionPlaceholder:
      "e.g. Make it shorter, add 10% promo code, sharper hook…",
    runRegenerate: "Rewrite card",
    cardRegenerated: "Card regenerated",
    approveCard: "Mark approved",
    unapproveCard: "Move to draft",
    fieldTitle: "Headline / hook",
    fieldBody: "Post / script copy",
    fieldCta: "CTA",
    fieldVisual: "Visual idea",
    channels: {
      instagram: "Instagram",
      reels_tiktok: "Reels / TikTok",
      stories: "Stories",
      telegram: "Telegram",
      whatsapp: "WhatsApp",
      ads: "Ads",
      facebook: "Facebook",
      linkedin: "LinkedIn",
      youtube: "YouTube",
      x: "X",
      vk: "VK",
      email: "Email",
    },
    sharePanelTitle: "Client Approval",
    sharePanelLead:
      "Send a mobile-friendly approval link to your client — no sign-in needed to approve cards or leave comments.",
    createShareLink: "Create Approval Link",
    creatingShareLink: "Creating…",
    copyShareLink: "Copy Link",
    openShareLink: "Preview",
    revokeShareLink: "Revoke Link",
    revokingShareLink: "Revoking…",
    shareLinkCopied: "Approval link copied to clipboard",
    shareLinkCreated: "Approval link created",
    shareLinkRevoked: "Approval link revoked",
    shareActionFailed: "Couldn't update the approval link. Please try again.",
    shareExpiresOn: (date: string) => `Expires ${date}`,
    clientFeedbackHeading: "Client feedback",
    applyClientFeedbackAi: "Apply client feedback with AI",
    applyingClientFeedbackAi: "Applying feedback…",
    clientFeedbackApplied: "Card updated from client feedback",
    approvalPortalBadge: "Client Approval Portal",
    approvalProgress: (approved: number, total: number) =>
      `Approved ${approved} of ${total}`,
    approvalAllApprovedBanner:
      "All cards are approved — thank you! Your SMM specialist can see this right away.",
    approveAction: "Approve",
    approvedState: "Approved",
    requestChangesAction: "Request changes",
    clientCommentLabel: "Comment for your SMM specialist",
    clientCommentPlaceholder:
      "What would you like adjusted? e.g. change the discount to 10%, make the opening shorter…",
    clientCommentRequired: "Please add a short comment describing what to change.",
    submitChangesAction: "Send comment",
    submittingReview: "Saving…",
    reviewSavedToast: "Feedback saved",
    linkUnavailableTitle: "Link unavailable or expired",
    linkUnavailableDescription:
      "This campaign approval link is no longer active. Please ask your SMM specialist for a fresh link.",
    poweredByBadge: "Created with AI Marketing Workspace",
    publicReviewErrors: {
      invalid_json: "Invalid request. Please refresh the page and try again.",
      validation_error:
        "Please enter a comment (up to 1,000 characters) to request changes.",
      link_unavailable: "This approval link is unavailable or has expired.",
      item_not_found: "This campaign card could not be found.",
      rate_limited:
        "Too many review actions in a short time — please wait a few minutes.",
      internal_error: "Couldn't save your feedback right now. Please try again.",
    },
  },

  /** /api/generate's errors, by code (and the AI provider's by kind). */
  generateErrors: {} as Record<string, string>,
};

export type Messages = typeof en;
