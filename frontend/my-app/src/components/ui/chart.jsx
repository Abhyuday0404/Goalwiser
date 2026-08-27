import * as React from "react"
import { cn } from "@/lib/utils"

const ChartContainer = React.forwardRef(({ className, children, config, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn("flex aspect-video justify-center text-xs", className)}
      {...props}
    >
      {children}
    </div>
  )
})
ChartContainer.displayName = "ChartContainer"

const ChartTooltip = React.forwardRef(({ active, payload, label, content, ...props }, ref) => {
  if (content && active && payload) {
    return React.cloneElement(content, { active, payload, label, ...props })
  }
  return null
})
ChartTooltip.displayName = "ChartTooltip"

const ChartTooltipContent = React.forwardRef(({ active, payload, label, className, indicator = "dot" }, ref) => {
  if (!active || !payload || !payload.length) return null

  return (
    <div
      ref={ref}
      className={cn(
        "grid min-w-[8rem] items-start gap-1.5 rounded-xl border border-outline-variant bg-surface p-3 text-xs shadow-xl backdrop-blur-md",
        className
      )}
    >
      <div className="font-bold text-on-surface border-b border-outline-variant/30 pb-1">{label}</div>
      <div className="grid gap-1.5">
        {payload.map((item, index) => (
          <div key={index} className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              {indicator === "dot" && (
                <div
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: item.color || item.fill || item.stroke }}
                />
              )}
              <span className="text-on-surface-variant font-medium">{item.name || item.dataKey}</span>
            </div>
            <span className="font-bold text-on-surface">{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
})
ChartTooltipContent.displayName = "ChartTooltipContent"

const ChartLegend = React.forwardRef(({ content, payload }, ref) => {
  if (content) {
    return React.cloneElement(content, { payload })
  }
  return null
})
ChartLegend.displayName = "ChartLegend"

const ChartLegendContent = React.forwardRef(({ payload, className }, ref) => {
  if (!payload || !payload.length) return null

  return (
    <div ref={ref} className={cn("flex items-center justify-center gap-4 pt-3 text-xs font-semibold", className)}>
      {payload.map((item, index) => (
        <div key={index} className="flex items-center gap-1.5">
          <div
            className="h-2.5 w-2.5 rounded-sm"
            style={{ backgroundColor: item.color }}
          />
          <span className="text-on-surface">{item.value}</span>
        </div>
      ))}
    </div>
  )
})
ChartLegendContent.displayName = "ChartLegendContent"

export {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
}
