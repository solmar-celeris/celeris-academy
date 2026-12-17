import { readAcademyPreview } from "../../../../lib/neon/academy-server";

export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  // Requisição de mesma origem; nenhum ID ou papel é aceito do navegador.
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin)
    return Response.json({ error: "Origem não autorizada." }, { status: 403, headers });
  try {
    const result = await readAcademyPreview();
    if (!result) return Response.json({ error: "Sessão não autenticada." }, { status: 401, headers });
    return Response.json(result, { headers });
  } catch {
    return Response.json({ error: "Não foi possível consultar a Academy." }, { status: 503, headers });
  }
}
