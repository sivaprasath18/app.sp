import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Camera,
  Menu,
  X,
  Search,
  ChevronDown,
  LayoutDashboard,
  Bookmark,
  Award,
  User,
  Shield,
  LogOut,
  BookOpen,
  Scale,
  MapPin,
  CheckSquare,
  FileText,
  Brain,
  Clock,
  Layers,
  GitBranch,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState(null);
  const [searchQ, setSearchQ] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQ.trim();
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
    setSearchQ('');
    setMobileOpen(false);
  };

  const handleLogout = () => {
    logout();
    setOpenMenu(null);
    setMobileOpen(false);
    navigate('/');
  };

  const learnLinks = [
    { to: '/awareness', label: 'Public Photography Awareness', icon: BookOpen },
    { to: '/legal-rights', label: 'Legal Rights in India', icon: Scale },
    { to: '/situations', label: 'Real-Life Situations', icon: MapPin },
    { to: '/dos-and-donts', label: "Do's and Don'ts", icon: CheckSquare },
    { to: '/legal-library', label: 'Legal Reference Library', icon: FileText },
  ];

  const practiceLinks = [
    { to: '/quiz', label: 'Interactive Quiz (36+ Qs)', icon: Brain },
    { to: '/practice-exam', label: 'Timed Practice Exam', icon: Clock },
    { to: '/flashcards', label: 'Learning Flashcards', icon: Layers },
    { to: '/scenarios', label: 'Scenario-Based Learning', icon: GitBranch },
  ];

  const closeAll = () => {
    setOpenMenu(null);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 bg-navy-900/95 backdrop-blur-md border-b border-navy-800 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Brand */}
          <Link to="/" onClick={closeAll} className="flex items-center gap-2.5 shrink-0 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 flex items-center justify-center shadow-gold">
              <Camera className="w-5 h-5 text-navy-950" />
            </div>
            <div>
              <span className="font-display font-bold text-lg text-white tracking-wide leading-none block">
                PHOTORA
              </span>
              <span className="text-[10px] text-gold-400 uppercase tracking-[0.16em] leading-none block mt-0.5">
                Legal Awareness
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            <NavLink
              to="/"
              className={({ isActive }) =>
                `px-3 py-2 rounded-lg text-sm font-medium transition ${isActive ? 'text-gold-400 bg-navy-800/80' : 'text-slate-200 hover:text-white hover:bg-navy-800/60'}`
              }
            >
              Home
            </NavLink>

            {/* Learn Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setOpenMenu('learn')}
              onMouseLeave={() => setOpenMenu(null)}
            >
              <button
                onClick={() => setOpenMenu(openMenu === 'learn' ? null : 'learn')}
                className="flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium text-slate-200 hover:text-white hover:bg-navy-800/60 transition"
              >
                Learn <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {openMenu === 'learn' && (
                <div className="absolute left-0 top-full pt-1 w-72 animate-fade-in">
                  <div className="bg-white rounded-xl shadow-elevated border border-slate-200 py-2">
                    {learnLinks.map((item) => (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={closeAll}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-navy-900 hover:bg-navy-50 transition"
                      >
                        <item.icon className="w-4 h-4 text-gold-600 shrink-0" />
                        <span className="font-medium">{item.label}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Practice Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setOpenMenu('practice')}
              onMouseLeave={() => setOpenMenu(null)}
            >
              <button
                onClick={() => setOpenMenu(openMenu === 'practice' ? null : 'practice')}
                className="flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium text-slate-200 hover:text-white hover:bg-navy-800/60 transition"
              >
                Practice <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {openMenu === 'practice' && (
                <div className="absolute left-0 top-full pt-1 w-64 animate-fade-in">
                  <div className="bg-white rounded-xl shadow-elevated border border-slate-200 py-2">
                    {practiceLinks.map((item) => (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={closeAll}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-navy-900 hover:bg-navy-50 transition"
                      >
                        <item.icon className="w-4 h-4 text-gold-600 shrink-0" />
                        <span className="font-medium">{item.label}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <NavLink
              to="/resources"
              className={({ isActive }) =>
                `px-3 py-2 rounded-lg text-sm font-medium transition ${isActive ? 'text-gold-400 bg-navy-800/80' : 'text-slate-200 hover:text-white hover:bg-navy-800/60'}`
              }
            >
              PDF Guides
            </NavLink>
            <NavLink
              to="/contact"
              className={({ isActive }) =>
                `px-3 py-2 rounded-lg text-sm font-medium transition ${isActive ? 'text-gold-400 bg-navy-800/80' : 'text-slate-200 hover:text-white hover:bg-navy-800/60'}`
              }
            >
              Contact
            </NavLink>
          </nav>

          {/* Search + Auth */}
          <div className="hidden lg:flex items-center gap-3">
            <form onSubmit={handleSearch} className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="Search laws..."
                className="w-44 focus:w-56 transition-all pl-9 pr-3 py-1.5 rounded-lg bg-navy-800 border border-navy-700 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-gold-500"
              />
            </form>

            {user ? (
              <div className="relative">
                <button
                  onClick={() => setOpenMenu(openMenu === 'user' ? null : 'user')}
                  className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-navy-800 border border-navy-700 hover:border-gold-500 transition"
                >
                  <span className="w-7 h-7 rounded-full bg-gold-500 text-navy-950 font-bold text-xs flex items-center justify-center">
                    {user.avatar_initials || 'PH'}
                  </span>
                  <span className="text-sm text-white font-medium max-w-[100px] truncate">
                    {user.full_name.split(' ')[0]}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-300" />
                </button>

                {openMenu === 'user' && (
                  <div className="absolute right-0 top-full pt-2 w-60 animate-fade-in">
                    <div className="bg-white rounded-xl shadow-elevated border border-slate-200 py-2">
                      <div className="px-4 py-2 border-b border-slate-100">
                        <p className="text-sm font-semibold text-navy-900 truncate">{user.full_name}</p>
                        <p className="text-xs text-slate-500 truncate">{user.email}</p>
                      </div>
                      <Link to="/dashboard" onClick={closeAll} className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-navy-50">
                        <LayoutDashboard className="w-4 h-4 text-navy-700" /> Learning Dashboard
                      </Link>
                      <Link to="/bookmarks" onClick={closeAll} className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-navy-50">
                        <Bookmark className="w-4 h-4 text-navy-700" /> Bookmarks
                      </Link>
                      <Link to="/certificates" onClick={closeAll} className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-navy-50">
                        <Award className="w-4 h-4 text-navy-700" /> Certificates
                      </Link>
                      <Link to="/profile" onClick={closeAll} className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-navy-50">
                        <User className="w-4 h-4 text-navy-700" /> My Profile
                      </Link>
                      {user.role === 'admin' && (
                        <Link to="/admin" onClick={closeAll} className="flex items-center gap-2.5 px-4 py-2 text-sm text-gold-700 font-semibold hover:bg-gold-50">
                          <Shield className="w-4 h-4 text-gold-600" /> Admin Dashboard
                        </Link>
                      )}
                      <div className="border-t border-slate-100 mt-1 pt-1">
                        <button
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                        >
                          <LogOut className="w-4 h-4" /> Sign Out
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/auth" className="px-3.5 py-2 text-sm font-medium text-slate-200 hover:text-white transition">
                  Log In
                </Link>
                <Link to="/auth?mode=register" className="btn-gold py-2 px-4 text-xs">
                  Register
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Hamburger */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden p-2 rounded-lg text-slate-200 hover:bg-navy-800"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-navy-950 border-t border-navy-800 px-4 py-4 space-y-4 max-h-[85vh] overflow-y-auto animate-fade-in">
          <form onSubmit={handleSearch} className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder="Search laws, scenarios, FAQs..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-navy-900 border border-navy-700 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-gold-500"
            />
          </form>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gold-400 mb-1.5">Learn</p>
            <div className="space-y-1">
              {learnLinks.map((l) => (
                <Link key={l.to} to={l.to} onClick={closeAll} className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm text-slate-200 hover:bg-navy-800">
                  <l.icon className="w-4 h-4 text-gold-400" /> {l.label}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gold-400 mb-1.5">Interactive Practice</p>
            <div className="space-y-1">
              {practiceLinks.map((l) => (
                <Link key={l.to} to={l.to} onClick={closeAll} className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm text-slate-200 hover:bg-navy-800">
                  <l.icon className="w-4 h-4 text-gold-400" /> {l.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="border-t border-navy-800 pt-3 space-y-1">
            <Link to="/resources" onClick={closeAll} className="block px-2.5 py-2 rounded-lg text-sm text-slate-200 hover:bg-navy-800">Downloadable PDFs</Link>
            <Link to="/certificates" onClick={closeAll} className="block px-2.5 py-2 rounded-lg text-sm text-slate-200 hover:bg-navy-800">Certificates</Link>
            <Link to="/contact" onClick={closeAll} className="block px-2.5 py-2 rounded-lg text-sm text-slate-200 hover:bg-navy-800">Contact & FAQ</Link>
          </div>

          <div className="border-t border-navy-800 pt-3">
            {user ? (
              <div className="space-y-1">
                <Link to="/dashboard" onClick={closeAll} className="block px-2.5 py-2 rounded-lg text-sm text-gold-300 font-medium hover:bg-navy-800">Dashboard</Link>
                <Link to="/bookmarks" onClick={closeAll} className="block px-2.5 py-2 rounded-lg text-sm text-slate-200 hover:bg-navy-800">Bookmarks</Link>
                <Link to="/profile" onClick={closeAll} className="block px-2.5 py-2 rounded-lg text-sm text-slate-200 hover:bg-navy-800">My Profile</Link>
                {user.role === 'admin' && (
                  <Link to="/admin" onClick={closeAll} className="block px-2.5 py-2 rounded-lg text-sm text-gold-400 font-semibold hover:bg-navy-800">Admin Dashboard</Link>
                )}
                <button onClick={handleLogout} className="w-full text-left px-2.5 py-2 rounded-lg text-sm text-red-400 hover:bg-navy-800">Sign Out</button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Link to="/auth" onClick={closeAll} className="btn-outline flex-1 border-navy-600 bg-transparent text-white hover:bg-navy-800">Log In</Link>
                <Link to="/auth?mode=register" onClick={closeAll} className="btn-gold flex-1">Register</Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
