export default function HomeLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-[var(--background)] text-[var(--foreground)]">
      {children}
    </div>
  );
}
