import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { getProposalConfig } from "@/lib/supabase/config";
import { onlyDigits, proposalRequestSchema } from "@/lib/validation";

const maxBodyBytes = 16 * 1024;

function errorResponse(error: string, status: number) {
  return NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

async function readBody(request: Request) {
  if (!request.body || Number(request.headers.get("content-length")) > maxBodyBytes) {
    throw new Error("invalid_body");
  }

  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return JSON.parse(text + decoder.decode()) as unknown;
      bytes += value.byteLength;
      if (bytes > maxBodyBytes) {
        await reader.cancel();
        throw new Error("invalid_body");
      }
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
}

function getRequestKey(request: Request, secret: string) {
  const ipHeader = process.env.VERCEL
    ? "x-vercel-forwarded-for"
    : process.env.PROPOSAL_TRUSTED_IP_HEADER;
  const forwarded = ipHeader ? request.headers.get(ipHeader)?.split(",")[0]?.trim() : undefined;
  const ip = forwarded && isIP(forwarded) ? forwarded : "unknown";
  return createHmac("sha256", secret).update(ip).digest("hex");
}

export async function POST(request: Request) {
  const config = getProposalConfig();
  if (!config) return errorResponse("O envio de propostas está indisponível no momento.", 503);
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return errorResponse("Envie a proposta pelo formulário do site.", 403);
  }
  if (request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() !== "application/json") {
    return errorResponse("Formato de solicitação inválido.", 415);
  }

  let body: unknown;
  try {
    body = await readBody(request);
  } catch {
    return errorResponse("Não foi possível ler a solicitação.", 400);
  }

  const parsed = proposalRequestSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0]?.message ?? "Confira os dados da proposta.", 422);
  }

  const { customer, kind, motorcycleId, planId, submissionId, termsVersion } = parsed.data;
  const db = createClient(config.url, config.serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  const { data, error } = await db.rpc("submit_proposal", {
    p_motorcycle_id: motorcycleId,
    p_kind: kind,
    p_plan_id: planId ?? null,
    p_customer: {
      ...customer,
      cpf: onlyDigits(customer.cpf),
      phone: onlyDigits(customer.phone),
      whatsapp: onlyDigits(customer.whatsapp),
      postal_code: onlyDigits(customer.postal_code),
      complement: customer.complement || null,
      monthly_income: customer.monthly_income ?? null,
    },
    p_request_key: getRequestKey(request, config.rateLimitSecret),
    p_submission_id: submissionId ?? null,
    p_terms_version: termsVersion,
  });

  if (error || !data) {
    switch (error?.message) {
      case "rate_limit":
        return errorResponse("Você atingiu o limite de envios. Tente novamente mais tarde.", 429);
      case "vehicle_unavailable":
      case "modality_unavailable":
      case "plan_unavailable":
      case "terms_changed":
        return errorResponse("Esta oferta mudou ou ficou indisponível. Confira o catálogo e escolha novamente.", 409);
      case "invalid_customer":
        return errorResponse("Confira os dados pessoais e as autorizações antes de enviar.", 422);
      default:
        console.error("Falha no registro da proposta:", error?.code);
        return errorResponse("Não foi possível registrar a proposta. Tente novamente em instantes.", 503);
    }
  }

  return NextResponse.json({ id: data.id, protocol: data.protocol }, {
    status: 201,
    headers: { "Cache-Control": "no-store" },
  });
}
