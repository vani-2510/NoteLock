"use client"
import { useState } from "react";
import { useRouter } from "next/navigation";
import { generateAuthKey, deriveKey, generateSalt } from "@/lib/crypto/crypto";

export default function AuthForm() {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState("");
    const [masterPassword, setMasterPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const router = useRouter();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError("");

        try {
            // 1. Client-side Key Derivation
            // Generate the authentication hash to send to the server (Zero-Knowledge)
            const authKey = await generateAuthKey(masterPassword, email);

            // 2. Server Authentication
            const endpoint = isLogin ? "/api/auth/login" : "/api/auth/register";
            const response = await fetch(endpoint, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, authKey })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Authentication failed");
            }

            // 3. Post-Auth Setup (Client-Side Only)
            // Save the JWT token (for API routing)
            localStorage.setItem("notelock_token", data.token);

            // Derive and save the Encryption Key to Session Storage (Cleared on browser close)
            // We need a stable salt for the user's encryption key. Let's use the email for the demo.
            const saltBuffer = new TextEncoder().encode(email.toLowerCase() + "encryption_salt").buffer;
            const derivedEncryptionKey = await deriveKey(masterPassword, saltBuffer);

            // Export key to JWK to store in sessionStorage (Not perfectly secure against XSS, but acceptable for demo without WASM/Memory-only architectures)
            const exportedKey = await window.crypto.subtle.exportKey("jwk", derivedEncryptionKey);
            sessionStorage.setItem("notelock_encryption_key", JSON.stringify(exportedKey));

            // Redirect to dashboard
            router.push("/dashboard");
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="glass-container auth-form-container" style={{ padding: "2rem", width: "100%", maxWidth: "400px", margin: "0 auto" }}>
            <h2 style={{ fontSize: "1.5rem", fontWeight: "600", marginBottom: "1.5rem", textAlign: "center" }} className="text-gradient animate-fade-in">
                {isLogin ? "Welcome Back to NoteLock" : "Create NoteLock Account"}
            </h2>

            {error && (
                <div style={{ backgroundColor: "rgba(239, 68, 68, 0.1)", color: "var(--danger)", padding: "0.75rem", borderRadius: "8px", marginBottom: "1rem", fontSize: "0.875rem" }}>
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column" }}>
                <div className="input-group animate-fade-in" style={{ animationDelay: "0.1s" }}>
                    <label className="input-label" htmlFor="email">Email Address</label>
                    <input
                        id="email"
                        type="email"
                        className="input"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        autoComplete="username"
                    />
                </div>

                <div className="input-group animate-fade-in" style={{ animationDelay: "0.2s" }}>
                    <label className="input-label" htmlFor="masterPassword">Master Password</label>
                    <input
                        id="masterPassword"
                        type="password"
                        className="input"
                        placeholder="••••••••••••"
                        value={masterPassword}
                        onChange={(e) => setMasterPassword(e.target.value)}
                        required
                        autoComplete={isLogin ? "current-password" : "new-password"}
                    />
                    <p style={{ fontSize: "0.75rem", marginTop: "0.25rem", color: "var(--text-muted)" }}>
                        Never forget this. We cannot recover it if lost.
                    </p>
                </div>

                <button
                    type="submit"
                    className="btn btn-primary animate-fade-in"
                    style={{ width: "100%", marginTop: "1rem", animationDelay: "0.3s" }}
                    disabled={loading}
                >
                    {loading ? "Processing..." : (isLogin ? "Unlock Vault" : "Create Vault")}
                </button>
            </form>

            <div style={{ marginTop: "1.5rem", textAlign: "center", fontSize: "0.875rem", animationDelay: "0.4s" }} className="animate-fade-in">
                <span style={{ color: "var(--text-secondary)" }}>
                    {isLogin ? "Don't have an account? " : "Already have an account? "}
                </span>
                <button
                    type="button"
                    onClick={() => { setIsLogin(!isLogin); setError(""); }}
                    style={{ background: "none", border: "none", color: "var(--accent-primary)", cursor: "pointer", fontWeight: "500" }}
                >
                    {isLogin ? "Create one" : "Login"}
                </button>
            </div>
        </div>
    );
}
