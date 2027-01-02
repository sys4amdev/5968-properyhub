"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { saveProperty } from "@/lib/actions/properties";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { PROPERTY_TYPES, PROVINCES } from "@/lib/constants/property";
import { formatLabel } from "./format";
import {
  propertySchema,
  STATUSES,
  type PropertyInput,
  type PropertyValues,
} from "./schema";

type Props = { id: string | null; values: PropertyInput; slugLocked?: boolean };

export function PropertyForm({ id, values, slugLocked }: Props) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const {
    register,
    handleSubmit,
    control,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<PropertyInput, unknown, PropertyValues>({
    resolver: zodResolver(propertySchema),
    defaultValues: values,
  });
  const [category, pricingMode] = useWatch({
    control,
    name: ["category", "pricingMode"],
  });

  const onSubmit = handleSubmit(async () => {
    // The server validates the raw form strings again.
    const result = await saveProperty(id, getValues());
    setMessage(result.error ?? "Saved");
    if (!id && result.id) router.push(`/dashboard/properties/${result.id}`);
  });

  const field = (
    name: keyof PropertyInput,
    label: string,
    options?: readonly string[],
    readOnly?: boolean,
  ) => (
    <div className="grid content-start gap-1">
      <Label htmlFor={name}>{label}</Label>
      {options ? (
        <NativeSelect
          id={name}
          aria-invalid={!!errors[name]}
          {...register(name)}
        >
          {options.map((option) => (
            <NativeSelectOption key={option} value={option}>
              {name === "province"
                ? option
                : option
                  ? formatLabel(option)
                  : "Not applicable"}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      ) : (
        <Input
          id={name}
          readOnly={readOnly}
          aria-invalid={!!errors[name]}
          {...register(name)}
        />
      )}
      <p className="text-sm text-destructive">{errors[name]?.message}</p>
    </div>
  );

  return (
    <form
      onSubmit={onSubmit}
      className="grid max-w-3xl gap-3 sm:grid-cols-2"
      noValidate
    >
      {field("title", "Title")}
      {field("slug", "Slug (blank to generate)", undefined, slugLocked)}
      <div className="grid gap-1 sm:col-span-2">
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" rows={6} {...register("description")} />
        <p className="text-sm text-destructive">
          {errors.description?.message}
        </p>
      </div>
      {field("category", "Category", Object.keys(PROPERTY_TYPES))}
      {field("type", "Type", PROPERTY_TYPES[category])}
      {field("status", "Status", STATUSES)}
      {field("pricingMode", "Pricing", ["exact", "range", "on_request"])}
      {pricingMode === "exact" && field("price", "Price (PGK)")}
      {pricingMode === "range" && (
        <>
          {field("minPrice", "Minimum (PGK)")}
          {field("maxPrice", "Maximum (PGK)")}
        </>
      )}
      {field("leasePeriod", "Lease period", ["", "week", "month", "year"])}
      {field("bedrooms", "Bedrooms")}
      {field("bathrooms", "Bathrooms")}
      {field("parkingSpaces", "Parking spaces")}
      {field("landSize", "Land size (m²)")}
      {field("buildingSize", "Building size (m²)")}
      {field("address", "Address")}
      {field("city", "City or town")}
      {field("province", "Province", PROVINCES)}
      {field("latitude", "Latitude")}
      {field("longitude", "Longitude")}
      {field("mapsUrl", "Google Maps link")}
      {field("youtubeUrl", "YouTube link")}
      {field("seoTitle", "SEO title (optional)")}
      {field("seoDescription", "SEO description (optional)")}
      <div className="flex items-center gap-3 sm:col-span-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving…" : "Save"}
        </Button>
        <p role="status" className="text-sm">
          {message}
        </p>
      </div>
    </form>
  );
}
