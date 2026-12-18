export async function GET(req: Request) {
  const src = new URL(req.url).searchParams.get("src") || "";
  if (
    /^https:\/\/userpic\.codeforces\.org\/[\w/-]+\.(?:png|jpe?g|webp|gif)$/i.test(
      src,
    )
  ) {
    try {
      const response = await fetch(src, {
        redirect: "error",
        signal: AbortSignal.timeout(4500),
      });
      const mime = response.headers.get("content-type") || "";
      if (response.ok && /^image\/(png|jpeg|webp|gif)$/.test(mime))
        return new Response(response.body, {
          headers: {
            "Content-Type": mime,
            "Cache-Control": "public, max-age=86400",
          },
        });
    } catch {}
  }
  return Response.redirect(new URL("/icon.svg", req.url));
}
