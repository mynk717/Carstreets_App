'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react'; // ✅ Added useEffect
import { Menu, X, LayoutDashboard, Car, BarChart3, Settings, LogOut, Calendar, MessageSquare, ShoppingCart } from 'lucide-react';
import { Dealer } from '@prisma/client';

export function DashboardSidebar({ dealer }: { dealer: Dealer }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0); // ✅ Added

  // ✅ Added: Fetch unread count
  useEffect(() => {
    const fetchUnreadCount = async () => {
      try {
        const response = await fetch(`/api/dealers/${dealer.subdomain}/whatsapp/unread-count`);
        const data = await response.json();
        setUnreadCount(data.count || 0);
      } catch (error) {
        console.error('Failed to fetch unread count:', error);
      }
    };

    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 30000);

    return () => clearInterval(interval);
  }, [dealer.subdomain]);

  const navItems = [
    { href: `/dealers/${dealer.subdomain}/dashboard`, icon: LayoutDashboard, label: 'Overview' },
    { href: `/dealers/${dealer.subdomain}/dashboard/cars`, icon: Car, label: 'My Cars' },
    { href: `/dealers/${dealer.subdomain}/dashboard/content`, icon: BarChart3, label: 'Content Studio' },
    { href: `/dealers/${dealer.subdomain}/dashboard/calendar`, icon: Calendar, label: 'Content Calendar' },
    { href: `/dealers/${dealer.subdomain}/dashboard/whatsapp`, icon: MessageSquare, label: 'WhatsApp' },
    { href: `/dealers/${dealer.subdomain}/dashboard/whatsapp/inbox`, icon: MessageSquare, label: 'WhatsApp Inbox', badge: true }, // ✅ Added
    { href: `/dealers/${dealer.subdomain}/dashboard/settings`, icon: Settings, label: 'Settings' },
    { href: `/dealers/${dealer.subdomain}/dashboard/catalog`, icon: ShoppingCart, label: 'Product Catalog' },
  ];

  return (
    <>
      {/* Mobile menu button */}
      <button
        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        className="lg:hidden fixed top-2.5 left-3 z-50 w-10 h-10 flex items-center justify-center bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700"
        aria-label="Toggle menu"
      >
        {mobileMenuOpen ? (
          <X className="w-5 h-5 text-gray-700 dark:text-gray-300" />
        ) : (
          <Menu className="w-5 h-5 text-gray-700 dark:text-gray-300" />
        )}
      </button>

      {/* Overlay for mobile */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-40"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
        lg:translate-x-0
        fixed lg:relative
        inset-y-0 left-0
        z-50 lg:z-0
        w-64 flex-shrink-0
        bg-white dark:bg-gray-800
        border-r border-gray-200 dark:border-gray-700
        flex flex-col
        transition-transform duration-300 ease-in-out
      `}>
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between gap-2">
          <Link href={`/dealers/${dealer.subdomain}/dashboard`} className="flex items-center gap-3 min-w-0 flex-1" onClick={() => setMobileMenuOpen(false)}>
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center shrink-0">
              <span className="text-white font-bold text-xl">{(dealer.businessName || dealer.name || 'D').charAt(0).toUpperCase()}</span>
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-md font-bold text-gray-900 dark:text-white truncate">{dealer.businessName || dealer.name}</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">{dealer.plan} Plan</p>
            </div>
          </Link>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-6 px-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors group ${
                pathname === item.href || (item.badge && pathname.includes('/whatsapp/inbox'))
                  ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/50 dark:text-blue-400'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
              }`}
            >
              <item.icon className="w-5 h-5 flex-shrink-0" />
              <span className="font-medium text-sm">{item.label}</span>
              {/* ✅ Added: Unread badge */}
              {item.badge && unreadCount > 0 && (
                <span className="ml-auto bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </Link>
          ))}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <Link 
            href="/api/auth/signout" 
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-red-50 dark:hover:bg-red-900/50 hover:text-red-600 dark:hover:text-red-400 transition-colors w-full"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-medium text-sm">Sign Out</span>
          </Link>
        </div>
      </aside>
    </>
  );
}
