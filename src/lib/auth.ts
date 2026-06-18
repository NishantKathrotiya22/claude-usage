/**
 * Validate the `Authorization: Bearer <secret>` header on agent submissions.
 * No anonymous submissions are accepted.
 */
export function isAuthorized(req: Request): boolean {
  const secret = process.env.DEVICE_SECRET;
  if (!secret) {
    // Fail closed: refuse everything if the server has no secret configured.
    return false;
  }
  const header = req.headers.get("authorization") ?? "";
  const [scheme, token] = header.split(" ");
  return scheme === "Bearer" && token === secret;
}
