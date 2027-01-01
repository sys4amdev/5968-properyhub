import type { Metadata } from "next";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Services" };

const services = [
  "Property Sales",
  "Property Leasing",
  "Commercial Property",
  "Land Sales",
  "Real Estate Advisory",
  "Investment Opportunities",
];

export default function ServicesPage() {
  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-semibold tracking-tight">Services</h1>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((service) => (
          <li key={service}>
            <Card>
              <CardHeader>
                <CardTitle>{service}</CardTitle>
              </CardHeader>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
