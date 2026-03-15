"use client"
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const pathname = usePathname();
    const router = useRouter();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
        // Rough Client-Side Auth Check 
        const token = localStorage.getItem('notelock_token');
        const encKey = sessionStorage.getItem('notelock_encryption_key');
        if (!token || !encKey) {
            router.push('/');
        }
    }, [router]);

    if (!mounted) return null;

    const handleLogout = () => {
        localStorage.removeItem("notelock_token");
        sessionStorage.removeItem("notelock_encryption_key");
        router.push("/");
    };

    return (
        <div style={{ display: 'flex', minHeight: '100vh' }}>
            {/* Sidebar Navigation */}
            <aside
                style={{
                    width: '260px',
                    backgroundColor: 'var(--bg-secondary)',
                    borderRight: '1px solid var(--border-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    padding: '1.5rem',
                    boxShadow: 'var(--shadow-lg)'
                }}
            >
                <div style={{ marginBottom: '2rem' }}>
                    <h2 className="text-gradient" style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>NoteLock</h2>
                </div>

                <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <Link
                        href="/dashboard"
                        style={{
                            padding: '0.75rem 1rem',
                            borderRadius: '8px',
                            backgroundColor: pathname === '/dashboard' ? 'var(--bg-tertiary)' : 'transparent',
                            color: pathname === '/dashboard' ? 'var(--accent-primary)' : 'var(--text-secondary)',
                            fontWeight: pathname === '/dashboard' ? '600' : '400',
                            display: 'block',
                            transition: 'all var(--transition-fast)'
                        }}
                    >
                        Overview
                    </Link>
                    <Link
                        href="/vault"
                        style={{
                            padding: '0.75rem 1rem',
                            borderRadius: '8px',
                            backgroundColor: pathname === '/vault' || pathname.startsWith('/vault/') ? 'var(--bg-tertiary)' : 'transparent',
                            color: pathname === '/vault' || pathname.startsWith('/vault/') ? 'var(--accent-primary)' : 'var(--text-secondary)',
                            fontWeight: pathname === '/vault' || pathname.startsWith('/vault/') ? '600' : '400',
                            display: 'block',
                            transition: 'all var(--transition-fast)'
                        }}
                    >
                        Password Vault
                    </Link>
                    <Link
                        href="/notes"
                        style={{
                            padding: '0.75rem 1rem',
                            borderRadius: '8px',
                            backgroundColor: pathname === '/notes' || pathname.startsWith('/notes/') ? 'var(--bg-tertiary)' : 'transparent',
                            color: pathname === '/notes' || pathname.startsWith('/notes/') ? 'var(--accent-primary)' : 'var(--text-secondary)',
                            fontWeight: pathname === '/notes' || pathname.startsWith('/notes/') ? '600' : '400',
                            display: 'block',
                            transition: 'all var(--transition-fast)'
                        }}
                    >
                        Secure Notes
                    </Link>
                </nav>

                <div>
                    <button
                        onClick={handleLogout}
                        style={{
                            width: '100%',
                            padding: '0.75rem 1rem',
                            borderRadius: '8px',
                            backgroundColor: 'transparent',
                            color: 'var(--text-muted)',
                            border: 'none',
                            textAlign: 'left',
                            cursor: 'pointer',
                            transition: 'color var(--transition-fast)'
                        }}
                        onMouseOver={(e) => e.currentTarget.style.color = 'var(--danger)'}
                        onMouseOut={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                    >
                        Lock Vault & Logout
                    </button>
                </div>
            </aside>

            {/* Main Content Area */}
            <main style={{ flex: 1, padding: '2rem 3rem', overflowY: 'auto' }}>
                {children}
            </main>
        </div>
    );
}
