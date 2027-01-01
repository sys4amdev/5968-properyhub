"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { createAdmin } from "@/lib/actions/admins";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { adminSchema, type AdminInput } from "./admin-schema";

export function AddAdminForm() {
  const [message, setMessage] = useState("");
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AdminInput>({
    resolver: zodResolver(adminSchema),
    defaultValues: { username: "", password: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setMessage("");
    const { error } = await createAdmin(values);
    if (!error) reset();
    setMessage(error ?? "Admin created");
  });

  return (
    <form onSubmit={onSubmit} className="grid max-w-sm gap-3" noValidate>
      <div className="grid gap-1">
        <Label htmlFor="username">Username</Label>
        <Input
          id="username"
          autoComplete="off"
          aria-invalid={!!errors.username}
          {...register("username")}
        />
        <p className="text-sm text-destructive">{errors.username?.message}</p>
      </div>
      <div className="grid gap-1">
        <Label htmlFor="password">Temporary password</Label>
        <Input
          id="password"
          type="password"
          autoComplete="new-password"
          aria-invalid={!!errors.password}
          {...register("password")}
        />
        <p className="text-sm text-destructive">{errors.password?.message}</p>
      </div>
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Adding…" : "Add Admin"}
      </Button>
      <p role="status" className="text-sm">
        {message}
      </p>
    </form>
  );
}
