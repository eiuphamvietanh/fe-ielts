import { extendTailwindMerge } from "tailwind-merge";

// Teach tailwind-merge about our custom font-size tokens from index.css.
// Without this, it thinks "text-body-sm" is a text COLOR and removes "text-white".
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        { text: ["caption", "body-sm", "body", "passage", "title", "heading", "display", "hero"] },
      ],
    },
  },
});

// Joins class names and resolves Tailwind conflicts (the last one wins).
export function cn(...classes: (string | false | null | undefined)[]) {
  return twMerge(classes.filter(Boolean).join(" "));
}