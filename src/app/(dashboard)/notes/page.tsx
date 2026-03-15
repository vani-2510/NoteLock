"use client"
import { useState, useEffect } from "react"
import { encryptData, decryptData } from "@/lib/crypto/crypto"

type SecureNote = {
    id: string;
    title: string;
    encryptedData: string;
    iv: string;
    updatedAt: string;
};

type DecryptedNote = SecureNote & {
    decryptedTitle: string;
    decryptedBody: string;
};

export default function NotesPage() {
    const [notes, setNotes] = useState<DecryptedNote[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [isAdding, setIsAdding] = useState(false);

    // Form state
    const [title, setTitle] = useState("");
    const [body, setBody] = useState("");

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

    const fetchNotes = async () => {
        try {
            const token = localStorage.getItem('notelock_token');
            const res = await fetch('/api/notes', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) throw new Error("Failed to load notes");

            const encryptedNotes: SecureNote[] = await res.json();
            const key = await getCryptoKey();

            const decrypted = await Promise.all(encryptedNotes.map(async (note) => {
                try {
                    const jsonStr = await decryptData(note.encryptedData, note.iv, key);
                    const parsed = JSON.parse(jsonStr);
                    return { ...note, decryptedTitle: parsed.title, decryptedBody: parsed.body };
                } catch (e) {
                    return { ...note, decryptedTitle: "Decryption Failed", decryptedBody: "..." };
                }
            }));
            setNotes(decrypted);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchNotes();
    }, []);

    const handleAddNote = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const key = await getCryptoKey();

            // Both title and body get encrypted together in the payload to ensure zero-knowledge
            const payload = JSON.stringify({ title, body });
            const { ciphertext, iv } = await encryptData(payload, key);

            const token = localStorage.getItem('notelock_token');
            const res = await fetch('/api/notes', {
                method: "POST",
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    title: "ENCRYPTED_TITLE", // We don't send the real title to the server to maintain zero-knowledge
                    encryptedData: ciphertext,
                    iv,
                })
            });

            if (!res.ok) throw new Error("Failed to save note");

            setTitle(""); setBody("");
            setIsAdding(false);
            await fetchNotes();
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm("Are you sure you want to delete this note?")) return;
        try {
            const token = localStorage.getItem('notelock_token');
            const res = await fetch(`/api/notes/${id}`, {
                method: "DELETE",
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                setNotes(notes.filter(n => n.id !== id));
            }
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="animate-fade-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <h1 className="text-3xl font-bold text-gradient">Secure Notes</h1>
                <button className="btn btn-primary" onClick={() => setIsAdding(!isAdding)}>
                    {isAdding ? "Cancel" : "+ Add Note"}
                </button>
            </div>

            {error && <div style={{ color: "var(--danger)", marginBottom: "1rem" }}>{error}</div>}

            {isAdding && (
                <form onSubmit={handleAddNote} className="glass-container animate-fade-in" style={{ padding: '1.5rem', marginBottom: '2rem' }}>
                    <div className="input-group">
                        <label className="input-label">Note Title</label>
                        <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} required />
                    </div>
                    <div className="input-group">
                        <label className="input-label">Note Content</label>
                        <textarea
                            className="input"
                            style={{ minHeight: '150px', resize: 'vertical' }}
                            value={body}
                            onChange={(e) => setBody(e.target.value)}
                            required
                        />
                    </div>
                    <button type="submit" className="btn btn-primary" disabled={loading}>
                        Encrypt & Save Note
                    </button>
                </form>
            )}

            {loading && !isAdding ? (
                <div>Loading encrypted notes...</div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {notes.map((note) => (
                        <div key={note.id} className="glass-container" style={{ padding: '1.5rem' }}>
                            <h3 className="font-semibold" style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>
                                {note.decryptedTitle}
                            </h3>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', whiteSpace: 'pre-wrap', marginBottom: '1.5rem' }}>
                                {note.decryptedBody}
                            </p>

                            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                                <button
                                    className="btn"
                                    style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem', backgroundColor: 'transparent', color: 'var(--danger)', border: '1px solid var(--danger)' }}
                                    onClick={() => handleDelete(note.id)}
                                >
                                    Delete
                                </button>
                            </div>
                        </div>
                    ))}
                    {notes.length === 0 && !isAdding && (
                        <div style={{ color: 'var(--text-muted)' }}>You have no secure notes.</div>
                    )}
                </div>
            )}
        </div>
    );
}
