import { Home, Lightbulb, BarChart3, Users, LogOut, Sun, Moon, ClipboardList, ShieldCheck, Trophy, Flame, Settings, Bot, TrendingUp, BrainCircuit, Scale, Tag, Target, Download, Medal } from 'lucide-react';
import { NavLink } from '@/components/NavLink';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import { useLanguage } from '@/hooks/useLanguage';
import { Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarFooter } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import ecoLogo from '@/assets/ecohome-icon.png';

const userItems = [
  { titleKey: 'nav.dashboard', url: '/dashboard', icon: Home },
  { titleKey: 'nav.actions', url: '/actions', icon: ClipboardList },
  { titleKey: 'nav.ecoscore', url: '/eco-score', icon: Trophy },
  { titleKey: 'nav.challenges', url: '/challenges', icon: Flame },
  { titleKey: 'nav.goals', url: '/goals', icon: Target },
  { titleKey: 'nav.leaderboard', url: '/leaderboard', icon: Medal },
  { titleKey: 'nav.consumption', url: '/consumption', icon: BarChart3 },
  { titleKey: 'nav.predictions', url: '/predictions', icon: TrendingUp },
  { titleKey: 'nav.aichat', url: '/ai-chat', icon: Bot },
  { titleKey: 'nav.comparator', url: '/housing-comparator', icon: Scale },
  { titleKey: 'nav.colocation', url: '/colocation', icon: Users },
  { titleKey: 'nav.alerts', url: '/smart-notifications', icon: BrainCircuit },
  { titleKey: 'nav.etiquettes', url: '/etiquettes', icon: Tag },
  { titleKey: 'nav.export', url: '/export', icon: Download },
  { titleKey: 'nav.settings', url: '/settings', icon: Settings },
];

const adminItems = [
  { titleKey: 'nav.dashboard', url: '/admin', icon: ShieldCheck },
  { titleKey: 'nav.manageTips', url: '/admin/tips', icon: Lightbulb },
  { titleKey: 'nav.users', url: '/admin/users', icon: Users },
];

export function AppSidebar() {
  const { role, signOut } = useAuth();
  const { theme, toggle } = useTheme();
  const { t } = useLanguage();
  const items = role === 'admin' ? adminItems : userItems;

  return (
    <Sidebar className="border-r border-sidebar-border/80 bg-sidebar-background">
      <div className="p-5 flex items-center gap-3 border-b border-sidebar-border/50">
        <div className="p-2 rounded-xl bg-primary/10">
          <img src={ecoLogo} alt="EcoHome" className="h-8 w-8 rounded-lg" />
        </div>
        <span className="font-display font-bold text-lg text-sidebar-foreground tracking-tight">EcoHome</span>
      </div>

      <SidebarContent className="pt-4">
        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/50 text-xs font-medium uppercase tracking-wider px-3 mb-2">
            {role === 'admin' ? t('nav.admin') : t('nav.navigation')}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-0.5">
              {items.map(item => (
                <SidebarMenuItem key={item.titleKey}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.url}
                      end
                      className="flex items-center gap-3 px-3 py-2.5 mx-2 rounded-xl transition-all duration-200 text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent"
                      activeClassName="bg-sidebar-accent text-sidebar-foreground font-medium shadow-sm"
                    >
                      <item.icon className="h-5 w-5 shrink-0" />
                      <span className="text-sm">{t(item.titleKey)}</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-4 border-t border-sidebar-border/50 space-y-1">
        <Button variant="ghost" size="sm" onClick={toggle} className="w-full justify-start rounded-xl text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent">
          {theme === 'light' ? <Moon className="h-4 w-4 mr-2" /> : <Sun className="h-4 w-4 mr-2" />}
          {theme === 'light' ? t('nav.darkMode') : t('nav.lightMode')}
        </Button>
        <Button variant="ghost" size="sm" onClick={signOut} className="w-full justify-start rounded-xl text-sidebar-foreground/70 hover:text-destructive hover:bg-destructive/10">
          <LogOut className="h-4 w-4 mr-2" />
          {t('nav.logout')}
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
