import { NotificationLog, type SchoolDoc, type StudentDoc } from "./models";
import { formatMessageTime, normalizeBdPhone } from "./utils";

/**
 * Parent notification service (server-side only).
 *
 * Channel selection, exactly as the school asked:
 *   student has a parent WhatsApp number  -> WhatsApp message to that number
 *   otherwise                             -> normal SMS to the guardian number
 *
 * Providers (secrets live in environment variables, never sent to the browser):
 *   WhatsApp: chosen with WHATSAPP_PROVIDER = "gateway" | "meta"
 *             gateway: free unofficial WhatsApp gateway service running on a
 *                      school PC (separate number, ban risk). Needs
 *                      WHATSAPP_GATEWAY_URL + WHATSAPP_GATEWAY_SECRET.
 *             meta:    official Meta WhatsApp Cloud API (per-message cost).
 *                      WHATSAPP_ACCESS_TOKEN + WHATSAPP_PHONE_NUMBER_ID,
 *                      optional approved template WHATSAPP_TEMPLATE_NAME +
 *                      WHATSAPP_TEMPLATE_LANGUAGE (needed outside the
 *                      24-hour window).
 *             If WHATSAPP_PROVIDER is not set, the gateway is used when its
 *             variables are configured, otherwise Meta.
 *   SMS:      Bangladesh HTTP gateway, BulkSMSBD-style
 *             SMS_API_KEY + SMS_SENDER_ID, endpoint SMS_API_URL
 *             (default https://bulksmsbd.net/api/smsapi)
 *
 * If the chosen provider is not configured, the notification is logged as
 * "skipped" and attendance/leave still succeeds. A provider error is logged
 * as "failed" and never blocks or fails the scan.
 */

export type NotifyType = "entry" | "leave" | "test";
export type NotifyChannel = "whatsapp" | "sms";
export interface NotifyResult {
  status: "sent" | "failed" | "skipped";
  channel: NotifyChannel;
  detail: string;
}

const env = (k: string) => (process.env[k] ?? "").trim();

export type WhatsAppProvider = "gateway" | "meta";

function gatewayConfigured() {
  return Boolean(env("WHATSAPP_GATEWAY_URL") && env("WHATSAPP_GATEWAY_SECRET"));
}
function metaConfigured() {
  return Boolean(env("WHATSAPP_ACCESS_TOKEN") && env("WHATSAPP_PHONE_NUMBER_ID"));
}

/** WHATSAPP_PROVIDER wins; otherwise auto-detect from configured variables. */
export function whatsappProvider(): WhatsAppProvider {
  const chosen = env("WHATSAPP_PROVIDER").toLowerCase();
  if (chosen === "gateway" || chosen === "meta") return chosen;
  return gatewayConfigured() ? "gateway" : "meta";
}

export function providerStatus() {
  const provider = whatsappProvider();
  return {
    whatsappProvider: provider,
    whatsappGatewayConfigured: gatewayConfigured(),
    whatsappMetaConfigured: metaConfigured(),
    whatsappConfigured: provider === "gateway" ? gatewayConfigured() : metaConfigured(),
    whatsappTemplateConfigured: Boolean(env("WHATSAPP_TEMPLATE_NAME")),
    smsConfigured: Boolean(env("SMS_API_KEY") && env("SMS_SENDER_ID")),
  };
}

async function fetchWithTimeout(url: string, init: RequestInit, ms = 10000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(t);
  }
}

/**
 * Free unofficial WhatsApp gateway (Baileys service on a school PC,
 * exposed through a Cloudflare Tunnel). POST {WHATSAPP_GATEWAY_URL}/send
 * with the x-gateway-secret header. The gateway queues messages with a
 * small delay, so allow a longer timeout than other providers.
 */
async function sendWhatsAppGateway(
  to: string,
  message: string
): Promise<{ ok: boolean; detail: string }> {
  const base = env("WHATSAPP_GATEWAY_URL").replace(/\/+$/, "");
  const secret = env("WHATSAPP_GATEWAY_SECRET");
  if (!base || !secret) {
    return { ok: false, detail: "WhatsApp gateway is not configured (WHATSAPP_GATEWAY_URL / WHATSAPP_GATEWAY_SECRET missing)." };
  }
  try {
    const res = await fetchWithTimeout(
      `${base}/send`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-gateway-secret": secret,
        },
        body: JSON.stringify({ to, message }),
      },
      60000
    );
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      id?: string;
      error?: string;
    };
    if (!res.ok || !data.ok) {
      return {
        ok: false,
        detail: `WhatsApp gateway error ${res.status}: ${data.error ?? "unknown error"}`,
      };
    }
    return { ok: true, detail: `WhatsApp (free gateway) message id ${data.id ?? "accepted"}` };
  } catch (err) {
    return {
      ok: false,
      detail: `WhatsApp gateway unreachable (is the school PC and tunnel on?): ${err instanceof Error ? err.message : "network error"}`,
    };
  }
}

