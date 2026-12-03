import * as React from "react"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-12 w-full min-w-0 rounded-xl border border-neutral-800 bg-neutral-950/60 px-4 text-base text-white outline-none transition-all duration-200 placeholder:text-slate-500 hover:border-neutral-700 focus-visible:border-neutral-600 focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
}

export { Input }
