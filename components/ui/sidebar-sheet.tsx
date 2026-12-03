"use client"

/**
 * The sidebar as a drawer, for phones. Split from sidebar.tsx and loaded only
 * on small screens, so desktop pages don't download the dialog behind it.
 */
import type * as React from "react"

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"

export default function SidebarSheet({
  open,
  onOpenChange,
  side,
  dir,
  width,
  children,
  ...props
}: Omit<React.ComponentProps<"div">, "dir"> & {
  open: boolean
  onOpenChange: (open: boolean) => void
  side: "left" | "right"
  dir?: string
  width: string
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange} {...props}>
      <SheetContent
        dir={dir}
        data-sidebar="sidebar"
        data-slot="sidebar"
        data-mobile="true"
        className="w-(--sidebar-width) bg-sidebar p-0 text-sidebar-foreground [&>button]:hidden"
        style={
          {
            "--sidebar-width": width,
          } as React.CSSProperties
        }
        side={side}
      >
        <SheetHeader className="sr-only">
          <SheetTitle>Sidebar</SheetTitle>
          <SheetDescription>Displays the mobile sidebar.</SheetDescription>
        </SheetHeader>
        <div className="flex h-full w-full flex-col">{children}</div>
      </SheetContent>
    </Sheet>
  )
}
