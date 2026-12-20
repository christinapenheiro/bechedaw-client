import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
export const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

/**
 * Better Auth browser client. The `inferAdditionalFields` plugin mirrors the
 * server's `user.additionalFields` so `useSession().data.user` is typed with
 * the custom profile fields.
 */
export const authClient = createAuthClient({
  baseURL: API_URL,
  plugins: [
    inferAdditionalFields({
      user: {
        role: { type: "string", required: false, defaultValue: "user" },
        sellerStatus: { type: "string", required: false },
        phone: { type: "string", required: false },
        address: { type: "string", required: false },
        businessName: { type: "string", required: false },
        businessDescription: { type: "string", required: false },
      },
    }),
  ],
});
