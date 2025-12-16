import { Link, useNavigate } from "react-router-dom";
import { Gift, Bell, LogOut, User, ChevronDown, Heart, Users } from "lucide-react";
import { useAppContext } from "../App";
import { useState, useEffect, useRef } from "react";
import { authAPI } from "../services/api";

export default function Header() {
  const { user, setUser, notifications } = useAppContext();
  const navigate = useNavigate();
  const [showDropdown, setShowDropdown] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showWishlistDropdown, setShowWishlistDropdown] = useState(false);
  const wishlistDropdownRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  // Close wishlist dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wishlistDropdownRef.current && !wishlistDropdownRef.current.contains(event.target as Node)) {
        setShowWishlistDropdown(false);
      }
    };

    if (showWishlistDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [showWishlistDropdown]);

  const handleLogout = () => {
    // Clear tokens from localStorage
    authAPI.logout();
    // Clear user from context
    setUser(null);
    // Navigate to home
    navigate("/");
    setShowDropdown(false);
  };

  if (!user) {
    return (
      <header className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto py-5 flex items-center justify-between nav-main">
          <Link to="/" className="flex items-center">
            <img
              src="../../public/logo.png"
              alt="With Regards - It's giving...more than a gift"
              className="h-auto w-auto max-w-[250px]"
            />
          </Link>
          <div className="flex gap-3 header-right-btns">
            <Link
              to="/login"
              className="bg-burgundy-500 text-white rounded font-bold uppercase text-sm shadow-lg hover:shadow-xl hover:bg-burgundy-600 transition-all duration-300 nav-button-box-shadow header-btns"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="border-2 border-burgundy-500 text-burgundy-500 rounded font-bold uppercase text-sm hover:bg-burgundy-50 transition-all duration-300 header-btns"
            >
              Begin
            </Link>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="bg-white border-b border-gray-100 shadow-subtle">
      <div className="max-w-7xl mx-auto px-8 lg:px-16 py-5">
        <div className="flex items-center justify-between">
          <Link to={user.userType === "recipient" ? "/wishlist" : "/dashboard"} className="flex items-center">
            <img
              src="../../public/logo.png"
              alt="With Regards - It's giving...more than a gift"
              className="h-auto w-auto max-w-[250px]"
            />
          </Link>

          {user.userType !== "recipient" && (
            <nav className="hidden sm:flex items-center gap-12">
              <Link
                to="/recipients"
                className="text-navy-500 font-semibold hover:text-burgundy-500 transition-colors duration-300 text-sm uppercase tracking-wider"
              >
                Recipients
              </Link>
              <Link
                to="/occasions"
                className="text-navy-500 font-semibold hover:text-burgundy-500 transition-colors duration-300 text-sm uppercase tracking-wider"
              >
                Occasions
              </Link>
              <div className="relative" ref={wishlistDropdownRef}>
                <button
                  onClick={() => setShowWishlistDropdown(!showWishlistDropdown)}
                  className="text-navy-500 font-semibold hover:text-burgundy-500 transition-colors duration-300 text-sm uppercase tracking-wider flex items-center gap-1"
                >
                  Wishlists
                  <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${showWishlistDropdown ? 'rotate-180' : ''}`} />
                </button>
                {showWishlistDropdown && (
                  <div className="absolute left-0 mt-2 w-56 bg-white rounded-lg shadow-prominent border border-gray-100 z-50 overflow-hidden">
                    <Link
                      to="/wishlist"
                      className="flex items-center gap-2 px-4 py-3 text-navy-500 hover:bg-cream-100 transition-colors border-b border-gray-100 font-medium"
                      onClick={() => setShowWishlistDropdown(false)}
                    >
                      <Heart className="w-4 h-4" />
                      My Wishlist
                    </Link>
                    <Link
                      to="/recipient-wishlists"
                      className="flex items-center gap-2 px-4 py-3 text-navy-500 hover:bg-cream-100 transition-colors font-medium"
                      onClick={() => setShowWishlistDropdown(false)}
                    >
                      <Users className="w-4 h-4" />
                      Recipient Wishlist
                    </Link>
                  </div>
                )}
              </div>
            </nav>
          )}

          {user.userType === "recipient" && (
            <nav className="hidden sm:flex items-center gap-12">
              <Link
                to="/wishlist"
                className="text-navy-500 font-semibold hover:text-burgundy-500 transition-colors duration-300 text-sm uppercase tracking-wider"
              >
                Wishlist
              </Link>
            </nav>
          )}

          <div className="flex items-center gap-6">
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2.5 hover:bg-cream-100 rounded-lg transition-all duration-300"
              >
                <Bell className="w-5 h-5 text-navy-500" />
                {unreadCount > 0 && (
                  <span className="absolute top-0 right-0 w-5 h-5 bg-burgundy-500 text-white text-xs rounded-full flex items-center justify-center shadow-subtle font-bold">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-3 w-80 bg-white rounded-lg shadow-prominent border border-gray-100 p-4 z-50">
                  <h3 className="font-semibold text-navy-500 mb-4">
                    Notifications
                  </h3>
                  {notifications.length === 0 ? (
                    <p className="text-muted-foreground text-sm">
                      No notifications
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-96 overflow-y-auto">
                      {notifications.slice(0, 5).map((notif) => (
                        <div
                          key={notif.id}
                          className={`p-3 rounded-lg text-sm transition-colors duration-300 ${
                            notif.read
                              ? "bg-muted text-muted-foreground"
                              : "bg-peach-50 text-navy-500 border border-peach-200"
                          }`}
                        >
                          {notif.message}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="relative">
              <button
                onClick={() => setShowDropdown(!showDropdown)}
                className="flex items-center gap-2 p-2 hover:bg-cream-100 rounded-lg transition-all duration-300"
              >
                <div className="w-9 h-9 bg-gradient-to-br from-burgundy-400 to-burgundy-500 rounded-full shadow-subtle" />
                <span className="text-sm font-medium text-navy-500 hidden sm:inline">
                  {user.name}
                </span>
              </button>

              {showDropdown && (
                <div className="absolute right-0 mt-3 w-56 bg-white rounded-lg shadow-prominent border border-gray-100 z-50 overflow-hidden">
                  <Link
                    to="/profile"
                    className="flex items-center gap-2 px-4 py-3 text-navy-500 hover:bg-cream-100 transition-colors border-b border-gray-100 font-medium"
                    onClick={() => setShowDropdown(false)}
                  >
                    <User className="w-4 h-4" />
                    Profile
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-4 py-3 text-navy-500 hover:bg-cream-100 transition-colors text-left font-medium"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
