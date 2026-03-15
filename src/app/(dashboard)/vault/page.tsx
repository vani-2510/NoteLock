"use client"
import { useState, useEffect } from "react"
import { encryptData, decryptData } from "@/lib/crypto/crypto"

type VaultItem = {
    id: string;
    category: string;
    encryptedData: string;
    iv: string;
    salt: string;
    updatedAt: string;
};

type DecryptedItem = VaultItem & {
    data: { title: string; username: string; password?: string; url?: string };
};

export default function VaultPage() {
    const [items, setItems] = useState<DecryptedItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [isAdding, setIsAdding] = useState(false);

    // Form state
    const [title, setTitle] = useState("");
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [url, setUrl] = useState("");

    const getCryptoKey = async () => {
        const jwk = sessionStorage.getItem("notelock_encryption_key");
        if (!jwk) throw new Error("Encryption key not found in session.");
        return await window.crypto.subtle.importKey(
            "jwk",
            JSON.parse(jwk),
            { name: "AES-GCM", length: 256 },
            false,
            ["encrypt", "decrypt"]
        );
    };

    const fetchItems = async () => {
        try {
            const token = localStorage.getItem('notelock_token');
            const res = await fetch('/api/vault', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) throw new Error("Failed to load vault");

            const encryptedItems: VaultItem[] = await res.json();
            const key = await getCryptoKey();

            const decrypted = await Promise.all(encryptedItems.map(async (item) => {
                try {
                    const jsonStr = await decryptData(item.encryptedData, item.iv, key);
                    return { ...item, data: JSON.parse(jsonStr) };
                } catch (e) {
                    return { ...item, data: { title: "Decryption Failed", username: "N/A" } };
                }
            }));
            setItems(decrypted);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchItems();
    }, []);

    const handleAddItem = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const key = await getCryptoKey();

            // The data object that will be encrypted
            const payload = JSON.stringify({ title, username, password, url });
            const { ciphertext, iv } = await encryptData(payload, key);

            const token = localStorage.getItem('notelock_token');
            const res = await fetch('/api/vault', {
                method: "POST",
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    encryptedData: ciphertext,
                    iv,
                    salt: "dummy-salt-for-record", // In a real implementation we might use unique salts per record
                    category: "Login"
                })
            });

            if (!res.ok) throw new Error("Failed to save item");

            // Reset form and reload
            setTitle(""); setUsername(""); setPassword(""); setUrl("");
            setIsAdding(false);
            await fetchItems();
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm("Are you sure you want to delete this item?")) return;
        try {
            const token = localStorage.getItem('notelock_token');
            const res = await fetch(`/api/vault/${id}`, {
                method: "DELETE",
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                setItems(items.filter(i => i.id !== id));
            }
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="animate-fade-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <h1 className="text-3xl font-bold text-gradient">Password Vault</h1>
                <button className="btn btn-primary" onClick={() => setIsAdding(!isAdding)}>
                    {isAdding ? "Cancel" : "+ Add Login"}
                </button>
            </div>

            {error && <div style={{ color: "var(--danger)", marginBottom: "1rem" }}>{error}</div>}

            {isAdding && (
                <form onSubmit={handleAddItem} className="glass-container animate-fade-in" style={{ padding: '1.5rem', marginBottom: '2rem' }}>
                    <div className="input-group">
                        <label className="input-label">Title</label>
                        <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} required />
                    </div>
                    <div className="input-group">
                        <label className="input-label">Username / Email</label>
                        <input className="input" value={username} onChange={(e) => setUsername(e.target.value)} required />
                    </div>
                    <div className="input-group">
                        <label className="input-label">Password</label>
                        <input type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} required />
                    </div>
                    <div className="input-group">
                        <label className="input-label">URL (Optional)</label>
                        <input className="input" type="url" value={url} onChange={(e) => setUrl(e.target.value)} />
                    </div>
                    <button type="submit" className="btn btn-primary" disabled={loading}>
                        Save to Vault
                    </button>
                </form>
            )}

            {loading && !isAdding ? (
                <div>Loading encrypted vault...</div>
            ) : (
                <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}>
                    {items.map((item) => (
                        <div key={item.id} className="glass-container" style={{ padding: '1.5rem', position: 'relative' }}>
                            <h3 className="font-semibold" style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>{item.data.title}</h3>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '0.25rem' }}>{item.data.username}</p>
                            {item.data.url && (
                                <p style={{ color: 'var(--accent-primary)', fontSize: '0.75rem', marginBottom: '1rem' }} className="truncate">
                                    <a href={item.data.url} target="_blank" rel="noreferrer">{item.data.url}</a>
                                </p>
                            )}

                            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                                <button
                                    className="btn btn-secondary"
                                    style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem' }}
                                    onClick={() => {
                                        navigator.clipboard.writeText(item.data.password || "");
                                        alert("Password copied to clipboard!");
                                    }}
                                >
                                    Copy Password
                                </button>
                                <button
                                    className="btn"
                                    style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem', backgroundColor: 'transparent', color: 'var(--danger)', border: '1px solid var(--danger)' }}
                                    onClick={() => handleDelete(item.id)}
                                >
                                    Delete
                                </button>
                            </div>
                        </div>
                    ))}
                    {items.length === 0 && !isAdding && (
                        <div style={{ color: 'var(--text-muted)' }}>Your vault is empty.</div>
                    )}
                </div>
            )}
        </div>
    );
}
