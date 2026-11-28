export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import {
  getGoogleRedirectUri,
  googleAuthMissingReason,
  isGoogleAuthConfigured,
} from "@/lib/auth";

export async function GET(req: NextRequest) {
  const missing = googleAuthMissingReason();
  if (missing || !isGoogleAuthConfigured()) {
    return NextResponse.json(
      {
        error:
          missing ||
          "Connexion Google non configurée. Ajoutez GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET et APP_URL.",
        redirectUri: getGoogleRedirectUri(req),
        hint:
          "Dans Google Cloud Console > APIs & Services > Identifiants > Client OAuth 2.0, ajoutez exactement cette URI de redirection autorisée.",
      },
      { status: 503 }
    );
  }

  const clientId = process.env.GOOGLE_CLIENT_ID!.trim().replace(/^["']+|["']+$/g, "");
  const redirectUri = getGoogleRedirectUri(req);
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    access_type: "online",
    prompt: "select_account",
  });

  return NextResponse.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
  );
}
