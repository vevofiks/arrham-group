import { jwtVerify } from "jose";

export async function isAdminRequest(request) {
  try {
    const token = request.cookies.get("token")?.value;
    if (!token || !process.env.JWT_SECRET) return false;
    const secret = new TextEncoder().encode(process.env.JWT_SECRET);
    await jwtVerify(token, secret);
    return true;
  } catch {
    return false;
  }
}

export async function requireAdmin(request) {
  const ok = await isAdminRequest(request);
  if (!ok) {
    return Response.json({ error: "Admin authentication required" }, { status: 401 });
  }
  return null;
}
