"use client"
import { useEffect, useState } from "react"
import Link from 'next/link'

export default function DashboardPage() {
    const [stats, setStats] = useState({ vaultItems: 0, notes: 0 });

    useEffect(() => {
        // We would fetch stats from the server here. For the demo, let's just show mock data or zero.
        // Real implementation would either return count in a specific endpoint or we count length of API calls.
        const fetchStats = async () => {
            try {
                const token = localStorage.getItem('notelock_token');
                if (!token) return;

                const headers = { 'Authorization': `Bearer ${token}` };

                // Parallel fetch
                const [vaultRes, notesRes] = await Promise.all([
                    fetch('/api/vault', { headers }),
                    fetch('/api/notes', { headers })
                ]);

                if (vaultRes.ok && notesRes.ok) {
                    const vaultData = await vaultRes.json();
                    const notesData = await notesRes.json();
                    setStats({ vaultItems: vaultData.length || 0, notes: notesData.length || 0 });
                }
            } catch (err) {
                console.error("Failed to load stats");
            }
        };
        fetchStats();
    }, []);

    return (
        <div className="animate-fade-in">
            <h1 className="text-3xl font-bold mb-6 text-gradient">Dashboard Overview</h1>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>

                {/* Passwords Stat Card */}
                <div className="glass-container" style={{ padding: '2rem' }}>
                    <h3 className="text-xl font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>Passwords</h3>
                    <p className="text-4xl font-bold text-gradient mb-4">{stats.vaultItems}</p>
                    <Link href="/vault" className="btn btn-secondary" style={{ width: '100%' }}>
                        Manage Vault
                    </Link>
                </div>

                {/* Secure Notes Stat Card */}
                <div className="glass-container" style={{ padding: '2rem' }}>
                    <h3 className="text-xl font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>Secure Notes</h3>
                    <p className="text-4xl font-bold text-gradient mb-4">{stats.notes}</p>
                    <Link href="/notes" className="btn btn-secondary" style={{ width: '100%' }}>
                        Manage Notes
                    </Link>
                </div>

                {/* Security Health Fake Card */}
                <div className="glass-container" style={{ padding: '2rem' }}>
                    <h3 className="text-xl font-semibold mb-2" style={{ color: 'var(--warning)' }}>Security Score</h3>
                    <p className="text-4xl font-bold mb-4" style={{ color: 'var(--warning)' }}>85%</p>
                    <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                        Turn on MFA to increase score to 100%.
                    </div>
                </div>

            </div>
        </div>
    );
}
