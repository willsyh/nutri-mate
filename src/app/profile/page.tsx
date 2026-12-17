import type { Metadata } from "next";

import { AppHeader } from "@/components/AppHeader";

import { ProfileClient } from "./ProfileClient";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <div>
      <AppHeader title="Profile" subtitle="Your details, settings and data." />
      <ProfileClient />
    </div>
  );
}
