import AuthForm from "@/components/AuthForm";

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4 sm:p-8">
      <div className="w-full max-w-md animate-fade-in" style={{ animationDelay: "0.1s" }}>
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-2 text-gradient">NoteLock</h1>
          <p className="text-text-secondary">Your zero-knowledge secure vault.</p>
        </div>
        <AuthForm />
      </div>
    </div>
  );
}
