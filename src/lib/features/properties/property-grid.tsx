import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatLabel, formatPrice } from "./format";
import type { PropertyCardData } from "./queries";

export function PropertyGrid({ items }: { items: PropertyCardData[] }) {
  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <li key={item.id}>
          <Link
            href={`/properties/${item.slug}`}
            className="block h-full rounded-xl focus-visible:outline-2"
          >
            <Card className="h-full overflow-hidden pt-0 transition-shadow hover:shadow-lg">
              <div className="relative aspect-4/3 bg-muted">
                {item.imageUrl && (
                  <Image
                    src={item.imageUrl}
                    alt={item.imageAlt || item.title}
                    fill
                    className="object-cover"
                    sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  />
                )}
              </div>
              <CardContent className="grid gap-2">
                <div className="flex gap-2">
                  <Badge>{formatLabel(item.status)}</Badge>
                  {item.featured && <Badge variant="outline">Featured</Badge>}
                </div>
                <h3 className="font-semibold">{item.title}</h3>
                <p className="text-sm text-muted-foreground">
                  {[item.city, item.province].filter(Boolean).join(", ")}
                </p>
                <p className="font-medium">{formatPrice(item)}</p>
              </CardContent>
            </Card>
          </Link>
        </li>
      ))}
    </ul>
  );
}
