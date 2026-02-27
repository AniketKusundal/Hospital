import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Building2, Plus, Shield } from 'lucide-react';

const Sidebar = () => {
    const navItems = [
        {
            name: 'Dashboard',
            path: '/super-admin',
            icon: LayoutDashboard,
        },
        {
            name: 'Hospitals',
            path: '/super-admin/hospitals',
            icon: Building2,
        },
        {
            name: 'Create Hospital',
            path: '/super-admin/hospitals/create',
            icon: Plus,
        },
    ];

    return (
        <div className="w-64 bg-[#0f172a] h-screen flex flex-col shadow-2xl z-20 fixed left-0 top-0">
            {/* Logo */}
            <div className="p-6 border-b border-slate-800">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-900/20">
                        <Shield className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h1 className="text-white font-bold text-lg tracking-tight">Hospital OS</h1>
                        <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Super Admin</p>
                    </div>
                </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 p-4 space-y-1.5">
                {navItems.map((item) => (
                    <NavLink
                        key={item.path}
                        to={item.path}
                        end
                        className={({ isActive }) =>
                            `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${isActive
                                ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40 translate-x-1'
                                : 'text-slate-400 hover:bg-slate-800/50 hover:text-white'
                            }`
                        }
                    >
                        <item.icon className="w-5 h-5" />
                        <span className="font-semibold text-sm">{item.name}</span>
                    </NavLink>
                ))}
            </nav>

            {/* Footer */}
            <div className="p-4 border-t border-slate-800">
                <p className="text-slate-600 text-[10px] font-medium text-center uppercase tracking-widest">
                    © 2026 Hospital OS
                </p>
            </div>
        </div>
    );
};

export default Sidebar;
