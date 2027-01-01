export const formatDate = (value: Date) =>
  new Intl.DateTimeFormat("en-PG", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Pacific/Port_Moresby",
  }).format(value);
