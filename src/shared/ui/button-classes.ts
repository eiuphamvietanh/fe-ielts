import { cn } from "../lib/cn";

const variantStyles = {
    primary: "bg-accent text-inverse hover:bg-accent-hover",
    secondary: "bg-accent-soft text-accent hover:bg-line",
    outline: "border border-line-strong bg-panel text-ink hover:border-ink",
    light: "bg-white text-ink hover:bg-accent-soft",
    danger: "bg-danger text-inverse hover:bg-danger-hover",
};

const sizeStyles = {
    sm: "min-h-9 px-3 text-body-sm",
    md: "min-h-11 px-5 text-body-sm",
    lg: "min-h-14 px-8 text-body-sm tracking-wider uppercase",
};

export type Variant = keyof typeof variantStyles;
export type Size = keyof typeof sizeStyles;

// Use this to make a link look like a button: <Link className={buttonClasses()} />
export function buttonClasses({
    variant = "primary",
    size = "md",
    className,
}: { variant?: Variant; size?: Size; className?: string } = {}) {
    return cn(
        "inline-flex items-center justify-center gap-2 rounded-control font-semibold",
        "transition ease-standard disabled:cursor-not-allowed disabled:opacity-50",
        variantStyles[variant],
        sizeStyles[size],
        className
    );
}
