import { NextResponse, type NextRequest } from "next/server";
import { isLocalRequest } from "./lib/ops/local";

/** /ops (the local status page) exists only on the laptop: through the tunnel it is a plain 404. */
export function proxy(request: NextRequest) {
  if (!isLocalRequest(request.headers)) return new NextResponse(null, { status: 404 });
  return NextResponse.next();
}

export const config = { matcher: ["/ops", "/ops/:path*"] };
