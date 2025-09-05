import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        filled: "bg-[var(--primary)] text-[var(--on-primary)] hover:bg-[var(--primary)]/90",
        elevated: "bg-[var(--primary)] text-[var(--on-primary)] hover:bg-[var(--primary)]/90 shadow-lg",
        'filled-tonal': "bg-[var(--secondary)] text-[var(--on-secondary)] hover:bg-[var(--secondary)]/80",
        outlined: "border border-[var(--outline)] bg-[var(--background)] hover:bg-[var(--secondary)] hover:text-[var(--on-secondary)]",
        text: "hover:bg-[var(--secondary)] hover:text-[var(--on-secondary)]",
        destructive: "bg-[var(--error)] text-[var(--on-error)] hover:bg-[var(--error)]/90",
        tertiary: "bg-[var(--tertiary)] text-[var(--on-tertiary)] hover:bg-[var(--tertiary)]/80 border border-[var(--outline)]",
        link: "text-[var(--primary)] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3",
        lg: "h-11 rounded-md px-8",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "filled",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  },
)
Button.displayName = "Button"

export { Button, buttonVariants }
