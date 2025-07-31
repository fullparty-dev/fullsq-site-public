import Image from "next/image";

export default function Home() {
  return (
    <div
      className="font-sans bg-[var(--primary)] grid grid-rows-[20px_1fr_20px] items-center justify-items-center min-h-screen p-8 pb-20 gap-16 sm:p-20"
    >
      <main className="flex flex-col gap-[16px] row-start-2 items-center sm:items-start">
        <div className="flex flex-row items-center gap-4 mb-4">
          <Image
            src="/icon.svg"
            alt="FullSq icon"
            width={90}
            height={90}
          />
          <Image
            src="/fullsq-logo.svg"
            alt="FullSq logo"
            width={200}
            height={48}
          />
        </div>
        <p className="text-[var(--text-main)] text-lg">フルパを当たり前に</p>
        <p className="text-[var(--text-main)] text-lg">FPS専用パーティ結成サービス</p>
      </main>
      <footer className="row-start-3 flex gap-[24px] flex-wrap items-center justify-center">
      </footer>
    </div>
  );
}
