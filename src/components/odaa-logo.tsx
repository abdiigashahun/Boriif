import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function OdaaLogo({ className, ...props }: ComponentProps<"svg">) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn("size-7 shrink-0", className)}
      {...props}
    >
      {/* Wide overarching Odaa sycamore canopy */}
      <path
        d="M12 33C6.5 33 4 28.5 6.5 24C8 21.2 10.8 19.6 13.5 19.2C14.8 13.6 20 10 26 10.5C28 8.4 30.8 7.5 33.6 8C37.2 8.6 39.8 10.6 41.2 13C45.8 12.2 50.8 14.8 52.6 19.4C56.2 20.4 59 23.6 58.6 27.6C58.2 31.2 55 33.4 51 33.4C45.5 33.4 41.5 31.8 37.5 31.8C34.2 31.8 30 31.8 26.5 31.8C22 31.8 17.5 33 12 33Z"
        className="fill-emerald-700 dark:fill-emerald-500"
      />
      {/* Canopy inner highlight */}
      <path
        d="M18 23.5C19.5 17.5 25.5 14 32 14C38.5 14 44.5 17.5 46 23.5"
        stroke="currentColor"
        strokeOpacity="0.16"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Trunk, spreading canopy branches, and roots */}
      <path
        d="M20 53C24.5 51.5 27.5 49.5 28.5 44.5L29 36.5L21 29.5M44 53C39.5 51.5 36.5 49.5 35.5 44.5L35 36.5L43 29.5M32 52V28"
        className="stroke-primary"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Ground line beneath the Odaa shade */}
      <path
        d="M14 54.5H50"
        className="stroke-primary/60"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
