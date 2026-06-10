"use server";

import { auth, signIn, signOut } from "@/lib/auth";
import { AuthError } from "next-auth";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
} from "@/features/auth/schema";
import {
  changePassword,
  createPasswordResetToken,
  resetPasswordWithToken,
} from "@/features/auth/service";

export type ActionState = { ok: boolean; message?: string };

export async function loginAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { ok: false, message: "Please enter a valid email and password." };
  }
  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirectTo: "/dashboard",
    });
    return { ok: true };
  } catch (error) {
    if (error instanceof AuthError) {
      return { ok: false, message: "Invalid credentials." };
    }
    throw error; // re-throw redirect
  }
}

/**
 * Server-side sign-out. Runs entirely on the server, so it avoids the
 * client `signOut()` CSRF fetch to /api/auth/csrf that can throw
 * "ClientFetchError: Failed to fetch" behind proxies / during navigation.
 * `signOut` throws a redirect internally, which Next handles.
 */
export async function logoutAction(): Promise<void> {
  await signOut({ redirectTo: "/login" });
}

export async function forgotPasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = forgotPasswordSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { ok: false, message: "Please enter a valid email." };
  }
  const token = await createPasswordResetToken(parsed.data.email);
  // TODO(Phase 11): send email via provider. For now log link server-side.
  if (token && process.env.NODE_ENV !== "production") {
    // eslint-disable-next-line no-console
    console.log(`Password reset link: /reset-password?token=${token}`);
  }
  return {
    ok: true,
    message: "If that email exists, a reset link has been sent.",
  };
}

export async function resetPasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = resetPasswordSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid input.",
    };
  }
  try {
    await resetPasswordWithToken(parsed.data.token, parsed.data.password);
    return { ok: true, message: "Password updated. You can now sign in." };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Reset failed.",
    };
  }
}

export async function changePasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, message: "Not authenticated." };

  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid input.",
    };
  }
  try {
    await changePassword(
      session.user.id,
      parsed.data.currentPassword,
      parsed.data.newPassword,
    );
    return { ok: true, message: "Password changed successfully." };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Change failed.",
    };
  }
}