/** Meta WhatsApp Cloud API. `to` is +8801...; the API wants digits only. */
async function sendWhatsAppMeta(
  to: string,
  message: string,
  templateParams: string[]
): Promise<{ ok: boolean; detail: string }> {
  const token = env("WHATSAPP_ACCESS_TOKEN");
  const phoneNumberId = env("WHATSAPP_PHONE_NUMBER_ID");
  if (!token || !phoneNumberId) {
    return { ok: false, detail: "WhatsApp is not configured (WHATSAPP_ACCESS_TOKEN / WHATSAPP_PHONE_NUMBER_ID missing)." };
  }
  const templateName = env("WHATSAPP_TEMPLATE_NAME");
  const payload = templateName
    ? {
        messaging_product: "whatsapp",
        to: to.replace(/^\+/, ""),
        type: "template",
        template: {
          name: templateName,
          language: { code: env("WHATSAPP_TEMPLATE_LANGUAGE") || "en" },
          components: [
            {
              type: "body",
              parameters: templateParams.map((text) => ({ type: "text", text })),
            },
          ],
        },
      }
    : {
        messaging_product: "whatsapp",
        to: to.replace(/^\+/, ""),
        type: "text",
        text: { body: message },
      };
  try {
    const res = await fetchWithTimeout(
      `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      }
    );
    const data = (await res.json().catch(() => ({}))) as {
      messages?: { id?: string }[];
      error?: { message?: string; code?: number };
    };
    if (!res.ok || data.error) {
      return {
        ok: false,
        detail: `WhatsApp API error ${res.status}: ${data.error?.message ?? "unknown error"}`,
      };
    }
    return { ok: true, detail: `WhatsApp (Meta API) message id ${data.messages?.[0]?.id ?? "accepted"}` };
  } catch (err) {
    return { ok: false, detail: `WhatsApp (Meta API) request failed: ${err instanceof Error ? err.message : "network error"}` };
  }
}

/** Send WhatsApp through the selected provider (gateway or Meta). */
async function sendWhatsApp(
  to: string,
  message: string,
  templateParams: string[]
): Promise<{ ok: boolean; detail: string }> {
  return whatsappProvider() === "gateway"
    ? sendWhatsAppGateway(to, message)
    : sendWhatsAppMeta(to, message, templateParams);
}

/**
 * Bangladesh SMS gateway (BulkSMSBD-style HTTP API).
 * Kept isolated in this one function so another provider can be swapped in.
 * GET {SMS_API_URL}?api_key=...&type=text&number=8801...&senderid=...&message=...
 */
async function sendSms(to: string, message: string): Promise<{ ok: boolean; detail: string }> {
  const apiKey = env("SMS_API_KEY");
  const senderId = env("SMS_SENDER_ID");
  if (!apiKey || !senderId) {
    return { ok: false, detail: "SMS is not configured (SMS_API_KEY / SMS_SENDER_ID missing)." };
  }
  const base = env("SMS_API_URL") || "https://bulksmsbd.net/api/smsapi";
  const params = new URLSearchParams({
    api_key: apiKey,
    type: "text",
    number: to.replace(/^\+/, ""),
    senderid: senderId,
    message,
  });
  try {
    const res = await fetchWithTimeout(`${base}?${params.toString()}`, { method: "GET" });
    const text = await res.text().catch(() => "");
    let code: number | undefined;
    try {
      code = (JSON.parse(text) as { response_code?: number }).response_code;
    } catch {
      // non-JSON response; fall back to HTTP status
    }
    // BulkSMSBD: response_code 202 = submitted successfully.
    if (!res.ok || (code !== undefined && code !== 202)) {
      return { ok: false, detail: `SMS gateway error (HTTP ${res.status}${code ? `, code ${code}` : ""}): ${text.slice(0, 200)}` };
    }
    return { ok: true, detail: `SMS submitted${code ? ` (code ${code})` : ""}` };
  } catch (err) {
    return { ok: false, detail: `SMS request failed: ${err instanceof Error ? err.message : "network error"}` };
  }
}

export function buildMessage(args: {
  schoolName: string;
  studentName: string;
  roll: string;
  className: string;
  type: NotifyType;
  at: Date;
}): string {
  const when = formatMessageTime(args.at);
  const who = `${args.studentName} (Roll: ${args.roll}, Class: ${args.className})`;
  if (args.type === "leave") {
    return `${args.schoolName}: ${who} has Left school at ${when}.`;
  }
  if (args.type === "test") {
    return `${args.schoolName}: Test message. Parent notifications are working. Sent at ${when}.`;
  }
  return `${args.schoolName}: ${who} is Present at ${when}.`;
}

async function deliver(args: {
  schoolId: string;
  student: StudentDoc | null;
  type: NotifyType;
  whatsappPhone: string;
  guardianPhone: string;
  message: string;
  templateParams: string[];
  enabled: boolean;
}): Promise<NotifyResult> {
  const whatsapp = normalizeBdPhone(args.whatsappPhone ?? "");
  const guardian = normalizeBdPhone(args.guardianPhone ?? "");
  const channel: NotifyChannel = whatsapp ? "whatsapp" : "sms";
  const to = whatsapp || guardian || "";
  const configured =
    channel === "whatsapp" ? providerStatus().whatsappConfigured : providerStatus().smsConfigured;

  let result: NotifyResult;
  if (!args.enabled) {
    result = { status: "skipped", channel, detail: "Notifications are turned off in Settings." };
  } else if (!to) {
    result = { status: "skipped", channel, detail: "No valid parent mobile number on the student record." };
  } else if (!configured) {
    result = {
      status: "skipped",
      channel,
      detail:
        channel === "whatsapp"
          ? whatsappProvider() === "gateway"
            ? "WhatsApp gateway not configured (WHATSAPP_GATEWAY_URL / WHATSAPP_GATEWAY_SECRET missing)."
            : "WhatsApp Meta API not configured (WHATSAPP_ACCESS_TOKEN / WHATSAPP_PHONE_NUMBER_ID missing)."
          : "SMS provider not configured.",
    };
  } else {
    const sent =
      channel === "whatsapp"
        ? await sendWhatsApp(to, args.message, args.templateParams)
        : await sendSms(to, args.message);
    result = { status: sent.ok ? "sent" : "failed", channel, detail: sent.detail };
  }

  try {
    await NotificationLog.create({
      schoolId: args.schoolId,
      student: args.student?._id ?? null,
      studentId: args.student?.studentId ?? "",
      studentName: args.student?.name ?? "",
      type: args.type,
      channel,
      provider: channel === "whatsapp" ? whatsappProvider() : "sms-gateway",
      to: to || "(none)",
      message: args.message,
      status: result.status,
      detail: result.detail,
    });
  } catch (err) {
    console.error("notification log failed", err);
  }
  return result;
}

/** Send the entry/leave parent message for a student. Never throws. */
export async function notifyParent(args: {
  school: SchoolDoc;
  student: StudentDoc;
  type: "entry" | "leave";
  at: Date;
}): Promise<NotifyResult> {
  const { school, student, type, at } = args;
  const statusWord = type === "leave" ? "Left" : "Present";
  const message = buildMessage({
    schoolName: school.name,
    studentName: student.name,
    roll: student.roll,
    className: student.className,
    type,
    at,
  });
  // Template body parameters, in order:
  // {{1}} school, {{2}} student, {{3}} roll, {{4}} class, {{5}} Present/Left, {{6}} time
  const templateParams = [
    school.name,
    student.name,
    String(student.roll),
    String(student.className),
    statusWord,
    formatMessageTime(at),
  ];
  const enabled =
    type === "entry"
      ? school.settings?.notifyEntry ?? true
      : school.settings?.notifyLeave ?? true;
  try {
    return await deliver({
      schoolId: String(school._id),
      student,
      type,
      whatsappPhone: student.whatsappPhone ?? "",
      guardianPhone: student.guardianPhone ?? "",
      message,
      templateParams,
      enabled,
    });
  } catch (err) {
    console.error("notifyParent failed", err);
    return {
      status: "failed",
      channel: student.whatsappPhone ? "whatsapp" : "sms",
      detail: "Notification failed unexpectedly.",
    };
  }
}

/** Settings test message, using the same WhatsApp-if-present channel logic. */
export async function sendTestNotification(args: {
  school: SchoolDoc;
  whatsappPhone: string;
  guardianPhone: string;
}): Promise<NotifyResult> {
  const at = new Date();
  const message = buildMessage({
    schoolName: args.school.name,
    studentName: "Test Student",
    roll: "0",
    className: "-",
    type: "test",
    at,
  });
  return deliver({
    schoolId: String(args.school._id),
    student: null,
    type: "test",
    whatsappPhone: args.whatsappPhone,
    guardianPhone: args.guardianPhone,
    message,
    templateParams: [args.school.name, "Test Student", "0", "-", "Present", formatMessageTime(at)],
    enabled: true,
  });
}
