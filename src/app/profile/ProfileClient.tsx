"use client";

import { ChevronRight, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { ACTIVITY_LABELS, GOAL_LABELS, targetsForProfile } from "@/lib/nutrition";
import { actions, useAppState } from "@/lib/store";
import type { UserProfile } from "@/types/user";
import { formatNumber, NA } from "@/utils/format";

export const DISCLAIMER =
  "NutriMate provides general nutrition information for educational purposes and should not replace advice from a qualified healthcare or nutrition professional.";

const EMPTY_PROFILE: UserProfile = {
  name: "",
  age: null,
  gender: null,
  heightCm: null,
  weightKg: null,
  activityLevel: "moderate",
  goal: "maintain",
  bodyFatPct: null,
  waistCm: null,
};

export function ProfileClient() {
  const { hydrated, profile } = useAppState();
  if (!hydrated) return <Skeleton className="h-80 rounded-3xl" />;
  return <ProfileView key={profile?.name ?? ""} profile={profile} />;
}

function ProfileView({ profile }: { profile: UserProfile | null }) {
  const [name, setName] = useState(profile?.name ?? "");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const { targets, personalized } = targetsForProfile(profile);

  function saveName(e: FormEvent) {
    e.preventDefault();
    actions.saveProfile({ ...(profile ?? EMPTY_PROFILE), name: name.trim().slice(0, 40) });
    toast.success("Name saved");
  }

  const rows: [string, string][] = [
    ["Age", profile?.age ? `${profile.age} years` : NA],
    ["Height", profile?.heightCm ? `${formatNumber(profile.heightCm)} cm` : NA],
    ["Weight", profile?.weightKg ? `${formatNumber(profile.weightKg)} kg` : NA],
    ["Activity", profile ? ACTIVITY_LABELS[profile.activityLevel].label : NA],
    ["Goal", profile ? GOAL_LABELS[profile.goal] : NA],
    ["Daily target", `${formatNumber(targets.calories, 0)} kcal${personalized ? "" : " (default)"}`],
  ];

  return (
    <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
      <div className="space-y-4">
        <form onSubmit={saveName} className="rounded-3xl bg-card p-5 ring-1 ring-border">
          <label htmlFor="profile-name" className="text-base font-semibold">
            Your name
          </label>
          <p className="text-sm text-muted-foreground">Used for your greeting on Home.</p>
          <div className="mt-3 flex gap-2">
            <input
              id="profile-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
              autoComplete="given-name"
              placeholder="First name"
              className="h-11 min-w-0 flex-1 rounded-xl border border-input bg-background px-3.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
            />
            <Button type="submit" size="lg" className="h-11">
              Save
            </Button>
          </div>
        </form>

        <section aria-labelledby="body-summary" className="rounded-3xl bg-card p-5 ring-1 ring-border">
          <h2 id="body-summary" className="text-base font-semibold">
            Body &amp; goal
          </h2>
          <dl className="mt-3 divide-y divide-border text-sm">
            {rows.map(([k, v]) => (
              <div key={k} className="flex justify-between py-2">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="font-medium tabular">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-3 flex flex-col gap-1">
            {[
              ["/body", "Update body analysis"],
              ["/plan", "Change my plan"],
              ["/progress", "Goals & progress"],
            ].map(([href, label]) => (
              <Link key={href} href={href} className="flex items-center justify-between rounded-xl px-2 py-2 text-sm font-medium text-primary hover:bg-accent">
                {label} <ChevronRight className="size-4" aria-hidden />
              </Link>
            ))}
          </div>
        </section>
      </div>

      <div className="space-y-4">
        <section aria-labelledby="disclaimer" className="rounded-3xl bg-accent p-5">
          <h2 id="disclaimer" className="flex items-center gap-2 text-base font-semibold text-accent-foreground">
            <ShieldCheck className="size-5" aria-hidden /> Health disclaimer
          </h2>
          <p className="mt-2 text-sm leading-relaxed">{DISCLAIMER}</p>
        </section>

        <section aria-labelledby="your-data" className="rounded-3xl bg-card p-5 ring-1 ring-border">
          <h2 id="your-data" className="text-base font-semibold">
            Your data
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Your profile, meals, goals and weigh-ins are stored only in this browser. Nothing is sent to a server except
            product lookups and questions you ask NutriMate.
          </p>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Product data comes from{" "}
            <a href="https://world.openfoodfacts.org" target="_blank" rel="noreferrer" className="underline">
              Open Food Facts
            </a>
            , a free, collaborative database (ODbL).
          </p>
          <Button variant="destructive" className="mt-4" onClick={() => setConfirmOpen(true)}>
            Delete all my data
          </Button>
        </section>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete all your data?</DialogTitle>
            <DialogDescription>
              This removes your profile, meals, goals, weigh-ins and history from this browser. It can&apos;t be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Keep my data</DialogClose>
            <Button
              variant="destructive"
              onClick={() => {
                actions.resetAll();
                setConfirmOpen(false);
                toast.success("All data deleted");
              }}
            >
              Delete everything
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
