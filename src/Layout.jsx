import React from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { 
  Home, 
  Users, 
  GitBranch, 
  ShoppingBag, 
  BookOpen, 
  Calendar,
  User,
  LogOut,
  MessageCircle,
  Shield
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { base44 } from "@/api/base44Client";

const navigationItems = [
  {
    title: "Home",
    url: createPageUrl("Home"),
    icon: Home,
  },
  {
    title: "Family Tree",
    url: createPageUrl("FamilyTree"),
    icon: GitBranch,
  },
  {
    title: "Members",
    url: createPageUrl("Members"),
    icon: Users,
  },
  {
    title: "Messages",
    url: createPageUrl("Messages"),
    icon: MessageCircle,
  },
  {
    title: "Family Books",
    url: createPageUrl("FamilyBookEditor"),
    icon: BookOpen,
  },
  {
    title: "Market Square",
    url: createPageUrl("MarketSquare"),
    icon: ShoppingBag,
  },
  {
    title: "Stories",
    url: createPageUrl("Stories"),
    icon: BookOpen,
  },
  {
    title: "Events",
    url: createPageUrl("Events"),
    icon: Calendar,
  },
];

export default function Layout({ children, currentPageName }) {
  const location = useLocation();
  const [user, setUser] = React.useState(null);

  React.useEffect(() => {
    const fetchUser = async () => {
      try {
        const currentUser = await base44.auth.me();
        setUser(currentUser);
      } catch (error) {
        console.error("Error fetching user:", error);
      }
    };
    fetchUser();
  }, []);

  const handleLogout = () => {
    base44.auth.logout();
  };

  return (
    <SidebarProvider>
      <style>{`
        :root {
          --sidebar-bg: #F9FAF7;
          --primary-sage: #96845e;
          --primary-green: #7A9D7E;
          --warm-bg: #F5F3EE;
          --text-primary: #1F2937;
          --text-secondary: #6B7280;
        }
      `}</style>
      <div className="min-h-screen flex w-full bg-gradient-to-br from-green-50 via-emerald-50 to-lime-50">
        <Sidebar className="border-r border-green-200" style={{ backgroundColor: 'var(--sidebar-bg)' }}>
          <SidebarHeader className="border-b border-green-200 p-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-green-600 to-emerald-700 rounded-xl flex items-center justify-center shadow-lg">
                <GitBranch className="w-7 h-7 text-white" strokeWidth={2.5} />
              </div>
              <div>
                <h2 className="font-bold text-xl text-green-900">Zubairiyya</h2>
                <p className="text-xs text-green-700">Family Heritage</p>
              </div>
            </div>
          </SidebarHeader>
          
          <SidebarContent className="p-3">
            <SidebarGroup>
              <SidebarGroupLabel className="text-xs font-semibold text-green-800 uppercase tracking-wider px-3 py-2">
                Navigation
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {navigationItems.map((item) => (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton 
                        asChild 
                        className={`hover:bg-green-100 hover:text-green-900 transition-all duration-200 rounded-xl mb-1 ${
                          location.pathname === item.url ? 'bg-gradient-to-r from-green-100 to-emerald-100 text-green-900 shadow-sm' : ''
                        }`}
                      >
                        <Link to={item.url} className="flex items-center gap-3 px-4 py-3">
                          <item.icon className="w-5 h-5" strokeWidth={2} />
                          <span className="font-medium">{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                  
                  {user?.role === 'admin' && (
                    <SidebarMenuItem>
                      <SidebarMenuButton 
                        asChild 
                        className={`hover:bg-indigo-100 hover:text-indigo-900 transition-all duration-200 rounded-xl mb-1 ${
                          location.pathname === createPageUrl("AdminMembers") ? 'bg-gradient-to-r from-indigo-100 to-indigo-200 text-indigo-900 shadow-sm' : ''
                        }`}
                      >
                        <Link to={createPageUrl("AdminMembers")} className="flex items-center gap-3 px-4 py-3">
                          <Shield className="w-5 h-5" strokeWidth={2} />
                          <span className="font-medium">Admin Panel</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>

          <SidebarFooter className="border-t border-green-200 p-4">
            {user && (
              <div className="space-y-3">
                <Link 
                  to={createPageUrl("Profile")}
                  className="flex items-center gap-3 p-3 rounded-xl hover:bg-green-100 transition-colors"
                >
                  <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center shadow">
                    <User className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 text-sm truncate">{user.full_name}</p>
                    <div className="flex items-center gap-2">
                      <p className="text-xs text-green-700 truncate">{user.email}</p>
                      {user.role === 'admin' && (
                        <span className="text-xs bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded">Admin</span>
                      )}
                    </div>
                  </div>
                </Link>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </div>
            )}
          </SidebarFooter>
        </Sidebar>

        <main className="flex-1 flex flex-col">
          <header className="bg-white/80 backdrop-blur-sm border-b border-green-200 px-6 py-4 md:hidden sticky top-0 z-10">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="hover:bg-green-100 p-2 rounded-lg transition-colors duration-200" />
              <h1 className="text-xl font-bold text-green-900">Zubairiyya</h1>
            </div>
          </header>

          <div className="flex-1 overflow-auto">
            {children}
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}