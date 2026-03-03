import { twMerge } from "tailwind-merge";

type ClassValue = string | undefined | null | false | Record<string, boolean> | ClassValue[];

function clsx(...inputs: ClassValue[]): string {
  return inputs
    .flat(Infinity as 1)
    .filter((x): x is string | Record<string, boolean> => !!x)
    .map((x) =>
      typeof x === "string"
        ? x
        : Object.entries(x)
            .filter(([, v]) => v)
            .map(([k]) => k)
            .join(" ")
    )
    .join(" ");
}

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(...inputs));
}
