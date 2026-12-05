import { onRequestPost as __api_chat_js_onRequestPost } from "C:\\Users\\User\\.copilot\\repos\\copilot-worktrees\\zoras\\thedreamer888-supreme-winner\\functions\\api\\chat.js"
import { onRequestPost as __api_lead_js_onRequestPost } from "C:\\Users\\User\\.copilot\\repos\\copilot-worktrees\\zoras\\thedreamer888-supreme-winner\\functions\\api\\lead.js"
import { onRequestPost as __api_transcribe_js_onRequestPost } from "C:\\Users\\User\\.copilot\\repos\\copilot-worktrees\\zoras\\thedreamer888-supreme-winner\\functions\\api\\transcribe.js"

export const routes = [
    {
      routePath: "/api/chat",
      mountPath: "/api",
      method: "POST",
      middlewares: [],
      modules: [__api_chat_js_onRequestPost],
    },
  {
      routePath: "/api/lead",
      mountPath: "/api",
      method: "POST",
      middlewares: [],
      modules: [__api_lead_js_onRequestPost],
    },
  {
      routePath: "/api/transcribe",
      mountPath: "/api",
      method: "POST",
      middlewares: [],
      modules: [__api_transcribe_js_onRequestPost],
    },
  ]