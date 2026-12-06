// Stand-in for the AI providers in the end-to-end tests. The app reaches it
// through OPENAI_BASE_URL (the OpenAI Responses API, the default provider)
// and ANTHROPIC_BASE_URL (Claude's Messages API), both set in
// playwright.config.ts, so the tests are free, fast and deterministic.
// Requests from the Weekly Campaign Agent (Producer, Anti-AI Brand Editor,
// and single-card regeneration) receive schema-valid JSON; everything else
// gets MOCK_OUTPUT. MOCK_AI_DELAY_MS makes each answer take that long.
import { createServer } from "node:http";

const MOCK_OUTPUT = "E2E mock copy: fresh roasted coffee, delivered weekly.";
const DELAY_MS = Number(process.env.MOCK_AI_DELAY_MS ?? 0);

const CHANNELS = [
  "instagram",
  "reels_tiktok",
  "stories",
  "telegram",
  "instagram",
  "stories",
  "ads",
];
const FORMATS = [
  "Post",
  "Reels Script",
  "Stories Sequence",
  "Telegram Post",
  "Carousel",
  "Stories Poll",
  "Promo Ad",
];

function buildCampaignItems(daysCount, polished) {
  return Array.from({ length: daysCount }, (_, index) => {
    const day = index + 1;
    return {
      dayNumber: day,
      channel: CHANNELS[index % CHANNELS.length],
      format: FORMATS[index % FORMATS.length],
      title: polished
        ? `Day ${day}: Fresh Autumn Coffee Angle`
        : `Day ${day}: Draft Coffee Angle`,
      body: polished
        ? `Day ${day} polished copy tailored to the client's voice — crisp, human, and free of AI clichés.`
        : `Day ${day} draft copy for the weekly coffee campaign.`,
      cta: "Stop by before noon for 15% off",
      visualIdea: `Close-up pour-over coffee shot for day ${day}`,
    };
  });
}

function collectStrings(value) {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(collectStrings).join("\n");
  if (value && typeof value === "object") {
    return Object.values(value).map(collectStrings).join("\n");
  }
  return "";
}

function outputForRequest(parsedBody) {
  const text = collectStrings(parsedBody);

  if (text.includes("Review and refine the campaign_draft block above")) {
    const draftSection =
      text.match(/<campaign_draft>([\s\S]*?)<\/campaign_draft>/)?.[1] ?? text;
    const dayMatches = draftSection.match(/"dayNumber"\s*:/g) ?? [];
    const daysCount = dayMatches.length === 5 ? 5 : 7;
    return JSON.stringify({
      editorNotes: "Removed generic AI clichés and sharpened CTAs for every card.",
      campaignTitle: "E2E Weekly Campaign Pack",
      items: buildCampaignItems(daysCount, true),
    });
  }

  if (text.includes("Return the regenerated card JSON now.")) {
    return JSON.stringify({
      title: "Rewritten Card From Feedback",
      body: "Updated card copy incorporating the client's requested change cleanly.",
      cta: "Claim your 10% morning perk",
      visualIdea: "Warm espresso pour shot on oak counter",
    });
  }

  const producerMatch = text.match(/Create the (5|7)-day campaign pack JSON now\./);
  if (producerMatch) {
    const daysCount = Number(producerMatch[1]);
    return JSON.stringify({
      campaignTitle: "E2E Weekly Campaign Pack",
      items: buildCampaignItems(daysCount, false),
    });
  }

  return MOCK_OUTPUT;
}

const openaiResponse = (model, text) => ({
  id: "resp_e2e",
  object: "response",
  created_at: Math.floor(Date.now() / 1000),
  status: "completed",
  model,
  output: [
    {
      type: "message",
      id: "msg_e2e",
      status: "completed",
      role: "assistant",
      content: [{ type: "output_text", text, annotations: [] }],
    },
  ],
  usage: {
    input_tokens: 812,
    input_tokens_details: { cached_tokens: 0 },
    output_tokens: 64,
    output_tokens_details: { reasoning_tokens: 0 },
    total_tokens: 876,
  },
});

const anthropicMessage = (model, text) => ({
  id: "msg_e2e",
  type: "message",
  role: "assistant",
  model,
  content: [{ type: "text", text }],
  stop_reason: "end_turn",
  stop_sequence: null,
  usage: { input_tokens: 812, output_tokens: 64 },
});

function answerFor(req) {
  if (req.method !== "POST") return null;
  if (req.url?.startsWith("/v1/responses")) return openaiResponse;
  if (req.url?.startsWith("/v1/messages")) return anthropicMessage;
  return null;
}

createServer((req, res) => {
  const answer = answerFor(req);
  if (!answer) {
    res.writeHead(200).end("ok");
    return;
  }
  let body = "";
  req.on("data", (chunk) => (body += chunk));
  req.on("end", async () => {
    const parsed = JSON.parse(body);
    const text = outputForRequest(parsed);
    if (DELAY_MS) await new Promise((resolve) => setTimeout(resolve, DELAY_MS));
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify(answer(parsed.model, text)));
  });
}).listen(4010, "127.0.0.1");
