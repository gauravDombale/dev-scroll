"use client";

import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";
import { UserCircle } from "lucide-react";

const clerkEnabled = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

export default function AuthControls() {
  if (!clerkEnabled) {
    return (
      <button className="profile-button" type="button">
        <UserCircle aria-hidden="true" size={17} />
        <span>Local</span>
      </button>
    );
  }

  return <ClerkAuthControls />;
}

function ClerkAuthControls() {
  return (
    <>
      <Show when="signed-out">
        <div className="auth-button-group">
          <SignInButton mode="modal">
            <button className="profile-button" type="button">
              <UserCircle aria-hidden="true" size={17} />
              <span>Sign in</span>
            </button>
          </SignInButton>
          <SignUpButton mode="modal">
            <button className="profile-button secondary" type="button">
              <span>Sign up</span>
            </button>
          </SignUpButton>
        </div>
      </Show>
      <Show when="signed-in">
        <div className="user-button-wrap">
          <UserButton />
        </div>
      </Show>
    </>
  );
}
