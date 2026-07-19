import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Shirt, FolderTree, ShoppingCart, Users, Tag, Gift,
  Home as HomeIcon, HelpCircle, Settings as SettingsIcon, Image as ImageIcon,
  LogOut, ExternalLink, Award, MapPin,
} from 'lucide-react';
import { useAdminAuth } from '../AdminAuthContext';

const NAV = [
  { to: '/admin',              label: 'Dashboard',       icon: LayoutDashboard, end: true },
  { to: '/admin/products',     label: 'Products',        icon: Shirt },
  { to: '/admin/categories',   label: 'Categories',      icon: FolderTree },
  { to: '/admin/orders',       label: 'Orders',          icon: ShoppingCart },
  { to: '/admin/tracking',     label: 'Order Tracking',  icon: MapPin },
  { to: '/admin/customers',    label: 'Customers',       icon: Users },
  { to: '/admin/promo-codes',  label: 'Promo Codes',     icon: Tag },
  { to: '/admin/bundle-offers',label: 'Bundle Offers',   icon: Gift },
  { to: '/admin/homepage',     label: 'Homepage Editor', icon: HomeIcon },
  { to: '/admin/faqs',         label: 'FAQ Manager',     icon: HelpCircle },
  { to: '/admin/site-settings',label: 'Site Settings',   icon: SettingsIcon },
  { to: '/admin/loyalty',      label: 'Loyalty Program', icon: Award },
  { to: '/admin/media',        label: 'Media Library',   icon: ImageIcon },
];

export default function AdminLayout() {
  const { user, signOut } = useAdminAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-zinc-50 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-zinc-900 text-zinc-200 flex flex-col fixed inset-y-0 left-0 z-30">
        <div className="px-6 py-5 border-b border-zinc-800">
          <div className="font-black tracking-tight text-xl text-white">
            URBAN <span className="text-amber-500">X</span>
          </div>
          <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mt-1">
            Admin Panel
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                  isActive
                    ? 'bg-amber-500 text-zinc-900'
                    : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
                }`
              }
            >
              <item.icon className="w-4 h-4" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-zinc-800 p-4 space-y-2">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 text-xs text-zinc-400 hover:text-white transition"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            View storefront
          </a>
          <div className="text-[10px] text-zinc-500 font-mono truncate">
            {user?.email}
          </div>
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium bg-zinc-800 hover:bg-zinc-700 rounded-lg text-zinc-200"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 ml-64 min-h-screen">
        <Outlet />
      </main>
    </div>
  );
}
