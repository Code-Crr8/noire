import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        filled: "bg-[var(--primary)] text-[var(--on-primary)] hover:bg-[var(--primary)]/90",
        elevated: "bg-[var(--primary)] text-[var(--on-primary)] hover:bg-[var(--primary)]/90 shadow-lg",
        'filled-tonal': "bg-[var(--primary-container)] text-[var(--on-primary-container)] hover:bg-[var(--primary-container)]/80",
        outlined: "border border-[var(--outline)] bg-transparent hover:bg-[var(--secondary-container)] hover:text-[var(--on-secondary-container)]",
        text: "text-[var(--primary)] hover:bg-[var(--secondary-container)] hover:text-[var(--on-secondary-container)]",
        destructive: "bg-[var(--error)] text-[var(--on-error)] hover:bg-[var(--error)]/90",
        tertiary: "bg-[var(--tertiary-container)] text-[var(--on-tertiary-container)] hover:bg-[var(--tertiary-container)]/80",
        link: "text-[var(--primary)] underline-offset-4 hover:underline",
      },
            size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 px-3",
        lg: "h-11 px-8",
        icon: "h-10 w-10",
        xs: "h-8 px-2",
        xl: "h-12 px-10",
      },
      cornerStyle: {
        round: "rounded-full",
        square: "rounded-none",
        custom: "rounded-md",
      },
    },
    defaultVariants: {
      variant: "filled",
      size: "default",
      cornerStyle: "custom",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  // Note that the props here (variant, size, cornerStyle) now have the correct types
  ({ className, variant, size, cornerStyle, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"

    // REMOVE the mapping functions, they are no longer needed
    /*
    const mapSizeToCva = ...
    const mapCornerStyleToCva = ...
    const cvaSize = ...
    const cvaCornerStyle = ...
    */

    return (
      <Comp
        // The call to buttonVariants is now much cleaner
        className={cn(buttonVariants({ variant, size, cornerStyle }), className)}
        ref={ref}
        {...props}
      />
    )
  },
)
Button.displayName = "Button"

export { Button, buttonVariants }