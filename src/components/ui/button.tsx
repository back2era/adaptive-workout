import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

// Based on the shadcn Button variant pattern.
export const buttonVariants = cva("button", {
  variants: { variant: { primary: "primary", secondary: "secondary", quiet: "quiet", danger: "danger" } },
  defaultVariants: { variant: "primary" },
});

export function Button({ variant, className, type = "button", ...props }: ComponentProps<"button"> & VariantProps<typeof buttonVariants>) {
  return <button type={type} className={twMerge(clsx(buttonVariants({ variant }), className))} {...props} />;
}
