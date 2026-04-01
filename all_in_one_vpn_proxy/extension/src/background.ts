// background.ts — Service worker for VPN Proxy extension (Manifest V3)

interface Server {
  id: number;
  hostname: string;
  ip_address: string | null;
  port: number;
  country: string | null;
  city: string | null;
  is_online: boolean;
}

interface ProxyState {
  connected: boolean;
  mode: "global" | "pertab";
  server: Server | null;
  tabId: number | null;
  tabTitle: string | null;
  token: string | null;
}

const DEFAULT_STATE: ProxyState = {
  connected: false,
  mode: "global",
  server: null,
  tabId: null,
  tabTitle: null,
  token: null,
};

// ── Token generation ──────────────────────────────────────────────────────────
function generateToken(): string {
  const arr = new Uint8Array(16);
  crypto.getRandomValues(arr);
  return Array.from(arr)
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");
}

// ── PAC script builder ────────────────────────────────────────────────────────
function buildPac(server: Server, mode: "global" | "pertab", token?: string): string {
  const proxy = `PROXY ${server.ip_address ?? server.hostname}:${server.port}`;
  if (mode === "global") {
    return `function FindProxyForURL(url, host) { return "${proxy}"; }`;
  }
  // Per-tab mode: route only requests carrying the vpntab token
  return `
function FindProxyForURL(url, host) {
  if (url.indexOf("__vpntab=${token}") !== -1) {
    return "${proxy}";
  }
  return "DIRECT";
}`.trim();
}

// ── DNR rule management ───────────────────────────────────────────────────────
const DNR_RULE_ID = 1;

async function addDnrRule(tabId: number, token: string): Promise<void> {
  await chrome.declarativeNetRequest.updateSessionRules({
    removeRuleIds: [DNR_RULE_ID],
    addRules: [
      {
        id: DNR_RULE_ID,
        priority: 1,
        action: {
          type: chrome.declarativeNetRequest.RuleActionType.REDIRECT,
          redirect: {
            transform: {
              queryTransform: {
                addOrReplaceParams: [{ key: "__vpntab", value: token }],
              },
            },
          },
        },
        condition: {
          tabIds: [tabId],
          resourceTypes: [
            chrome.declarativeNetRequest.ResourceType.MAIN_FRAME,
            chrome.declarativeNetRequest.ResourceType.SUB_FRAME,
            chrome.declarativeNetRequest.ResourceType.XMLHTTPREQUEST,
            chrome.declarativeNetRequest.ResourceType.IMAGE,
            chrome.declarativeNetRequest.ResourceType.SCRIPT,
            chrome.declarativeNetRequest.ResourceType.STYLESHEET,
          ],
        },
      },
    ],
  });
}

async function removeDnrRule(): Promise<void> {
  await chrome.declarativeNetRequest.updateSessionRules({
    removeRuleIds: [DNR_RULE_ID],
  });
}

// ── Proxy management ──────────────────────────────────────────────────────────
async function connect(
  server: Server,
  mode: "global" | "pertab",
  tabId: number | null,
  tabTitle: string | null
): Promise<void> {
  const token = mode === "pertab" ? generateToken() : undefined;
  const pac = buildPac(server, mode, token);

  await chrome.proxy.settings.set({
    value: {
      mode: "pac_script",
      pacScript: { data: pac },
    },
    scope: "regular",
  });

  if (mode === "pertab" && tabId !== null && token) {
    await addDnrRule(tabId, token);
  }

  const state: ProxyState = {
    connected: true,
    mode,
    server,
    tabId,
    tabTitle,
    token: token ?? null,
  };
  await chrome.storage.local.set({ proxyState: state });
}

async function disconnect(): Promise<void> {
  await chrome.proxy.settings.set({
    value: { mode: "direct" },
    scope: "regular",
  });
  await removeDnrRule();
  await chrome.storage.local.set({ proxyState: DEFAULT_STATE });
}

async function getState(): Promise<ProxyState> {
  const result = await chrome.storage.local.get("proxyState");
  return result.proxyState ?? DEFAULT_STATE;
}

// ── Tab lifecycle ─────────────────────────────────────────────────────────────
chrome.tabs.onRemoved.addListener(async (closedTabId: number) => {
  const state = await getState();
  if (state.connected && state.mode === "pertab" && state.tabId === closedTabId) {
    await disconnect();
  }
});

// ── Message handler ───────────────────────────────────────────────────────────
chrome.runtime.onMessage.addListener(
  (
    message: { type: string; server?: Server; mode?: "global" | "pertab"; tabId?: number; tabTitle?: string },
    _sender,
    sendResponse
  ) => {
    (async () => {
      switch (message.type) {
        case "CONNECT":
          if (!message.server) { sendResponse({ ok: false, error: "No server" }); return; }
          await connect(
            message.server,
            message.mode ?? "global",
            message.tabId ?? null,
            message.tabTitle ?? null
          );
          sendResponse({ ok: true });
          break;
        case "DISCONNECT":
          await disconnect();
          sendResponse({ ok: true });
          break;
        case "GET_STATE":
          sendResponse(await getState());
          break;
        default:
          sendResponse({ ok: false, error: "Unknown message type" });
      }
    })();
    return true; // keep channel open for async response
  }
);
