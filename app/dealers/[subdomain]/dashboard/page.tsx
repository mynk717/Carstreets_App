import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { checkWeeklyContentLimit } from '@/lib/content-limits';
import Link from 'next/link';
import { Car, DollarSign, BarChart3, CheckSquare, Plus, TrendingUp, Calendar } from 'lucide-react';

async function getDealerStats(subdomain: string) {
  const dealerWithStats = await prisma.dealer.findUnique({
    where: { subdomain },
    include: {
      _count: {
        select: { cars: true, contentCalendar: true },
      },
      cars: {
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          title: true,
          brand: true,
          model: true,
          year: true,
          price: true,
          images: true,
          createdAt: true,
        }
      }
    },
  });

  if (!dealerWithStats) return null;

  return {
    dealer: dealerWithStats,
    totalCars: dealerWithStats._count.cars,
    totalContent: dealerWithStats._count.contentCalendar,
    plan: dealerWithStats.plan,
    status: dealerWithStats.subscriptionStatus,
    recentCars: dealerWithStats.cars,
  };
}

export default async function DealerDashboardPage({
  params,
}: {
  params: Promise<{ subdomain: string }>;
}) {
  const { subdomain } = await params;
  const stats = await getDealerStats(subdomain);

  if (!stats) {
    notFound();
  }

  // ✅ Get AI content credits
  const usage = await checkWeeklyContentLimit(stats.dealer.id);
  const creditsLeft = usage.limit === 999999 ? 'Unlimited' : usage.limit - usage.used;

  return (
    <div className="space-y-6 sm:space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">Dashboard Overview</h1>
        <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mt-1">
          Welcome back! Here's a snapshot of your dealership's performance.
        </p>
      </div>

      {/* ✅ Stat Cards Grid (2 cols on mobile, 4 on desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
        {/* Total Cars */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-4 sm:p-6 border border-gray-200 dark:border-gray-700">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-gray-600 dark:text-gray-400 text-xs sm:text-sm font-medium mb-1">Total Cars Listed</p>
              <p className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">{stats.totalCars}</p>
            </div>
            <div className="bg-blue-500 p-2 sm:p-3 rounded-xl shrink-0">
              <Car className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </div>
          </div>
        </div>

        {/* Content Items */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-4 sm:p-6 border border-gray-200 dark:border-gray-700">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-gray-600 dark:text-gray-400 text-xs sm:text-sm font-medium mb-1">Content Items</p>
              <p className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">{stats.totalContent}</p>
            </div>
            <div className="bg-green-500 p-2 sm:p-3 rounded-xl shrink-0">
              <Calendar className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </div>
          </div>
        </div>

        {/* Subscription Plan */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-4 sm:p-6 border border-gray-200 dark:border-gray-700">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-gray-600 dark:text-gray-400 text-xs sm:text-sm font-medium mb-1">Subscription Plan</p>
              <p className="text-xl sm:text-3xl font-bold text-gray-900 dark:text-white capitalize truncate">{stats.plan}</p>
            </div>
            <div className="bg-purple-500 p-2 sm:p-3 rounded-xl shrink-0">
              <CheckSquare className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </div>
          </div>
        </div>

        {/* ✅ AI Credits Card */}
        <div className="bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 rounded-xl shadow-sm p-4 sm:p-6 border border-purple-200 dark:border-purple-800">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs sm:text-sm text-purple-700 dark:text-purple-300 font-medium mb-1">AI Content Credits</p>
              <p className="text-xl sm:text-3xl font-bold text-purple-900 dark:text-white truncate">{creditsLeft}</p>
              <p className="text-[11px] sm:text-xs text-purple-600 dark:text-purple-400 mt-1 truncate">
                {usage.limit === 999999 ? 'Unlimited' : `${usage.used}/${usage.limit} used this week`}
              </p>
            </div>
            <div className="bg-purple-500 p-2 sm:p-3 rounded-xl shrink-0">
              <BarChart3 className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Recent Cars */}
        <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-xl shadow-sm p-4 sm:p-6 border border-gray-200 dark:border-gray-700 min-w-0">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Recent Cars</h2>
            <Link 
              href={`/dealers/${subdomain}/dashboard/cars`}
              className="text-blue-600 hover:text-blue-700 text-sm font-medium shrink-0"
            >
              View All →
            </Link>
          </div>
          {stats.recentCars.length === 0 ? (
            <p className="text-center text-gray-500 dark:text-gray-400 py-12">No cars added yet. Add your first car!</p>
          ) : (
            <div className="space-y-3">
              {stats.recentCars.map((car) => (
                <div key={car.id} className="flex items-center gap-3 sm:gap-4 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition min-w-0">
                  {Array.isArray(car.images) && car.images.length > 0 && (
                    <img 
                      src={car.images[0] as string} 
                      alt={car.title} 
                      className="w-14 h-14 sm:w-16 sm:h-16 object-cover rounded-lg shrink-0"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-sm sm:text-base text-gray-900 dark:text-white truncate">{car.title}</h3>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 truncate">
                      {car.brand} {car.model} • {car.year}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-sm sm:text-base text-blue-700 dark:text-blue-400">₹{Number(car.price).toLocaleString()}</p>
                    <Link 
                      href={`/dealers/${subdomain}/cars/${car.id}/edit`}
                      className="text-xs text-blue-600 hover:text-blue-700 mt-1 inline-block py-0.5"
                    >
                      Edit
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-4 sm:p-6 border border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Quick Actions</h2>
          <div className="space-y-3">
            <Link 
              href={`/dealers/${subdomain}/cars/new`}
              className="w-full flex items-center gap-3 p-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition min-h-[44px]"
            >
              <Plus className="w-5 h-5 shrink-0" />
              <span>Add New Car</span>
            </Link>
            <Link 
              href={`/dealers/${subdomain}/dashboard/content`}
              className="w-full flex items-center gap-3 p-3 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition min-h-[44px]"
            >
              <TrendingUp className="w-5 h-5 shrink-0" />
              <span>Content Studio</span>
            </Link>
            <Link 
              href={`/dealers/${subdomain}/dashboard/cars`}
              className="w-full flex items-center gap-3 p-3 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition"
            >
              <Car className="w-5 h-5" />
              <span>Manage Cars</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
