import type { ButtonHTMLAttributes } from "react";
import { buttonClasses, type Size, type Variant } from "./button-classes";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: Variant;
    size?: Size;
    loading?: boolean;
}

export function Button({
    variant,
    size,
    loading = false,
    disabled,
    className,
    children,
    type = "button",
    ...props
}: ButtonProps) {
    return (
        <button
            type={type}
            disabled={disabled || loading}
            aria-busy={loading || undefined}
            className={buttonClasses({ variant, size, className })}
            {...props}
        >
            {loading && (
                <span
                    aria-hidden
                    className="size-4 animate-spin rounded-pill border-2 border-current border-t-transparent"
                />
            )}
            {children}
        </button>
    );
}
