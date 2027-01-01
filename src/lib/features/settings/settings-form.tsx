"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { saveSettings } from "@/lib/actions/settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SETTING_FIELDS } from "./schema";

export function SettingsForm({ values }: { values: Record<string, string> }) {
  const [pending, start] = useTransition();

  return (
    // Submitting by hand keeps the typed values if the server rejects them.
    <form
      className="grid w-full max-w-2xl gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        const input = Object.fromEntries(
          new FormData(event.currentTarget),
        ) as Record<string, string>;
        start(async () => {
          const result = await saveSettings(input).catch(() => ({
            error: "Could not save",
          }));
          if (result.error) toast.error(result.error);
          else toast.success("Settings saved");
        });
      }}
    >
      {SETTING_FIELDS.map(([name, label, type, max]) => (
        <div key={name} className="grid gap-1">
          <Label htmlFor={name}>{label}</Label>
          {type === "textarea" ? (
            <Textarea
              id={name}
              name={name}
              maxLength={max}
              defaultValue={values[name]}
            />
          ) : (
            <Input
              id={name}
              name={name}
              type={type}
              maxLength={max}
              defaultValue={values[name]}
            />
          )}
        </div>
      ))}
      <Button type="submit" disabled={pending} className="justify-self-start">
        {pending ? "Saving…" : "Save settings"}
      </Button>
    </form>
  );
}
