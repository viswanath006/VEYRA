import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Compass,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  User as UserIcon,
  X,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../common/Button';
import { getInitials } from '../profile/ProfileCard';

const PUBLIC_NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'Explore', to: '/explore' },
  { label: 'Plan a Trip', to: '/plan' },
  { label: 'About', to: '/about' },
];

export const Navbar: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const { isAuthenticated, authLoading, user, profile, signOut } = useAuth();

  const displayName =
    profile?.full_name?.trim() ||
    (user?.user_metadata?.full_name as string | undefined)?.trim() ||
    user?.email?.split('@')[0] ||
    'Traveller';

  const firstName = displayName.split(/\s+/)[0];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    setDropdownOpen(false);
    setMobileOpen(false);
    await signOut();
    toast.success('Signed out safely.');
    navigate('/', { replace: true });
  };

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors ${
      isActive
        ? 'text-[#20231F] underline decoration-[#8B9B78] decoration-2 underline-offset-8'
        : 'text-[#777A72] hover:text-[#20231F]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#E8E6DF] bg-[#FAF9F6]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link
          to="/"
          className="flex items-center gap-2.5 text-[#20231F] focus:outline-none"
          onClick={() => setMobileOpen(false)}
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#20231F] text-[#FAF9F6]">
            <Compass className="h-4.5 w-4.5 text-[#8B9B78]" />
          </span>
          <div className="flex flex-col leading-none">
            <span className="font-serif text-xl font-semibold tracking-tight">
              VEYRA
            </span>
            <span className="hidden text-[10px] tracking-widest uppercase text-[#777A72] sm:block">
              Thoughtful Travel
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-8 md:flex" aria-label="Main navigation">
          {PUBLIC_NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={linkClass}
              end={item.to === '/'}
            >
              {item.label}
            </NavLink>
          ))}
          {isAuthenticated && (
            <>
              <NavLink to="/dashboard" className={linkClass}>
                My Trips
              </NavLink>
              <NavLink to="/budget" className={linkClass}>
                Budget
              </NavLink>
              <NavLink to="/assistant" className={linkClass}>
                VEYRA AI
              </NavLink>
            </>
          )}
        </nav>

        {/* Desktop Auth Actions */}
        <div className="hidden items-center gap-3 md:flex">
          {authLoading ? (
            <div className="h-9 w-28 animate-pulse rounded-full bg-[#F0EEE8]" />
          ) : isAuthenticated && user ? (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setDropdownOpen((prev) => !prev)}
                aria-expanded={dropdownOpen}
                aria-haspopup="menu"
                className="inline-flex items-center gap-2.5 rounded-full border border-[#E8E6DF] bg-white py-1.5 pl-1.5 pr-3.5 text-sm font-medium text-[#20231F] transition-colors hover:border-[#8B9B78] cursor-pointer"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#20231F] text-xs font-semibold text-[#FAF9F6]">
                  {getInitials(displayName, user.email)}
                </span>
                <span>Hi, {firstName}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[#777A72] transition-transform ${
                    dropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {dropdownOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 rounded-2xl border border-[#E8E6DF] bg-white p-2 shadow-lg"
                >
                  <div className="border-b border-[#E8E6DF] px-3 py-2.5">
                    <p className="truncate text-xs font-semibold text-[#20231F]">
                      {displayName}
                    </p>
                    <p className="truncate text-[11px] text-[#777A72]">
                      {user.email}
                    </p>
                  </div>

                  <div className="py-1">
                    <Link
                      to="/dashboard"
                      role="menuitem"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#20231F] hover:bg-[#FAF9F6]"
                    >
                      <LayoutDashboard className="h-4 w-4 text-[#8B9B78]" />
                      Dashboard
                    </Link>
                    <Link
                      to="/my-trips"
                      role="menuitem"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#20231F] hover:bg-[#FAF9F6]"
                    >
                      <Map className="h-4 w-4 text-[#8B9B78]" />
                      My Trips
                    </Link>
                    <Link
                      to="/profile"
                      role="menuitem"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#20231F] hover:bg-[#FAF9F6]"
                    >
                      <UserIcon className="h-4 w-4 text-[#8B9B78]" />
                      Profile
                    </Link>
                  </div>

                  <div className="border-t border-[#E8E6DF] pt-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" />
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/login')}
              >
                Sign In
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate('/signup')}
              >
                Get Started
              </Button>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E8E6DF] bg-white text-[#20231F] md:hidden cursor-pointer"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#E8E6DF] bg-[#FAF9F6] px-4 py-5 md:hidden">
          <nav className="flex flex-col space-y-2" aria-label="Mobile navigation">
            {PUBLIC_NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#F0EEE8] text-[#20231F]'
                      : 'text-[#777A72] hover:bg-[#F0EEE8]/60 hover:text-[#20231F]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}

            {isAuthenticated && (
              <>
                <NavLink
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#F0EEE8] text-[#20231F]'
                        : 'text-[#777A72] hover:bg-[#F0EEE8]/60 hover:text-[#20231F]'
                    }`
                  }
                >
                  Dashboard
                </NavLink>
                <NavLink
                  to="/my-trips"
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#F0EEE8] text-[#20231F]'
                        : 'text-[#777A72] hover:bg-[#F0EEE8]/60 hover:text-[#20231F]'
                    }`
                  }
                >
                  My Trips
                </NavLink>
                <NavLink
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#F0EEE8] text-[#20231F]'
                        : 'text-[#777A72] hover:bg-[#F0EEE8]/60 hover:text-[#20231F]'
                    }`
                  }
                >
                  Profile
                </NavLink>
              </>
            )}
          </nav>

          <div className="mt-5 flex flex-col gap-2.5 border-t border-[#E8E6DF] pt-4">
            {isAuthenticated ? (
              <Button variant="outline" className="w-full" onClick={handleLogout}>
                <LogOut className="h-4 w-4" />
                Logout
              </Button>
            ) : (
              <>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    setMobileOpen(false);
                    navigate('/login');
                  }}
                >
                  Sign In
                </Button>
                <Button
                  variant="primary"
                  className="w-full"
                  onClick={() => {
                    setMobileOpen(false);
                    navigate('/signup');
                  }}
                >
                  Get Started
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
