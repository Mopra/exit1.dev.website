/**
 * The text on /ai-apps: people who built an app with an AI tool paste it into
 * that tool, and the tool sets up exit1.dev for them.
 *
 * It differs from SETUP_PROMPT in setupPrompt.ts, which is for developers with
 * a repo. This one assumes the reader cannot judge technical choices, so the
 * assistant has to explain, ask before it adds anything, and say what is not
 * watched.
 *
 * Facts it relies on in the app repo: tool names in functions/src/mcp-tools.ts,
 * agent signup in functions/src (docs: /integrations/agent-signup), and the
 * email event names. set_email_alerts turns on only down and up by default,
 * which is why the certificate events are named here. The Supabase line relies on
 * 401 being an accepted code for a website check, and on Supabase's documented
 * 540 for a paused project.
 */
export const EXIT1_MCP_URL = 'https://app.exit1.dev/mcp/v1';

export const AI_APPS_PROMPT = `Set up monitoring for my published app with exit1.dev, so I get an email when it stops working. I am not a developer. Use plain words, and ask me before you add or change anything. Do not build a monitoring feature inside my app. Do the steps in order. When a step asks me something, stop there and wait for my answer.

1. Look for the exit1 tools: get_account, list_checks, create_check, get_alert_settings, set_email_alerts, send_test_alert.
If you don't have them, stop and tell me, click by click, how to add a custom MCP server in this tool. Name: exit1. Address: ${EXIT1_MCP_URL}. Sign-in: OAuth. No key is needed. A new user clicks "Create a free account" on the page that opens.
Only if this tool cannot add MCP servers, and you can send web requests yourself: read https://docs.exit1.dev/integrations/agent-signup, ask me for my email address, never make one up, and create the account that way. Never save the token in my project. Until I claim an account made this way, it holds 5 checks and runs each at most every 15 minutes, so tell me that.

2. Call get_account and list_checks. Do not add a check that is already there.

3. Find the public address of my published app. Use my own domain if I have one, never the preview or the editor. If you are not sure, ask me.

4. Show me a short list of what you want to watch, and wait for my yes:
- The front page, every 5 minutes. If the page title is in the raw HTML the server sends, also check that this title is there.
- If my app has a database: offer to add a small public health address to the app. It reads one row from the database. It answers {"ok":true} with status 200 when that works, and status 500 when it does not. It must not show private data, keys or error details. If I agree, build it, ask me to publish, open the published address to see that it works, and add it as a rest_endpoint check where $.ok equals true.
- If the database is my own Supabase project: also suggest a website check on https://PROJECT.supabase.co/auth/v1/health, with my project id in it and no key. It answers 401 when the project is awake, and exit1 counts 401 as up. A paused project answers 540, and that counts as down.
- The login or payment page, only if it has its own address. Tell me this check only sees that the page opens.
If my hosting sleeps when nobody visits, or costs money per visit, suggest every 15 or 30 minutes instead, and say why.
Never put a password, a key or a token in a check.

5. Ask which email address should get the alerts. Call get_alert_settings first. These events must be on: website_down, website_up, ssl_error, ssl_warning. If the address and the events are there already, change nothing. If not, call set_email_alerts with the old addresses and events plus the new ones. It replaces the whole list, so leaving one out turns it off.

6. When the checks are made, and not before, call send_test_alert for email and ask me if it arrived. If you created the account for me, I must open the claim email first. No alerts are sent before that.

7. End with a few plain sentences: what is watched, how often, who gets the email, and what is not watched.`;
