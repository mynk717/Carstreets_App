"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { LayoutDashboard, Car, BarChart3, MessageSquare, Settings } from "lucide-react"

export function MobileBottomNav({ subdomain }: { subdomain: string }) {
  const pathname = usePathname()

  const base = `/dealers/${subdomain}/dashboard`
  const navItems = [
    { 
      href: base, 
      icon: LayoutDashboard, 
      label: "Home",
      matchExact: true,
    },
    { 
      href: `${base}/cars`, 
      icon: Car, 
      label: "Cars",
      matchExact: false,
    },
    { 
      href: `${base}/content`, 
      icon: BarChart3, 
      label: "Content",
      matchExact: false,
    },
    { 
      href: `${base}/whatsapp`, 
      icon: MessageSquare, 
      label: "WhatsApp",
      matchExact: false,
    },
    { 
      href: `${base}/settings`, 
      icon: Settings, 
      label: "Settings",
      matchExact: false,
    },
  ]

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/95 dark:bg-gray-800/95 backdrop-blur border-t border-gray-200 dark:border-gray-700 z-[60] pb-[env(safe-area-inset-bottom)]">
      <div className="flex items-center justify-around">
        {navItems.map((item) => {
          const isActive = item.matchExact
            ? pathname === item.href
            : pathname.startsWith(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-1 px-1 py-2.5 flex-1 min-w-0 min-h-[56px] transition-colors ${
                isActive
                  ? "text-blue-600 dark:text-blue-400"
                  : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
              }`}
            >
              <item.icon className="w-5 h-5 shrink-0" />
              <span className="text-[11px] font-medium truncate max-w-full">{item.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
